import React from "react";
import { ShieldCheck, Database, FileCheck2, AlertTriangle, History, Landmark } from "lucide-react";

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  systemHealth: string;
  tamperedCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  systemHealth,
  tamperedCount,
}) => {
  return (
    <header style={{ borderBottom: "1px solid var(--border-glass)", background: "rgba(11, 16, 27, 0.8)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
        
        {/* Brand & Village Badge */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "linear-gradient(135deg, #6366f1, #06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 16px rgba(99, 102, 241, 0.4)" }}>
            <ShieldCheck size={26} color="#fff" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1 style={{ fontSize: "1.25rem", color: "#fff", fontWeight: 700 }}>Desil Desa Audit Trail</h1>
              <span style={{ fontSize: "0.7rem", background: "rgba(99, 102, 241, 0.2)", color: "#a5b4fc", border: "1px solid rgba(99, 102, 241, 0.4)", padding: "2px 8px", borderRadius: "6px", fontFamily: "var(--font-mono)" }}>
                POLYGON AMOY EVM
              </span>
            </div>
            <p style={{ fontSize: "0.825rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
              <Landmark size={14} color="#06b6d4" />
              Desa Sukamaju &bull; Kemendagri: 35.07.11.2001 &bull; UU PDP Protected
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: "flex", gap: "6px", background: "rgba(30, 41, 59, 0.5)", padding: "4px", borderRadius: "12px", border: "1px solid var(--border-glass)" }}>
          <button
            onClick={() => setActiveTab("dashboard")}
            className="btn"
            style={{
              padding: "8px 14px",
              fontSize: "0.85rem",
              background: activeTab === "dashboard" ? "var(--primary)" : "transparent",
              color: activeTab === "dashboard" ? "#fff" : "var(--text-muted)",
            }}
          >
            <Database size={16} />
            Data Desil Warga
          </button>

          <button
            onClick={() => setActiveTab("musdes")}
            className="btn"
            style={{
              padding: "8px 14px",
              fontSize: "0.85rem",
              background: activeTab === "musdes" ? "var(--primary)" : "transparent",
              color: activeTab === "musdes" ? "#fff" : "var(--text-muted)",
            }}
          >
            <FileCheck2 size={16} />
            Musdes & Penetapan
          </button>

          <button
            onClick={() => setActiveTab("verify")}
            className="btn"
            style={{
              padding: "8px 14px",
              fontSize: "0.85rem",
              background: activeTab === "verify" ? "var(--primary)" : "transparent",
              color: activeTab === "verify" ? "#fff" : "var(--text-muted)",
            }}
          >
            <ShieldCheck size={16} />
            Portal Verifikasi Publik
          </button>

          <button
            onClick={() => setActiveTab("tamper-lab")}
            className="btn"
            style={{
              padding: "8px 14px",
              fontSize: "0.85rem",
              background: activeTab === "tamper-lab" ? "rgba(244, 63, 94, 0.25)" : "transparent",
              color: activeTab === "tamper-lab" ? "#fb7185" : "var(--text-muted)",
              border: activeTab === "tamper-lab" ? "1px solid rgba(244, 63, 94, 0.5)" : "none",
            }}
          >
            <AlertTriangle size={16} color={tamperedCount > 0 ? "#f43f5e" : undefined} />
            Simulasi Manipulasi SQL
            {tamperedCount > 0 && (
              <span style={{ background: "#f43f5e", color: "#fff", borderRadius: "999px", padding: "1px 6px", fontSize: "0.7rem", fontWeight: 700 }}>
                {tamperedCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("audit-logs")}
            className="btn"
            style={{
              padding: "8px 14px",
              fontSize: "0.85rem",
              background: activeTab === "audit-logs" ? "var(--primary)" : "transparent",
              color: activeTab === "audit-logs" ? "#fff" : "var(--text-muted)",
            }}
          >
            <History size={16} />
            Log Audit On-Chain
          </button>
        </nav>

        {/* Realtime Security Status Indicator */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {tamperedCount === 0 ? (
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.3)", padding: "6px 12px", borderRadius: "10px", fontSize: "0.8rem", color: "#34d399", fontWeight: 600 }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#10b981", boxShadow: "0 0 10px #10b981" }} />
              LEDGER SECURE &bull; 100% KONSISTEN
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(244, 63, 94, 0.18)", border: "1px solid rgba(244, 63, 94, 0.45)", padding: "6px 12px", borderRadius: "10px", fontSize: "0.8rem", color: "#fb7185", fontWeight: 700 }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#f43f5e", animation: "pulse-border 1.2s infinite" }} />
              ANOMALI TERDETEKSI ({tamperedCount})
            </div>
          )}
        </div>

      </div>
    </header>
  );
};
