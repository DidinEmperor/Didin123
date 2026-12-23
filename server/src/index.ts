import express, { Request, Response } from "express";
import cors from "cors";
import crypto from "crypto";
import {
  dbResidents,
  blockchainLedger,
  dbAuditLogs,
  seedDatabase,
  BlockchainLedgerRecord,
} from "./mockData.js";
import { EncryptionService } from "./services/encryption.service.js";
import { HasherService, DecileIndicators, StatePayload } from "./services/hasher.service.js";
import { TamperDetectionService } from "./services/tamper.service.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Inisialisasi basis data awal
seedDatabase();

// 1. STATS: Ringkasan Status Desil & Audit Trail
app.get("/api/stats", (_req: Request, res: Response) => {
  const decileDistribution: Record<number, number> = {};
  for (let i = 1; i <= 10; i++) decileDistribution[i] = 0;

  let secureCount = 0;
  let tamperedCount = 0;

  dbResidents.forEach((r) => {
    decileDistribution[r.currentDecile] = (decileDistribution[r.currentDecile] || 0) + 1;
    if (r.tamperStatus === "SECURE_VERIFIED") secureCount++;
    else if (r.tamperStatus === "TAMPERED_ALERT") tamperedCount++;
  });

  res.json({
    totalResidents: dbResidents.length,
    totalBlockchainRecords: blockchainLedger.size,
    totalAuditLogs: dbAuditLogs.length,
    decileDistribution,
    securitySummary: {
      secureCount,
      tamperedCount,
      systemHealth: tamperedCount === 0 ? "SECURE_100%" : "SECURITY_ALERT_DETECTED",
    },
  });
});

// 2. RESIDENTS: Daftar Warga & Status Audit
app.get("/api/residents", (_req: Request, res: Response) => {
  const data = dbResidents.map((r) => {
    const residentHash = EncryptionService.hashResidentIdentifier(r.id, r.villageSalt);
    const maskedName = EncryptionService.maskName(r.rawNameForDemo);

    return {
      nikMasked: r.id.slice(0, 6) + "******" + r.id.slice(12),
      rawNik: r.id,
      residentHash,
      namaMasked: maskedName,
      namaAsli: r.rawNameForDemo, // untuk demo aparatur desa
      currentDecile: r.currentDecile,
      villageCode: r.villageCode,
      blockchainTxHash: r.blockchainTxHash,
      onChainStateHash: r.onChainStateHash,
      onChainVersion: r.onChainVersion,
      tamperStatus: r.tamperStatus,
      tamperDetails: r.tamperDetails,
      lastVerifiedAt: r.lastVerifiedAt,
      indicators: r.indicators,
    };
  });

  res.json(data);
});

// 3. CALCULATE: Hitung Skor & Rekomendasi Desil Otomatis Berdasarkan Indikator
app.post("/api/calculator/score", (req: Request, res: Response) => {
  const indicators: DecileIndicators = req.body.indicators;
  if (!indicators) {
    return res.status(400).json({ error: "Indikator kemiskinan harus disertakan." });
  }

  const result = HasherService.calculateDecileScore(indicators);
  res.json(result);
});

// 4. MUSDES APPROVE: Kepala Desa Mensahkan Perubahan & Mencatat Mutasi On-Chain
app.post("/api/musdes/approve-mutation", (req: Request, res: Response) => {
  const {
    nik,
    newDecile,
    newIndicators,
    musdesDocCid,
    kadesAddress = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
  } = req.body;

  const resident = dbResidents.find((r) => r.id === nik);
  if (!resident) {
    return res.status(404).json({ error: "Warga tidak ditemukan." });
  }

  const prevDecile = resident.currentDecile;
  const residentHash = EncryptionService.hashResidentIdentifier(nik, resident.villageSalt);

  // Buat State Hash Baru
  const payload: StatePayload = {
    residentHash,
    indicators: newIndicators || resident.indicators,
    recommendedDecile: newDecile,
    finalDecile: newDecile,
    musdesDocCid: musdesDocCid || resident.musdesDocCid,
    villageCode: resident.villageCode,
  };

  const newStateHash = HasherService.calculateStateHash(payload);
  const now = Date.now();
  const txHash = "0x" + crypto.createHash("sha256").update(`tx_${residentHash}_${now}`).digest("hex");

  const existingLedger = blockchainLedger.get(residentHash);
  const nextVer = existingLedger ? existingLedger.version + 1 : 1;

  // Catat On-Chain
  blockchainLedger.set(residentHash, {
    residentHash,
    dataStateHash: newStateHash,
    previousDecile: prevDecile,
    currentDecile: newDecile,
    version: nextVer,
    timestamp: Math.floor(now / 1000),
    operator: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    verifier: kadesAddress,
    musdesDocCid: payload.musdesDocCid,
    villageCode: resident.villageCode,
  });

  // Perbarui Basis Data Lokal
  resident.currentDecile = newDecile;
  if (newIndicators) resident.indicators = newIndicators;
  resident.onChainStateHash = newStateHash;
  resident.onChainVersion = nextVer;
  resident.blockchainTxHash = txHash;
  resident.tamperStatus = "SECURE_VERIFIED";
  resident.tamperDetails = undefined;
  resident.lastVerifiedAt = new Date().toISOString();

  // Tambah Log Audit
  dbAuditLogs.unshift({
    id: `LOG-MUT-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString(),
    action: "MUTASI_DESIL_DISAHKAN",
    actor: `Kepala Desa (${kadesAddress.slice(0, 6)}...${kadesAddress.slice(-4)})`,
    residentHash,
    status: "SUCCESS",
    details: `Perubahan desil dari ${prevDecile} menjadi ${newDecile} disahkan dalam Berita Acara Musdes. Tercatat on-chain dengan Tx: ${txHash.slice(0, 10)}... (Version ${nextVer}).`,
  });

  res.json({
    success: true,
    message: "Mutasi desil berhasil disahkan dan dicatat ke dalam buku besar Blockchain.",
    txHash,
    newStateHash,
    version: nextVer,
  });
});

// 5. TAMPER INJECTION (Simulasi Serangan / Manipulasi Data Ilegal)
app.post("/api/tamper/inject", (req: Request, res: Response) => {
  const { nik, fakeDecile, fakeIndicators } = req.body;

  const resident = dbResidents.find((r) => r.id === nik);
  if (!resident) {
    return res.status(404).json({ error: "Warga tidak ditemukan." });
  }

  const oldDecile = resident.currentDecile;

  // Modifikasi LANGSUNG di database lokal (melewati verifikasi Kades & blockchain)
  if (fakeDecile !== undefined) {
    resident.currentDecile = Number(fakeDecile);
  }
  if (fakeIndicators) {
    resident.indicators = { ...resident.indicators, ...fakeIndicators };
  }

  // Tandai langsung statusnya setelah dicek
  resident.tamperStatus = "TAMPERED_ALERT";
  resident.tamperDetails = `Manipulasi terdeteksi! Database lokal diubah menjadi Desil ${resident.currentDecile}, namun Blockchain mencatat Desil yang berbeda.`;

  dbAuditLogs.unshift({
    id: `LOG-ATTACK-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString(),
    action: "SIMULASI_SERANGAN_SQL_MANIPULASI",
    actor: "Unknown Adversary (Direct DB Modification)",
    residentHash: EncryptionService.hashResidentIdentifier(resident.id, resident.villageSalt),
    status: "CRITICAL",
    details: `PERINGATAN KEAMANAN: Nilai desil penduduk NIK ${resident.id.slice(0, 6)}****** diubah secara sepihak di database dari Desil ${oldDecile} menjadi Desil ${resident.currentDecile} tanpa transaksi Blockchain!`,
  });

  res.json({
    success: true,
    message: "Injeksi manipulasi data ilegal berhasil diterapkan pada database lokal.",
    affectedResident: {
      nik: resident.id,
      nama: resident.rawNameForDemo,
      newDecile: resident.currentDecile,
    },
  });
});

// 6. TAMPER SCANNER: Pindai Seluruh Basis Data & Bandingkan dengan Blockchain
app.post("/api/tamper/scan", (_req: Request, res: Response) => {
  let auditedCount = 0;
  let anomalyCount = 0;
  const anomalies: any[] = [];

  dbResidents.forEach((resident) => {
    auditedCount++;
    const result = TamperDetectionService.verifyRecordIntegrity(
      resident,
      (hash) => blockchainLedger.get(hash) || null
    );

    resident.lastVerifiedAt = new Date().toISOString();

    if (result.isTampered) {
      anomalyCount++;
      resident.tamperStatus = "TAMPERED_ALERT";
      resident.tamperDetails = result.reason;
      anomalies.push({
        nik: resident.id,
        nama: resident.rawNameForDemo,
        currentDecile: resident.currentDecile,
        reason: result.reason,
      });
    } else {
      resident.tamperStatus = "SECURE_VERIFIED";
      resident.tamperDetails = undefined;
    }
  });

  res.json({
    timestamp: new Date().toISOString(),
    totalAudited: auditedCount,
    totalAnomaliesDetected: anomalyCount,
    isTamperFree: anomalyCount === 0,
    anomalies,
  });
});

// 7. RESTORE / RESET DATA DEMO
app.post("/api/tamper/restore", (req: Request, res: Response) => {
  const { nik } = req.body;
  const resident = dbResidents.find((r) => r.id === nik);
  if (!resident) {
    return res.status(404).json({ error: "Warga tidak ditemukan." });
  }

  const residentHash = EncryptionService.hashResidentIdentifier(resident.id, resident.villageSalt);
  const ledger = blockchainLedger.get(residentHash);

  if (ledger) {
    resident.currentDecile = ledger.currentDecile;
    resident.onChainStateHash = ledger.dataStateHash;
    resident.tamperStatus = "SECURE_VERIFIED";
    resident.tamperDetails = undefined;
    resident.lastVerifiedAt = new Date().toISOString();

    dbAuditLogs.unshift({
      id: `LOG-RESTORE-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      action: "PULIHKAN_DATA_DARI_BLOCKCHAIN",
      actor: "Sistem Pemulihan Otomatis Konsensus",
      residentHash,
      status: "SUCCESS",
      details: `Data NIK ${resident.id.slice(0, 6)}****** berhasil dipulihkan sesuai catatan imutabel di Blockchain (Desil ${ledger.currentDecile}).`,
    });
  }

  res.json({ success: true, message: "Data berhasil dipulihkan sesuai kebenaran Blockchain." });
});

// 8. VERIFY PUBLIC: Portal Verifikasi Terbuka bagi Warga & Pengawas
app.get("/api/verify/public", (req: Request, res: Response) => {
  const query = (req.query.q as string || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Harap masukkan NIK atau Hash Transaksi." });
  }

  // Cari berdasarkan NIK
  let resident = dbResidents.find((r) => r.id === query);
  let residentHash = "";

  if (resident) {
    residentHash = EncryptionService.hashResidentIdentifier(resident.id, resident.villageSalt);
  } else {
    // Cari langsung di blockchain ledger berdasarkan hash
    residentHash = query;
  }

  const onChainRecord = blockchainLedger.get(residentHash);
  if (!onChainRecord) {
    return res.status(404).json({
      verified: false,
      message: "Data tidak terdaftar di buku besar Blockchain Audit Trail.",
    });
  }

  // Masking PII
  const displayMaskedName = resident ? EncryptionService.maskName(resident.rawNameForDemo) : "Warga Terverifikasi";

  res.json({
    verified: true,
    residentHash,
    maskedName: displayMaskedName,
    currentDecile: onChainRecord.currentDecile,
    version: onChainRecord.version,
    certifiedTimestamp: new Date(onChainRecord.timestamp * 1000).toISOString(),
    villageCode: onChainRecord.villageCode,
    kadesVerifier: onChainRecord.verifier,
    musdesDocCid: onChainRecord.musdesDocCid,
    dataStateHash: onChainRecord.dataStateHash,
    tamperStatus: resident ? resident.tamperStatus : "ON_CHAIN_CONFIRMED",
    integrityMatch: resident ? resident.tamperStatus === "SECURE_VERIFIED" : true,
  });
});

// 9. AUDIT LOGS
app.get("/api/audit-logs", (_req: Request, res: Response) => {
  res.json(dbAuditLogs);
});

app.listen(PORT, () => {
  console.log(`[DESIL AUDIT TRAIL] Backend Server berjalan aktif pada http://localhost:${PORT}`);
});
