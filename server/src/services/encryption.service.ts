import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits

// Master Key 256-bit (Dalam produksi diambil dari AWS KMS / HashiCorp Vault / ENV aman)
const MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY
  ? Buffer.from(process.env.ENCRYPTION_MASTER_KEY, "hex")
  : crypto.scryptSync("DESIL_SECRET_PASSPHRASE_VILLAGE_2026", "audit_trail_salt_id", 32);

export interface EncryptedData {
  iv: string;         // Hex
  encryptedText: string; // Hex
  authTag: string;    // Hex
}

/**
 * Service enkripsi data pribadi (PII) penduduk desa sesuai mandat UU No. 27/2022 (UU PDP).
 * Memastikan NIK, Nomor KK, Nama Lengkap, dan Penghasilan tidak pernah tersimpan secara plaintext.
 */
export class EncryptionService {
  /**
   * Mengenkripsi data sensitif teks menjadi cipher text berintegritas tinggi (AES-256-GCM).
   */
  static encrypt(plaintext: string): EncryptedData {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, MASTER_KEY, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    let encrypted = cipher.update(plaintext, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag();

    return {
      iv: iv.toString("hex"),
      encryptedText: encrypted,
      authTag: authTag.toString("hex"),
    };
  }

  /**
   * Mendekripsi cipher text kembali ke plaintext hanya jika auth tag valid (bebas manipulasi).
   */
  static decrypt(data: EncryptedData): string {
    const iv = Buffer.from(data.iv, "hex");
    const authTag = Buffer.from(data.authTag, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, MASTER_KEY, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    decipher.setAuthTag(authTag);
    let decrypted = decipher.update(data.encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  }

  /**
   * Membuat Pseudonim / Hash NIK yang aman untuk Blockchain (One-Way Hashing dengan Salt).
   * Menjamin NIK asli tidak pernah bocor di ledger publik.
   */
  static hashResidentIdentifier(nik: string, villageSalt: string): string {
    return "0x" + crypto.createHash("sha256").update(`${nik}:${villageSalt}`).digest("hex");
  }

  /**
   * Menyamarkan nama untuk tampilan publik (Misal: "Budi Santoso" -> "B*** S******")
   */
  static maskName(name: string): string {
    return name
      .split(" ")
      .map((word) => {
        if (word.length <= 2) return word[0] + "*";
        return word[0] + "*".repeat(word.length - 1);
      })
      .join(" ");
  }
}
