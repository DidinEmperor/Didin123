# Sistem Pendataan Desil Desa Berbasis Blockchain Audit Trail

> **Solusi Anti-Manipulasi Data Penyaluran Bantuan Sosial (Bansos) Berbasis Cryptographic Hash & Kepatuhan UU No. 27/2022 tentang Perlindungan Data Pribadi (UU PDP)**

---

## 📌 Ringkasan Proyek

Sistem ini dikembangkan untuk mengatasi permasalahan klasik manipulasi dan ketidaktepatan sasaran penyaluran bantuan sosial (seperti PKH, BPNT, dan BLT-Dana Desa) akibat pengubahan sepihak pada basis data lokal desa pasca-Musyawarah Desa (Musdes).

Dengan memanfaatkan **Blockchain Audit Trail (EVM-Compatible)** dan arsitektur **Hybrid Web2.5**:
1. **Perlindungan Data Pribadi (UU PDP):** Identitas sensitif warga (NIK, Nama, Penghasilan) **100% tersimpan aman secara *off-chain*** di basis data lokal dengan enkripsi berstandar perbankan (**AES-256-GCM**).
2. **Kekekalan Rekam Jejak (Immutability):** Hanya *cryptographic state hash (SHA-256)*, nomor versi, stempel waktu, dan tanda tangan digital Kepala Desa (ECDSA) yang dicatat ke dalam *smart contract* on-chain.
3. **Pendeteksian Manipulasi Otomatis (Tamper Detection Engine):** Sistem secara berkala mencocokkan *hash* data lokal dengan *hash* di blockchain. Setiap modifikasi ilegal melalui SQL langsung terdeteksi seketika (*Tamper Alert*).
4. **Portal Verifikasi Publik Mandiri:** Warga dan pengawas (BPD/Dinsos) dapat memvalidasi keaslian surat penetapan desil secara mandiri melalui pemindaian QR Code atau pengecekan hash di buku besar terdesentralisasi.

---

## 🏗️ Arsitektur Monorepo

```text
Ye ongghu/
├── contracts/                  # Smart Contracts EVM (Hardhat + OpenZeppelin v5)
│   ├── contracts/
│   │   ├── AccessControlManager.sol   # RBAC: Operator, Verifikator (Kades), Auditor
│   │   └── DecileAuditTrail.sol       # Append-only ledger, signature verify, integrity check
│   ├── test/
│   │   └── DecileAuditTrail.test.js   # 6 Unit tests (Access control, Tamper detection, ECDSA)
│   └── hardhat.config.js              # Solidity 0.8.24 viaIR cancun
│
├── server/                     # Backend REST API & Anti-Tampering Engine
│   ├── src/
│   │   ├── services/
│   │   │   ├── encryption.service.ts  # AES-256-GCM PII Encryptor & Salted NIK Hasher
│   │   │   ├── hasher.service.ts      # Canonical JSON Serializer & DTKS Scoring
│   │   │   └── tamper.service.ts      # Algoritma komparasi konsistensi on-chain vs off-chain
│   │   ├── mockData.ts                # Sensus kemiskinan realistis Desa Sukamaju (Malang)
│   │   └── index.ts                   # Express API (Port 4000)
│   └── package.json
│
└── client/                     # Web Portal Desa & Verifikasi Publik (React + Vite + TypeScript)
    ├── src/
    │   ├── components/
    │   │   ├── Header.tsx             # Navigasi & Indikator Konsensus Realtime
    │   │   ├── DashboardView.tsx      # Dashboard Desil Warga & KPI Bantuan Sosial
    │   │   ├── MusdesModal.tsx        # Form Musdes, Kalkulator Desil, & Approval Kades
    │   │   ├── VerifyPublicView.tsx   # Portal Cek Keaslian Warga & QR Code Generator
    │   │   ├── TamperSimulatorView.tsx# Laboratorium Uji Serangan SQL Manipulasi Ilegal
    │   │   └── AuditLogsView.tsx      # Buku Besar Riwayat Audit Real-Time
    │   ├── App.tsx
    │   └── index.css                  # Modern Glassmorphic Design System
    └── package.json
```

---

## 🚀 Panduan Menjalankan Sistem

### 1. Menjalankan Pengujian Smart Contract (Hardhat)
```bash
cd contracts
npx hardhat test
```
*Hasil tes memvalidasi: Pengenalan peran, penolakan akses tidak sah, pencatatan mutasi append-only, deteksi diskrepansi data manipulasi, dan tanda tangan digital gasless Kades.*

### 2. Menjalankan Backend Server (Port 4000)
```bash
cd server
npm install
npm run dev
```

### 3. Menjalankan Frontend Web Portal (Port 5173)
```bash
cd client
npm install
npm run dev
```
Akses antarmuka aplikasi melalui browser di: `http://localhost:5173`

---

## 🛡️ Skenario Demonstrasi Fitur Utama

1. **Simulasi Serangan Manipulasi (Tamper Test Lab):**
   - Buka tab **"Simulasi Manipulasi SQL"**.
   - Pilih warga (misal: *Haji Sukarman* yang berada di Desil 7 / Mampu).
   - Klik **"Injeksi Manipulasi Ilegal ke Database"** untuk memalsukan statusnya menjadi Desil 1 (Sangat Miskin).
   - Amati alarm sekuritas yang langsung berbunyi di Header dan Dashboard (*Tamper Alert Triggered*).
   - Buka tab **"Portal Verifikasi Publik"** dan masukkan NIK warga tersebut: sistem akan menyatakan data **TIDAK VALID / TELAH DIMODIFIKASI ILEGAL**.
   - Klik **"Pulihkan Data"** untuk mengembalikan status lokal sesuai kebenaran absolut Blockchain.

2. **Alur Musyawarah Desa Resmi (Musdes Workflow):**
   - Buka tab **"Data Desil Warga"**.
   - Pilih salah satu warga dan klik **"Musdes Mutasi"**.
   - Ubah indikator kemiskinan (misal kondisi dinding, lantai, pendapatan), lalu klik **"Hitung Skor Rekomendasi"**.
   - Klik **"Sahkan & Catat ke Blockchain"** untuk memberikan tanda tangan digital Kepala Desa dan merekam *cryptographic state hash* baru ke dalam buku besar audit.
