import React, { useState } from "react";
import { FileCheck, Sparkles, Send, Shield, AlertCircle } from "lucide-react";

interface MusdesModalProps {
  resident: any;
  onClose: () => void;
  onSuccess: () => void;
}

export const MusdesModal: React.FC<MusdesModalProps> = ({ resident, onClose, onSuccess }) => {
  const [indicators, setIndicators] = useState({ ...resident.indicators });
  const [musdesCid, setMusdesCid] = useState(resident.musdesDocCid || "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco");
  const [selectedDecile, setSelectedDecile] = useState<number>(resident.currentDecile);
  const [calculatedScore, setCalculatedScore] = useState<number | null>(null);
  const [recommendedDecile, setRecommendedDecile] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Kalkulasi rekomendasi desil otomatis
  const handleCalculateScore = async () => {
    try {
      const res = await fetch("/api/calculator/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ indicators }),
      });
      const data = await res.json();
      setCalculatedScore(data.score);
      setRecommendedDecile(data.recommendedDecile);
      setSelectedDecile(data.recommendedDecile); // auto-set ke rekomendasi
    } catch (err) {
      console.error(err);
    }
  };

  // Submit mutasi dan approval Kepala Desa
  const handleSubmitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/musdes/approve-mutation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nik: resident.rawNik,
          newDecile: selectedDecile,
          newIndicators: indicators,
          musdesDocCid: musdesCid,
          kadesAddress: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: "success", text: "Mutasi desil berhasil disahkan dan dicatat ke Blockchain Audit Trail!" });
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1500);
      } else {
        setMessage({ type: "error", text: data.error || "Gagal mencatat mutasi desil." });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Gagal menghubungi server." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "750px" }}>
        
        {/* Modal Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <FileCheck size={24} color="#6366f1" />
              <h3 style={{ fontSize: "1.35rem", color: "#fff" }}>Penetapan Mutasi Desil Musyawarah Desa (Musdes)</h3>
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "4px" }}>
              Warga: <strong>{resident.namaAsli}</strong> (NIK: {resident.nikMasked}) &bull; Desil Saat Ini: <strong>Desil {resident.currentDecile}</strong>
            </p>
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#94a3b8", fontSize: "1.5rem", cursor: "pointer" }}>
            &times;
          </button>
        </div>

        {message && (
          <div style={{
            padding: "12px 16px",
            borderRadius: "10px",
            marginBottom: "16px",
            background: message.type === "success" ? "rgba(16, 185, 129, 0.2)" : "rgba(244, 63, 94, 0.2)",
            color: message.type === "success" ? "#34d399" : "#fb7185",
            border: `1px solid ${message.type === "success" ? "#10b981" : "#f43f5e"}`,
            fontSize: "0.875rem",
          }}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmitApproval} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          
          {/* Indikator Form Inputs */}
          <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "16px", borderRadius: "14px", border: "1px solid var(--border-glass)" }}>
            <h4 style={{ fontSize: "0.95rem", color: "#e2e8f0", marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span>Pembaruan Indikator Kemiskinan Sosial-Ekonomi (14 Kriteria BPS)</span>
              <button type="button" onClick={handleCalculateScore} className="btn btn-secondary" style={{ padding: "4px 10px", fontSize: "0.775rem", color: "#22d3ee" }}>
                <Sparkles size={14} />
                Hitung Skor Rekomendasi
              </button>
            </h4>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "0.85rem" }}>
              
              <div>
                <label style={{ display: "block", color: "var(--text-muted)", marginBottom: "4px" }}>Jenis Dinding Rumah:</label>
                <select
                  value={indicators.jenisDinding}
                  onChange={(e) => setIndicators({ ...indicators, jenisDinding: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "8px" }}
                >
                  <option value="bambu_rumbia">Bambu / Rumbia / Gedek</option>
                  <option value="kayu_murah">Kayu Kualitas Rendah</option>
                  <option value="tembok_tanpa_plester">Tembok Tanpa Plester</option>
                  <option value="tembok_permanen">Tembok Permanen / Plester</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-muted)", marginBottom: "4px" }}>Jenis Lantai Rumah:</label>
                <select
                  value={indicators.jenisLantai}
                  onChange={(e) => setIndicators({ ...indicators, jenisLantai: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "8px" }}
                >
                  <option value="tanah">Tanah</option>
                  <option value="semen_kayu_murah">Semen / Kayu Kualitas Rendah</option>
                  <option value="keramik_ubin">Keramik / Ubin</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-muted)", marginBottom: "4px" }}>Sumber Air Minum:</label>
                <select
                  value={indicators.sumberAirMinum}
                  onChange={(e) => setIndicators({ ...indicators, sumberAirMinum: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "8px" }}
                >
                  <option value="sungai_mata_air">Mata Air / Sungai Tidak Terlindung</option>
                  <option value="sumur_tidak_terlindung">Sumur Tidak Terlindung</option>
                  <option value="sumur_bor_pdam">Sumur Bor / Kran PDAM</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", color: "var(--text-muted)", marginBottom: "4px" }}>Pendapatan Rata-Rata Bulanan (Rp):</label>
                <input
                  type="number"
                  value={indicators.pendapatanRataRataBulanan}
                  onChange={(e) => setIndicators({ ...indicators, pendapatanRataRataBulanan: Number(e.target.value) })}
                  style={{ width: "100%", padding: "8px 10px", background: "#1e293b", color: "#fff", border: "1px solid #334155", borderRadius: "8px" }}
                />
              </div>

            </div>

            {calculatedScore !== null && (
              <div style={{ marginTop: "14px", padding: "10px", background: "rgba(6, 182, 212, 0.1)", borderRadius: "8px", border: "1px solid rgba(6, 182, 212, 0.3)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", color: "#22d3ee" }}>
                  Skor Kemiskinan Terhitung: <strong>{calculatedScore} / 100</strong>
                </span>
                <span style={{ fontSize: "0.85rem", color: "#34d399", fontWeight: 700 }}>
                  Rekomendasi DTKS: Desil {recommendedDecile}
                </span>
              </div>
            )}
          </div>

          {/* Desil Final & Musdes Dokumen */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            
            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "6px" }}>
                Desil Final Kesepakatan Musdes (1 - 10):
              </label>
              <select
                value={selectedDecile}
                onChange={(e) => setSelectedDecile(Number(e.target.value))}
                style={{ width: "100%", padding: "10px", background: "#1e293b", color: "#fff", border: "1px solid #6366f1", borderRadius: "8px", fontWeight: 700 }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                  <option key={d} value={d}>
                    Desil {d} {d <= 2 ? "(Prioritas Bansos Mutlak)" : d <= 4 ? "(Bansos Bersyarat)" : "(Mampu)"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "6px" }}>
                IPFS Hash Berita Acara Musdes:
              </label>
              <input
                type="text"
                value={musdesCid}
                onChange={(e) => setMusdesCid(e.target.value)}
                style={{ width: "100%", padding: "10px", background: "#1e293b", color: "#a5b4fc", border: "1px solid #334155", borderRadius: "8px", fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}
              />
            </div>

          </div>

          {/* Approval Signature Notice */}
          <div style={{ padding: "12px", background: "rgba(99, 102, 241, 0.1)", borderRadius: "10px", border: "1px solid rgba(99, 102, 241, 0.25)", display: "flex", gap: "10px", alignItems: "center" }}>
            <Shield size={22} color="#818cf8" />
            <p style={{ fontSize: "0.8rem", color: "#c7d2fe" }}>
              Dengan menekan tombol di bawah, Kepala Desa (0x3C44...93BC) memberikan <strong>Tanda Tangan Kriptografi (ECDSA)</strong>. Sistem akan menghitung SHA-256 State Hash dan merekam mutasi secara kekal ke Blockchain Audit Trail.
            </p>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Batal
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              <Send size={16} />
              {isSubmitting ? "Mengesahkan & Menyiarkan ke Blockchain..." : "Sahkan & Catat ke Blockchain"}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
