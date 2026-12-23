import { EncryptionService } from "./services/encryption.service.js";
import { HasherService, DecileIndicators, StatePayload } from "./services/hasher.service.js";
import { ResidentRecord, AuditLogEntry } from "./services/tamper.service.js";

const VILLAGE_CODE = "35.07.11.2001"; // Desa Sukamaju, Kec. Singosari, Kab. Malang
const VILLAGE_SALT = "VILLAGE_KEY_MALANG_SECURE_99";

export interface BlockchainLedgerRecord {
  residentHash: string;
  dataStateHash: string;
  previousDecile: number;
  currentDecile: number;
  version: number;
  timestamp: number;
  operator: string;
  verifier: string;
  musdesDocCid: string;
  villageCode: string;
}

export const initialResidents: {
  nik: string;
  nama: string;
  indicators: DecileIndicators;
  decile: number;
  musdesCid: string;
}[] = [
  {
    nik: "3507110101780001",
    nama: "Pak Slamet Riyadi",
    decile: 1, // Desil 1 (Sangat Miskin / Desil Ekstrem)
    musdesCid: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    indicators: {
      luasLantaiPerKapitaM2: 6,
      jenisLantai: "tanah",
      jenisDinding: "bambu_rumbia",
      fasilitasJamban: "tidak_ada",
      sumberAirMinum: "sungai_mata_air",
      sumberPenerangan: "listrik_menumpang",
      bahanBakarMemasak: "kayu_arang",
      konsumsiDagingMingguan: false,
      kemampuanPakaianBaruTahunan: false,
      frekuensiMakanPerHari: 1,
      kemampuanBiayaPengobatan: false,
      pendapatanRataRataBulanan: 450000,
      pendidikanTertinggiKRT: "sd",
      asetKepemilikan: [],
    },
  },
  {
    nik: "3507110508820002",
    nama: "Ibu Siti Aminah (Janda Lansia)",
    decile: 1, // Desil 1
    musdesCid: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    indicators: {
      luasLantaiPerKapitaM2: 7,
      jenisLantai: "tanah",
      jenisDinding: "kayu_murah",
      fasilitasJamban: "bersama",
      sumberAirMinum: "sumur_tidak_terlindung",
      sumberPenerangan: "listrik_pln_450va",
      bahanBakarMemasak: "kayu_arang",
      konsumsiDagingMingguan: false,
      kemampuanPakaianBaruTahunan: false,
      frekuensiMakanPerHari: 2,
      kemampuanBiayaPengobatan: false,
      pendapatanRataRataBulanan: 500000,
      pendidikanTertinggiKRT: "tidak_sekolah",
      asetKepemilikan: [],
    },
  },
  {
    nik: "3507111210850003",
    nama: "Kuswanto (Buruh Tani)",
    decile: 2, // Desil 2 (Miskin)
    musdesCid: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    indicators: {
      luasLantaiPerKapitaM2: 9,
      jenisLantai: "semen_kayu_murah",
      jenisDinding: "tembok_tanpa_plester",
      fasilitasJamban: "bersama",
      sumberAirMinum: "sumur_tidak_terlindung",
      sumberPenerangan: "listrik_pln_450va",
      bahanBakarMemasak: "gas_3kg",
      konsumsiDagingMingguan: false,
      kemampuanPakaianBaruTahunan: true,
      frekuensiMakanPerHari: 2,
      kemampuanBiayaPengobatan: false,
      pendapatanRataRataBulanan: 850000,
      pendidikanTertinggiKRT: "smp",
      asetKepemilikan: ["sepeda_onthel"],
    },
  },
  {
    nik: "3507112003910004",
    nama: "Bambang Hermanto (Pedagang Keliling)",
    decile: 3, // Desil 3 (Hampir Miskin)
    musdesCid: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    indicators: {
      luasLantaiPerKapitaM2: 12,
      jenisLantai: "semen_kayu_murah",
      jenisDinding: "tembok_permanen",
      fasilitasJamban: "sendiri",
      sumberAirMinum: "sumur_bor_pdam",
      sumberPenerangan: "listrik_pln_900va_plus",
      bahanBakarMemasak: "gas_3kg",
      konsumsiDagingMingguan: true,
      kemampuanPakaianBaruTahunan: true,
      frekuensiMakanPerHari: 3,
      kemampuanBiayaPengobatan: true,
      pendapatanRataRataBulanan: 1600000,
      pendidikanTertinggiKRT: "sma",
      asetKepemilikan: ["sepeda_motor_tua"],
    },
  },
  {
    nik: "3507111504880005",
    nama: "Haji Sukarman (Juragan Toko Klontong)",
    decile: 7, // Desil 7 (Mampu / Tidak Layak Bansos)
    musdesCid: "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    indicators: {
      luasLantaiPerKapitaM2: 28,
      jenisLantai: "keramik_ubin",
      jenisDinding: "tembok_permanen",
      fasilitasJamban: "sendiri",
      sumberAirMinum: "sumur_bor_pdam",
      sumberPenerangan: "listrik_pln_900va_plus",
      bahanBakarMemasak: "gas_12kg_listrik",
      konsumsiDagingMingguan: true,
      kemampuanPakaianBaruTahunan: true,
      frekuensiMakanPerHari: 3,
      kemampuanBiayaPengobatan: true,
      pendapatanRataRataBulanan: 6500000,
      pendidikanTertinggiKRT: "diploma_sarjana",
      asetKepemilikan: ["sepeda_motor", "mobil_pick_up", "kulkas", "smart_tv"],
    },
  },
];

// In-Memory Database & On-Chain Simulated Ledger
export const dbResidents: ResidentRecord[] = [];
export const blockchainLedger: Map<string, BlockchainLedgerRecord> = new Map();
export const dbAuditLogs: AuditLogEntry[] = [];

// Seed Database Awal
export function seedDatabase() {
  const now = Date.now();

  initialResidents.forEach((item, index) => {
    const residentHash = EncryptionService.hashResidentIdentifier(item.nik, VILLAGE_SALT);
    const encNik = EncryptionService.encrypt(item.nik);
    const encNama = EncryptionService.encrypt(item.nama);

    const payload: StatePayload = {
      residentHash,
      indicators: item.indicators,
      recommendedDecile: item.decile,
      finalDecile: item.decile,
      musdesDocCid: item.musdesCid,
      villageCode: VILLAGE_CODE,
    };

    const stateHash = HasherService.calculateStateHash(payload);
    const mockTxHash = "0x" + Buffer.from(`tx_genesis_${index}_${now}`).toString("hex").padEnd(64, "0");

    // Catat ke On-Chain Ledger
    blockchainLedger.set(residentHash, {
      residentHash,
      dataStateHash: stateHash,
      previousDecile: 0,
      currentDecile: item.decile,
      version: 1,
      timestamp: Math.floor(now / 1000) - (5 - index) * 3600,
      operator: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Operator Desa
      verifier: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Kepala Desa
      musdesDocCid: item.musdesCid,
      villageCode: VILLAGE_CODE,
    });

    // Catat ke Database Off-chain
    dbResidents.push({
      id: item.nik,
      nikEncrypted: encNik,
      namaEncrypted: encNama,
      rawNameForDemo: item.nama,
      villageCode: VILLAGE_CODE,
      villageSalt: VILLAGE_SALT,
      currentDecile: item.decile,
      indicators: item.indicators,
      musdesDocCid: item.musdesCid,
      blockchainTxHash: mockTxHash,
      onChainStateHash: stateHash,
      onChainVersion: 1,
      lastVerifiedAt: new Date().toISOString(),
      tamperStatus: "SECURE_VERIFIED",
    });

    dbAuditLogs.push({
      id: `LOG-GEN-${index + 1}`,
      timestamp: new Date(now - (5 - index) * 3600000).toISOString(),
      action: "PENETAPAN_DESIL_AWAL",
      actor: "Kepala Desa Sukamaju (0x3C44...93BC)",
      residentHash,
      status: "SUCCESS",
      details: `Data penetapan awal desil ${item.decile} berhasil diverifikasi dan dicatat pada blok #1428570${index}`,
    });
  });
}
