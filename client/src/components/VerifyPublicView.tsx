import React, { useState } from "react";
import { Search, ShieldCheck, CheckCircle2, AlertOctagon, QrCode, Hash, Calendar, Building2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export const VerifyPublicView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("3507110101780001");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/verify/public?q=${encodeURIComponent(searchQuery.trim())}`);
      const data = await res.json();

      if (res.ok && data.verified) {
        setResult(data);
      } else {
        setError(data.error || data.message || "Data tidak ditemukan pada Blockchain Audit Trail.");
      }
    } catch (err: any) {
      setError(err.message || "Gagal menghubungi server verifikasi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "900px", margin: "0 auto" }}>
      
      {/* Banner Intro */}
      <div className="glass-panel" style={{ padding: "28px", textAlign: "center", background: "radial-gradient(circle at center, rgba(99, 102, 241, 0.15) 0%, transparent 70%), var(--bg-glass)" }}>
        <div style={{ width: "54px", height: "54px", borderRadius: "16px", background: "rgba(99, 102, 241, 0.2)", margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(99, 102, 241, 0.4)" }}>
          <ShieldCheck size={32} color="#818cf8" />
        </div>
        <h2 style={{ fontSize: "1.75rem", color: "#fff", marginBottom: "8px" }}>
          Portal Verifikasi Keaslian Desil Bansos
        </h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", maxWidth: "650px", margin: "0 auto" }}>
          Transparansi publik tanpa kompromi privasi. Setiap warga dan aparatur pengawas dapat membuktikan apakah surat penetapan desil asli dan belum dimanipulasi dengan membandingkan *cryptographic hash* langsung ke Blockchain.
        </p>

        {/* Search Input Box */}
        <form onSubmit={handleVerify} style={{ marginTop: "24px", display: "flex", gap: "10px", maxWidth: "600px", margin: "24px auto 0" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search size={18} color="#64748b" style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)" }} />
            <input
              type="text"
              placeholder="Masukkan NIK Warga atau On-Chain Hash..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "14px 16px 14px 44px",
                background: "#162032",
                border: "1px solid #3b4252",
                borderRadius: "12px",
                color: "#fff",
                fontSize: "0.95rem",
                fontFamily: "var(--font-mono)",
                outline: "none",
              }}
            />
          </div>
          <button type="submit" disabled={isLoading} className="btn btn-primary" style={{ padding: "0 24px" }}>
            {isLoading ? "Memeriksa..." : "Verifikasi"}
          </button>
        </form>

        {/* Sample Fast Clicks */}
        <div style={{ marginTop: "14px", fontSize: "0.8rem", color: "var(--text-dim)", display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
          <span>Coba NIK Simulasi:</span>
          <button type="button" onClick={() => { setSearchQuery("3507110101780001"); }} style={{ background: "none", border: "none", color: "#22d3ee", cursor: "pointer", textDecoration: "underline" }}>
            3507110101780001 (Desil 1)
          </button>
          <span>&bull;</span>
          <button type="button" onClick={() => { setSearchQuery("3507111210850003"); }} style={{ background: "none", border: "none", color: "#22d3ee", cursor: "pointer", textDecoration: "underline" }}>
            3507111210850003 (Desil 2)
          </button>
          <span>&bull;</span>
          <button type="button" onClick={() => { setSearchQuery("3507111504880005"); }} style={{ background: "none", border: "none", color: "#22d3ee", cursor: "pointer", textDecoration: "underline" }}>
            3507111504880005 (Desil 7)
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="glass-panel" style={{ padding: "20px", border: "1px solid rgba(244, 63, 94, 0.4)", background: "rgba(244, 63, 94, 0.1)", display: "flex", gap: "14px", alignItems: "center" }}>
          <AlertOctagon size={28} color="#f43f5e" />
          <div>
            <h4 style={{ color: "#fff" }}>Verifikasi Gagal</h4>
            <p style={{ color: "#fecdd3", fontSize: "0.875rem" }}>{error}</p>
          </div>
        </div>
      )}

      {/* Verification Result Card */}
      {result && (
        <div className="glass-panel" style={{ padding: "28px", border: result.integrityMatch ? "1px solid rgba(16, 185, 129, 0.4)" : "1px solid rgba(244, 63, 94, 0.5)" }}>
          
          {/* Header Status */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px", borderBottom: "1px solid var(--border-glass)", paddingBottom: "18px", marginBottom: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {result.integrityMatch ? (
                <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckCircle2 size={24} color="#10b981" />
                </div>
              ) : (
                <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <AlertOctagon size={24} color="#f43f5e" />
                </div>
              )}
              <div>
                <h3 style={{ fontSize: "1.25rem", color: "#fff" }}>
                  {result.integrityMatch ? "Sertifikat Desil Otentik & Sah" : "PERINGATAN: DATA TIDAK VALID / TELAH DIMODIFIKASI!"}
                </h3>
                <p style={{ fontSize: "0.825rem", color: result.integrityMatch ? "#34d399" : "#fb7185", fontWeight: 600 }}>
                  {result.integrityMatch ? "Status: TERDAFTAR RESMI PADA BUKU BESAR BLOCKCHAIN AUDIT TRAIL" : "Status: TERDETEKSI KETIDAKCOCOKAN HASH DATABASE LOKAL DENGAN LEDGER"}
                </p>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-dim)", display: "block" }}>Tingkat Kesejahteraan:</span>
              <span className={`badge ${result.currentDecile <= 2 ? "decile-1" : result.currentDecile <= 4 ? "decile-3" : "decile-high"}`} style={{ fontSize: "1.05rem", padding: "6px 14px" }}>
                Desil {result.currentDecile} {result.currentDecile <= 2 ? "(Penerima Bansos)" : "(Non-Bansos)"}
              </span>
            </div>
          </div>

          {/* Certificate Detail Grid & QR Code */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: "24px", alignItems: "center" }}>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "14px", fontSize: "0.875rem" }}>
              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Nama Kepala Rumah Tangga (Tersamar UU PDP):</span>
                <strong style={{ fontSize: "1.1rem", color: "#fff" }}>{result.maskedName}</strong>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Kode Desa Kemendagri:</span>
                  <strong style={{ color: "#e2e8f0" }}>{result.villageCode} (Desa Sukamaju)</strong>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Versi Mutasi On-Chain:</span>
                  <strong style={{ color: "#e2e8f0" }}>Versi {result.version}</strong>
                </div>
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Waktu Sertifikasi Blok:</span>
                <strong style={{ color: "#e2e8f0", fontFamily: "var(--font-mono)", fontSize: "0.85rem" }}>
                  {new Date(result.certifiedTimestamp).toLocaleString("id-ID")}
                </strong>
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Alamat Penandatangan (Kepala Desa):</span>
                <code style={{ color: "var(--cyan)", fontSize: "0.8rem" }}>{result.kadesVerifier}</code>
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", display: "block", fontSize: "0.8rem" }}>Dokumen Berita Acara Musdes (IPFS CID):</span>
                <code style={{ color: "#a5b4fc", fontSize: "0.8rem" }}>{result.musdesDocCid}</code>
              </div>

              <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "10px 14px", borderRadius: "10px", border: "1px solid var(--border-glass)", wordBreak: "break-all" }}>
                <span style={{ color: "var(--text-dim)", display: "block", fontSize: "0.75rem" }}>Cryptographic State Hash (SHA-256):</span>
                <code style={{ color: "#34d399", fontSize: "0.8rem" }}>{result.dataStateHash}</code>
              </div>
            </div>

            {/* QR Code Verification Badge */}
            <div style={{ background: "#ffffff", padding: "14px", borderRadius: "14px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.4)" }}>
              <QRCodeSVG value={`https://desa-sukamaju.go.id/verify?hash=${result.residentHash}`} size={140} />
              <p style={{ color: "#0f172a", fontSize: "0.7rem", fontWeight: 700, marginTop: "8px", textTransform: "uppercase" }}>
                Scan QR Verifikasi
              </p>
              <span style={{ color: "#64748b", fontSize: "0.65rem" }}>Polygon Amoy Verified</span>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
