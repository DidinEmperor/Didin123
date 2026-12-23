import crypto from "crypto";

export interface DecileIndicators {
  luasLantaiPerKapitaM2: number;
  jenisLantai: "tanah" | "semen_kayu_murah" | "keramik_ubin";
  jenisDinding: "bambu_rumbia" | "kayu_murah" | "tembok_tanpa_plester" | "tembok_permanen";
  fasilitasJamban: "tidak_ada" | "bersama" | "sendiri";
  sumberAirMinum: "sungai_mata_air" | "sumur_tidak_terlindung" | "sumur_bor_pdam";
  sumberPenerangan: "tidak_berlistrik" | "listrik_menumpang" | "listrik_pln_450va" | "listrik_pln_900va_plus";
  bahanBakarMemasak: "kayu_arang" | "gas_3kg" | "gas_12kg_listrik";
  konsumsiDagingMingguan: boolean;
  kemampuanPakaianBaruTahunan: boolean;
  frekuensiMakanPerHari: number;
  kemampuanBiayaPengobatan: boolean;
  pendapatanRataRataBulanan: number;
  pendidikanTertinggiKRT: "tidak_sekolah" | "sd" | "smp" | "sma" | "diploma_sarjana";
  asetKepemilikan: string[]; // ['sepeda_motor', 'kulkas', dll]
}

export interface StatePayload {
  residentHash: string;
  indicators: DecileIndicators;
  recommendedDecile: number;
  finalDecile: number;
  musdesDocCid: string;
  villageCode: string;
}

/**
 * Service pembuat sidik jari kriptografi (State Hasher) deterministik.
 * Menjamin bahwa representasi data sosial ekonomi selalu menghasilkan hash SHA-256 yang identik.
 */
export class HasherService {
  /**
   * Mengurutkan kunci objek secara rekursif (Canonical JSON) agar tidak terpengaruh urutan JSON key.
   */
  static canonicalStringify(obj: any): string {
    if (obj === null || typeof obj !== "object") {
      return JSON.stringify(obj);
    }

    if (Array.isArray(obj)) {
      return "[" + obj.map((item) => HasherService.canonicalStringify(item)).join(",") + "]";
    }

    const sortedKeys = Object.keys(obj).sort();
    const result = sortedKeys.map((key) => {
      return JSON.stringify(key) + ":" + HasherService.canonicalStringify(obj[key]);
    });

    return "{" + result.join(",") + "}";
  }

  /**
   * Menghasilkan Data State Hash 32-byte (0x...) untuk dicatat on-chain.
   */
  static calculateStateHash(payload: StatePayload): string {
    const canonicalStr = HasherService.canonicalStringify({
      indicators: payload.indicators,
      finalDecile: payload.finalDecile,
      musdesDocCid: payload.musdesDocCid,
      villageCode: payload.villageCode,
    });

    return "0x" + crypto.createHash("sha256").update(canonicalStr).digest("hex");
  }

  /**
   * Algoritma rekomendasi desil (1 - 10) berbasis skoring multikriteria kementerian sosial / DTKS.
   * Skor 0 - 100 -> dipetakan ke Desil 1 (Sangat Miskin) s.d. Desil 10 (Mampu / Sejahtera).
   */
  static calculateDecileScore(indicators: DecileIndicators): { score: number; recommendedDecile: number } {
    let score = 0;

    // 1. Luas lantai per kapita
    if (indicators.luasLantaiPerKapitaM2 < 8) score += 10;
    else if (indicators.luasLantaiPerKapitaM2 <= 12) score += 5;

    // 2. Jenis Lantai
    if (indicators.jenisLantai === "tanah") score += 12;
    else if (indicators.jenisLantai === "semen_kayu_murah") score += 6;

    // 3. Jenis Dinding
    if (indicators.jenisDinding === "bambu_rumbia") score += 12;
    else if (indicators.jenisDinding === "tembok_tanpa_plester" || indicators.jenisDinding === "kayu_murah") score += 6;

    // 4. Fasilitas Jamban
    if (indicators.fasilitasJamban === "tidak_ada") score += 10;
    else if (indicators.fasilitasJamban === "bersama") score += 5;

    // 5. Sumber Air Minum
    if (indicators.sumberAirMinum === "sungai_mata_air") score += 10;
    else if (indicators.sumberAirMinum === "sumur_tidak_terlindung") score += 5;

    // 6. Penerangan
    if (indicators.sumberPenerangan === "tidak_berlistrik") score += 10;
    else if (indicators.sumberPenerangan === "listrik_menumpang") score += 7;
    else if (indicators.sumberPenerangan === "listrik_pln_450va") score += 3;

    // 7. Frekuensi Makan & Gizi
    if (indicators.frekuensiMakanPerHari <= 1) score += 10;
    else if (indicators.frekuensiMakanPerHari === 2) score += 4;
    if (!indicators.konsumsiDagingMingguan) score += 6;

    // 8. Kemampuan Pengobatan
    if (!indicators.kemampuanBiayaPengobatan) score += 6;

    // 9. Pendapatan Rata-Rata Bulanan
    if (indicators.pendapatanRataRataBulanan < 600000) score += 14;
    else if (indicators.pendapatanRataRataBulanan < 1200000) score += 8;
    else if (indicators.pendapatanRataRataBulanan < 2500000) score += 3;

    // Total Skor berkisar 0 - 100
    // Makin tinggi skor kemiskinan, makin rendah desilnya (Desil 1 = Paling Prioritas Bansos)
    let decile = 10;
    if (score >= 75) decile = 1;      // Sangat Miskin (Desil 1)
    else if (score >= 60) decile = 2; // Miskin (Desil 2)
    else if (score >= 45) decile = 3; // Hampir Miskin (Desil 3)
    else if (score >= 30) decile = 4; // Rentan Miskin (Desil 4)
    else if (score >= 20) decile = 5; // Menengah Bawah (Desil 5)
    else if (score >= 15) decile = 6;
    else if (score >= 10) decile = 7;
    else if (score >= 6) decile = 8;
    else if (score >= 3) decile = 9;
    else decile = 10;                 // Mampu / Sejahtera (Desil 10)

    return { score, recommendedDecile: decile };
  }
}
