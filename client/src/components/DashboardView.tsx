import React, { useState } from "react";
import {
  Users,
  ShieldCheck,
  AlertOctagon,
  RefreshCw,
  ExternalLink,
  Lock,
  Layers,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

interface Resident {
  nikMasked: string;
  rawNik: string;
  residentHash: string;
  namaMasked: string;
  namaAsli: string;
  currentDecile: number;
  villageCode: string;
  blockchainTxHash?: string;
  onChainStateHash?: string;
  onChainVersion?: number;
  tamperStatus: "SECURE_VERIFIED" | "TAMPERED_ALERT" | "PENDING_BLOCKCHAIN_SYNC";
  tamperDetails?: string;
  lastVerifiedAt?: string;
  indicators: any;
}

interface Stats {
  totalResidents: number;
  totalBlockchainRecords: number;
  decileDistribution: Record<number, number>;
  securitySummary: {
    secureCount: number;
    tamperedCount: number;
    systemHealth: string;
  };
}

interface DashboardViewProps {
  residents: Resident[];
  stats: Stats | null;
  onRefresh: () => void;
  onOpenMusdes: (resident: Resident) => void;
  onScanTamper: () => void;
  onRestore: (nik: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  residents,
  stats,
  onRefresh,
  onOpenMusdes,
  onScanTamper,
  onRestore,
}) => {
  const [showRealNames, setShowRealNames] = useState(false);
  const [selectedResidentDetail, setSelectedResidentDetail] = useState<Resident | null>(null);

  const getDecileBadge = (decile: number) => {
    if (decile === 1) return <span className="badge decile-1">Desil 1 (Sangat Miskin)</span>;
    if (decile === 2) return <span className="badge decile-2">Desil 2 (Miskin)</span>;
    if (decile === 3) return <span className="badge decile-3">Desil 3 (Hampir Miskin)</span>;
    if (decile === 4) return <span className="badge decile-4">Desil 4 (Rentan)</span>;
    return <span className="badge decile-high">Desil {decile} (Mampu)</span>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      
      {/* KPI Cards Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
        
        {/* Card 1: Total Warga */}
        <div className="glass-panel" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "rgba(99, 102, 241, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Users size={24} color="#818cf8" />
          </div>
          <div>
            <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", fontWeight: 500 }}>Total KK Terdata</p>
            <h3 style={{ fontSize: "1.75rem", color: "#fff", fontWeight: 700 }}>{stats?.totalResidents || 0}</h3>
            <span style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: 600 }}>Tersensus Musdes Terpadu</span>
          </div>
        </div>

        {/* Card 2: Bansos Prioritas (Desil 1-2) */}
        <div className="glass-panel" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "rgba(239, 68, 68, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Layers size={24} color="#f87171" />
          </div>
          <div>
            <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", fontWeight: 500 }}>Target Prioritas Bansos</p>
            <h3 style={{ fontSize: "1.75rem", color: "#fff", fontWeight: 700 }}>
              {(stats?.decileDistribution[1] || 0) + (stats?.decileDistribution[2] || 0)} <span style={{ fontSize: "1rem", color: "var(--text-dim)" }}>KK</span>
            </h3>
            <span style={{ fontSize: "0.75rem", color: "#f87171", fontWeight: 600 }}>Desil 1 &amp; Desil 2 (PKH / BLT)</span>
          </div>
        </div>

        {/* Card 3: Rekam On-Chain */}
        <div className="glass-panel" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "rgba(6, 182, 212, 0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ShieldCheck size={24} color="#22d3ee" />
          </div>
          <div>
            <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", fontWeight: 500 }}>Tersertifikasi On-Chain</p>
            <h3 style={{ fontSize: "1.75rem", color: "#fff", fontWeight: 700 }}>{stats?.totalBlockchainRecords || 0}</h3>
            <span style={{ fontSize: "0.75rem", color: "#22d3ee", fontWeight: 600 }}>Imutabel &amp; Bebas Manipulasi</span>
          </div>
        </div>

        {/* Card 4: Status Keamanan & Integritas */}
        <div className="glass-panel" style={{ padding: "20px", display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: (stats?.securitySummary.tamperedCount || 0) > 0 ? "rgba(244, 63, 94, 0.2)" : "rgba(16, 185, 129, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            {(stats?.securitySummary.tamperedCount || 0) > 0 ? (
              <AlertOctagon size={24} color="#f43f5e" />
            ) : (
              <CheckCircle2 size={24} color="#10b981" />
            )}
          </div>
          <div>
            <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", fontWeight: 500 }}>Integritas Database</p>
            <h3 style={{ fontSize: "1.25rem", color: (stats?.securitySummary.tamperedCount || 0) > 0 ? "#fb7185" : "#34d399", fontWeight: 700 }}>
              {(stats?.securitySummary.tamperedCount || 0) > 0
                ? `${stats?.securitySummary.tamperedCount} Terdeteksi Anomali!`
                : "100% Terverifikasi"}
            </h3>
            <span style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>
              Hash Off-Chain vs On-Chain Sync
            </span>
          </div>
        </div>

      </div>

      {/* Warning Banner if Tampered Data Exists */}
      {(stats?.securitySummary.tamperedCount || 0) > 0 && (
        <div style={{
          background: "linear-gradient(135deg, rgba(244, 63, 94, 0.2) 0%, rgba(225, 29, 72, 0.1) 100%)",
          border: "1px solid rgba(244, 63, 94, 0.5)",
          borderRadius: "14px",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <AlertTriangle size={28} color="#f43f5e" />
            <div>
              <h4 style={{ color: "#fff", fontSize: "1rem" }}>PERINGATAN: Modifikasi Data Ilegal Terdeteksi pada Database Lokal!</h4>
              <p style={{ color: "#fecdd3", fontSize: "0.85rem" }}>
                Terdapat data warga yang nilainya diubah di database SQL tanpa tanda tangan Kepala Desa &amp; tanpa transaksi Blockchain. Segera pulihkan ke konsensus on-chain.
              </p>
            </div>
          </div>
          <button onClick={onScanTamper} className="btn btn-danger" style={{ fontSize: "0.85rem" }}>
            <RefreshCw size={16} />
            Pindai Ulang Integritas
          </button>
        </div>
      )}

      {/* Main Table Section */}
      <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
        
        {/* Table Controls */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h2 style={{ fontSize: "1.25rem", color: "#fff" }}>Daftar Penetapan Desil Hasil Musyawarah Desa</h2>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Setiap baris dilindungi hash kriptografi. Data identitas (NIK/Nama) dienkripsi sesuai UU PDP No. 27/2022.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={() => setShowRealNames(!showRealNames)}
              className="btn btn-secondary"
              style={{ fontSize: "0.8rem", padding: "8px 12px" }}
              title="Khusus untuk verifikator internal desa"
            >
              <Lock size={14} color="#818cf8" />
              {showRealNames ? "Sembunyikan PII (Masking)" : "Lihat Nama Asli (Aparat Desa)"}
            </button>

            <button onClick={onScanTamper} className="btn btn-secondary" style={{ fontSize: "0.8rem", padding: "8px 12px" }}>
              <RefreshCw size={14} />
              Pindai Integritas
            </button>
          </div>
        </div>

        {/* Residents Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-glass)", color: "var(--text-muted)", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                <th style={{ padding: "12px 14px" }}>NIK (UU PDP)</th>
                <th style={{ padding: "12px 14px" }}>Nama Warga</th>
                <th style={{ padding: "12px 14px" }}>Status Desil</th>
                <th style={{ padding: "12px 14px" }}>Integritas Audit Trail</th>
                <th style={{ padding: "12px 14px" }}>Versi Mutasi</th>
                <th style={{ padding: "12px 14px" }}>On-Chain State Hash</th>
                <th style={{ padding: "12px 14px", textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {residents.map((resident) => {
                const isTampered = resident.tamperStatus === "TAMPERED_ALERT";

                return (
                  <tr
                    key={resident.rawNik}
                    style={{
                      borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                      background: isTampered ? "rgba(244, 63, 94, 0.07)" : "transparent",
                      transition: "background 0.2s ease",
                    }}
                  >
                    {/* NIK */}
                    <td style={{ padding: "14px", fontFamily: "var(--font-mono)", color: "#a5b4fc" }}>
                      {resident.nikMasked}
                    </td>

                    {/* Nama */}
                    <td style={{ padding: "14px", fontWeight: 600, color: "#fff" }}>
                      {showRealNames ? resident.namaAsli : resident.namaMasked}
                    </td>

                    {/* Desil */}
                    <td style={{ padding: "14px" }}>
                      {getDecileBadge(resident.currentDecile)}
                    </td>

                    {/* Status Integritas */}
                    <td style={{ padding: "14px" }}>
                      {isTampered ? (
                        <span className="badge badge-tampered">
                          <AlertTriangle size={13} />
                          TAMPER ALERT (TERMANIPULASI)
                        </span>
                      ) : (
                        <span className="badge badge-verified">
                          <CheckCircle2 size={13} />
                          TERVERIFIKASI ON-CHAIN
                        </span>
                      )}
                      {resident.tamperDetails && (
                        <p style={{ fontSize: "0.725rem", color: "#fb7185", marginTop: "4px", maxWidth: "260px" }}>
                          {resident.tamperDetails}
                        </p>
                      )}
                    </td>

                    {/* Versi Mutasi */}
                    <td style={{ padding: "14px", fontFamily: "var(--font-mono)" }}>
                      v{resident.onChainVersion || 1}
                    </td>

                    {/* Hash */}
                    <td style={{ padding: "14px", fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--cyan)" }}>
                      {resident.onChainStateHash ? (
                        <span title={resident.onChainStateHash}>
                          {resident.onChainStateHash.slice(0, 10)}...{resident.onChainStateHash.slice(-6)}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>

                    {/* Aksi */}
                    <td style={{ padding: "14px", textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                        {isTampered ? (
                          <button
                            onClick={() => onRestore(resident.rawNik)}
                            className="btn btn-danger"
                            style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                            title="Pulihkan data lokal dari blockchain"
                          >
                            <RotateCcw size={13} />
                            Pulihkan
                          </button>
                        ) : (
                          <button
                            onClick={() => onOpenMusdes(resident)}
                            className="btn btn-secondary"
                            style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                          >
                            Musdes Mutasi
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedResidentDetail(resident)}
                          className="btn btn-secondary"
                          style={{ padding: "6px 10px", fontSize: "0.75rem" }}
                          title="Lihat Rincian Indikator"
                        >
                          Rincian
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* Modal Rincian Indikator Kemiskinan */}
      {selectedResidentDetail && (
        <div className="modal-overlay" onClick={() => setSelectedResidentDetail(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px" }}>
              <div>
                <h3 style={{ fontSize: "1.25rem", color: "#fff" }}>
                  Rincian Indikator Kemiskinan Warga
                </h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}>
                  NIK: {selectedResidentDetail.nikMasked} &bull; Nama: {selectedResidentDetail.namaAsli}
                </p>
              </div>
              <button
                onClick={() => setSelectedResidentDetail(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", fontSize: "1.25rem", cursor: "pointer" }}
              >
                &times;
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "0.85rem", marginBottom: "20px" }}>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Jenis Dinding:</span>
                <strong>{selectedResidentDetail.indicators.jenisDinding.replace(/_/g, " ")}</strong>
              </div>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Jenis Lantai:</span>
                <strong>{selectedResidentDetail.indicators.jenisLantai.replace(/_/g, " ")}</strong>
              </div>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Sumber Air Minum:</span>
                <strong>{selectedResidentDetail.indicators.sumberAirMinum.replace(/_/g, " ")}</strong>
              </div>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Penerangan:</span>
                <strong>{selectedResidentDetail.indicators.sumberPenerangan.replace(/_/g, " ")}</strong>
              </div>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Pendapatan Rata-Rata Bulanan:</span>
                <strong style={{ color: "#34d399" }}>
                  Rp {selectedResidentDetail.indicators.pendapatanRataRataBulanan.toLocaleString("id-ID")}
                </strong>
              </div>
              <div style={{ background: "rgba(30, 41, 59, 0.4)", padding: "10px", borderRadius: "8px" }}>
                <span style={{ color: "var(--text-dim)", display: "block" }}>Frekuensi Makan per Hari:</span>
                <strong>{selectedResidentDetail.indicators.frekuensiMakanPerHari} kali</strong>
              </div>
            </div>

            <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "12px", borderRadius: "10px", fontSize: "0.775rem", fontFamily: "var(--font-mono)", wordBreak: "break-all" }}>
              <p style={{ color: "var(--text-muted)", marginBottom: "4px" }}>Hash Identifikasi Pseudonim (On-Chain):</p>
              <p style={{ color: "var(--cyan)" }}>{selectedResidentDetail.residentHash}</p>
            </div>

            <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setSelectedResidentDetail(null)} className="btn btn-secondary">
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
