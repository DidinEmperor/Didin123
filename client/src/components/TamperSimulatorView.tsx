import React, { useState } from "react";
import { AlertTriangle, Bug, ShieldAlert, CheckCircle, Database, ArrowRight, ShieldCheck, RotateCcw } from "lucide-react";

interface Resident {
  nikMasked: string;
  rawNik: string;
  namaAsli: string;
  currentDecile: number;
  tamperStatus: string;
  onChainStateHash?: string;
}

interface TamperSimulatorViewProps {
  residents: Resident[];
  onScan: () => void;
  onRefresh: () => void;
}

export const TamperSimulatorView: React.FC<TamperSimulatorViewProps> = ({
  residents,
  onScan,
  onRefresh,
}) => {
  const [selectedNik, setSelectedNik] = useState<string>(residents[4]?.rawNik || residents[0]?.rawNik || "");
  const [fakeDecile, setFakeDecile] = useState<number>(1);
  const [isInjecting, setIsInjecting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectedResident = residents.find((r) => r.rawNik === selectedNik) || residents[0];

  const handleInjectTamper = async () => {
    setIsInjecting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/tamper/inject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nik: selectedNik,
          fakeDecile: fakeDecile,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({
          type: "error", // red for alert of injection
          text: `Simulasi Manipulasi Berhasil! Data NIK ${selectedNik} telah diubah di database off-chain menjadi Desil ${fakeDecile}.`,
        });
        onRefresh();
      } else {
        setMessage({ type: "error", text: data.error || "Gagal melakukan injeksi manipulasi." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Gagal menghubungi server." });
    } finally {
      setIsInjecting(false);
    }
  };

  const handleRestore = async (nik: string) => {
    try {
      const res = await fetch("/api/tamper/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nik }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({
          type: "success",
          text: `Data warga berhasil dipulihkan secara otomatis sesuai kebenaran Blockchain Audit Trail!`,
        });
        onRefresh();
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "980px", margin: "0 auto" }}>
      
      {/* Intro Header */}
      <div className="glass-panel" style={{ padding: "28px", border: "1px solid rgba(244, 63, 94, 0.4)", background: "radial-gradient(circle at top right, rgba(244, 63, 94, 0.15) 0%, transparent 60%), var(--bg-glass)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "12px" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "rgba(244, 63, 94, 0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Bug size={26} color="#f43f5e" />
          </div>
          <div>
            <h2 style={{ fontSize: "1.5rem", color: "#fff" }}>
              Laboratorium Simulasi Manipulasi Data (Tamper Test Lab)
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
              Alat pembuktian ilmiah &amp; teknis: Menguji keandalan sistem Blockchain Audit Trail dalam mendeteksi perubahan ilegal di basis data SQL lokal.
            </p>
          </div>
        </div>

        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "14px 18px", borderRadius: "12px", border: "1px solid var(--border-glass)", fontSize: "0.85rem", color: "#cbd5e1", lineHeight: 1.6 }}>
          💡 <strong>Skenario Kasus Nyata:</strong> Seorang oknum operator desa atau peretas internal melakukan <code>UPDATE residents SET current_decile = 1 WHERE nik = '...'</code> secara langsung pada database relasional SQL tanpa melalui Musdes dan tanpa tanda tangan Kepala Desa, dengan tujuan mencairkan dana Bansos secara curang.
        </div>
      </div>

      {message && (
        <div style={{
          padding: "14px 18px",
          borderRadius: "12px",
          background: message.type === "success" ? "rgba(16, 185, 129, 0.2)" : "rgba(244, 63, 94, 0.2)",
          color: message.type === "success" ? "#34d399" : "#fb7185",
          border: `1px solid ${message.type === "success" ? "#10b981" : "#f43f5e"}`,
          fontSize: "0.9rem",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}>
          {message.type === "success" ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Simulator Action Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        
        {/* Left: Attack Form */}
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "1.15rem", color: "#fff", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Database size={18} color="#f43f5e" />
            1. Konfigurasi Manipulasi SQL
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.825rem", marginBottom: "6px" }}>
                Pilih Warga Target:
              </label>
              <select
                value={selectedNik}
                onChange={(e) => setSelectedNik(e.target.value)}
                style={{ width: "100%", padding: "10px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "8px" }}
              >
                {residents.map((r) => (
                  <option key={r.rawNik} value={r.rawNik}>
                    {r.namaAsli} &bull; Desil Asli: {r.currentDecile} &bull; ({r.nikMasked})
                  </option>
                ))}
              </select>
            </div>

            {selectedResident && (
              <div style={{ background: "rgba(30, 41, 59, 0.5)", padding: "12px", borderRadius: "10px", fontSize: "0.825rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ color: "var(--text-dim)" }}>Desil Asli Terverifikasi:</span>
                  <span className="badge decile-high">Desil {selectedResident.currentDecile}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-dim)" }}>Status Integritas Saat Ini:</span>
                  <span style={{ color: selectedResident.tamperStatus === "TAMPERED_ALERT" ? "#fb7185" : "#34d399", fontWeight: 700 }}>
                    {selectedResident.tamperStatus}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label style={{ display: "block", color: "#fb7185", fontSize: "0.825rem", marginBottom: "6px", fontWeight: 600 }}>
                Ubah Nilai Desil Ilegal Menjadi:
              </label>
              <select
                value={fakeDecile}
                onChange={(e) => setFakeDecile(Number(e.target.value))}
                style={{ width: "100%", padding: "10px", background: "#27121b", color: "#fecdd3", border: "1px solid #f43f5e", borderRadius: "8px", fontWeight: 700 }}
              >
                <option value={1}>Desil 1 (Sangat Miskin / Target Bansos Maksimal)</option>
                <option value={2}>Desil 2 (Miskin / Bansos Reguler)</option>
                <option value={3}>Desil 3 (Hampir Miskin)</option>
              </select>
            </div>

            <button
              onClick={handleInjectTamper}
              disabled={isInjecting}
              className="btn btn-danger"
              style={{ marginTop: "10px", padding: "12px" }}
            >
              <AlertTriangle size={18} />
              {isInjecting ? "Menginjeksi Serangan..." : "Injeksi Manipulasi Ilegal ke Database"}
            </button>
          </div>
        </div>

        {/* Right: Defense & Detection Explanation */}
        <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "1.15rem", color: "#fff", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={18} color="#10b981" />
              2. Mekanisme Pertahanan Blockchain
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "0.85rem", color: "var(--text-muted)" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(99, 102, 241, 0.2)", color: "#818cf8", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                  1
                </span>
                <p>
                  <strong>Perubahan Terisolasi:</strong> Modifikasi manual pada PostgreSQL hanya mengubah record lokal, tetapi TIDAK DAPAT mengubah catatan pada smart contract blockchain karena tidak memiliki tanda tangan digital Kepala Desa.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(99, 102, 241, 0.2)", color: "#818cf8", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                  2
                </span>
                <p>
                  <strong>Pendeteksian Instan:</strong> Background daemon menghitung ulang <code>SHA256(Record_Lokal)</code> dan membandingkannya dengan <code>StateHash_OnChain</code>. Jika tidak identik, sistem membunyikan alarm sabotase data.
                </p>
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <span style={{ width: "22px", height: "22px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.2)", color: "#34d399", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, flexShrink: 0 }}>
                  3
                </span>
                <p>
                  <strong>Self-Healing:</strong> Admin dapat memulihkan status database kembali 100% identik dengan konsensus blockchain.
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
            <button onClick={onScan} className="btn btn-secondary" style={{ flex: 1 }}>
              Jalankan Pindai Integritas
            </button>
            {selectedResident?.tamperStatus === "TAMPERED_ALERT" && (
              <button
                onClick={() => handleRestore(selectedResident.rawNik)}
                className="btn btn-success"
                style={{ flex: 1 }}
              >
                <RotateCcw size={16} />
                Pulihkan Data
              </button>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
