import { EncryptionService } from "./encryption.service.js";
import { HasherService, StatePayload } from "./hasher.service.js";

export interface ResidentRecord {
  id: string;
  nikEncrypted: any;
  namaEncrypted: any;
  rawNameForDemo: string;
  villageCode: string;
  villageSalt: string;
  currentDecile: number;
  indicators: any;
  musdesDocCid: string;
  blockchainTxHash?: string;
  onChainStateHash?: string;
  onChainVersion?: number;
  lastVerifiedAt?: string;
  tamperStatus: "SECURE_VERIFIED" | "TAMPERED_ALERT" | "PENDING_BLOCKCHAIN_SYNC";
  tamperDetails?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  residentHash: string;
  status: "SUCCESS" | "WARNING" | "CRITICAL";
  details: string;
}

/**
 * Service Deteksi Manipulasi Data (Anti-Tampering Engine).
 * Membandingkan secara berkala antara data di basis data lokal dengan sidik jari di Blockchain.
 */
export class TamperDetectionService {
  /**
   * Menjalankan audit konsistensi terhadap satu record penduduk.
   */
  static verifyRecordIntegrity(
    record: ResidentRecord,
    getBlockchainRecordFn: (residentHash: string) => {
      isValid: boolean;
      dataStateHash: string;
      currentDecile: number;
      version: number;
    } | null
  ): { isTampered: boolean; reason?: string } {
    const residentHash = EncryptionService.hashResidentIdentifier(
      record.id,
      record.villageSalt
    );

    // Hitung State Hash saat ini berdasarkan data di database lokal
    const currentPayload: StatePayload = {
      residentHash,
      indicators: record.indicators,
      recommendedDecile: record.currentDecile,
      finalDecile: record.currentDecile,
      musdesDocCid: record.musdesDocCid,
      villageCode: record.villageCode,
    };

    const calculatedLocalHash = HasherService.calculateStateHash(currentPayload);
    const onChainRecord = getBlockchainRecordFn(residentHash);

    if (!onChainRecord) {
      return {
        isTampered: true,
        reason: "Data tidak ditemukan di buku besar Blockchain (Unregistered Data).",
      };
    }

    // 1. Uji kecocokan hash (Cryptographic proof)
    if (onChainRecord.dataStateHash !== calculatedLocalHash) {
      return {
        isTampered: true,
        reason: `Hash mismatch! On-Chain Hash: ${onChainRecord.dataStateHash.slice(0, 10)}... vs Local DB Hash: ${calculatedLocalHash.slice(0, 10)}... (Atribut indikator kemiskinan telah dimodifikasi secara ilegal di database).`,
      };
    }

    // 2. Uji konsistensi desil
    if (onChainRecord.currentDecile !== record.currentDecile) {
      return {
        isTampered: true,
        reason: `Decile mismatch! On-Chain Decile: ${onChainRecord.currentDecile} vs Local DB Decile: ${record.currentDecile} (Nilai desil diubah sepihak tanpa musyawarah desa).`,
      };
    }

    return { isTampered: false };
  }
}
