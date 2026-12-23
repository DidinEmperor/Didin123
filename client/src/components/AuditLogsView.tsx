import React from "react";
import { History, Shield, CheckCircle2, AlertOctagon, Terminal } from "lucide-react";

interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  residentHash: string;
  status: "SUCCESS" | "WARNING" | "CRITICAL";
  details: string;
}

interface AuditLogsViewProps {
  logs: AuditLogEntry[];
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({ logs }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "1050px", margin: "0 auto" }}>
      
      {/* Header */}
      <div className="glass-panel" style={{ padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <History size={24} color="#6366f1" />
            <h2 style={{ fontSize: "1.35rem", color: "#fff" }}>Buku Besar Riwayat Audit (Immutable Audit Ledger)</h2>
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "4px" }}>
            Log transaksi real-time mencatat setiap mutasi, penetapan desil, dan deteksi anomali keamanan secara kronologis.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "rgba(15, 23, 42, 0.6)", padding: "8px 14px", borderRadius: "10px", border: "1px solid var(--border-glass)", fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "#34d399" }}>
          <Terminal size={14} />
          Total {logs.length} Event Log Tercatat
        </div>
      </div>

      {/* Log Feed */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {logs.map((log) => {
          const isCritical = log.status === "CRITICAL";
          const isSuccess = log.status === "SUCCESS";

          return (
            <div
              key={log.id}
              className="glass-panel"
              style={{
                padding: "18px 22px",
                borderLeft: isCritical ? "4px solid #f43f5e" : isSuccess ? "4px solid #10b981" : "4px solid #f59e0b",
                background: isCritical ? "rgba(244, 63, 94, 0.08)" : "var(--bg-glass)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {isCritical ? (
                    <AlertOctagon size={18} color="#f43f5e" />
                  ) : (
                    <CheckCircle2 size={18} color="#10b981" />
                  )}
                  <span style={{ fontWeight: 700, fontSize: "0.95rem", color: isCritical ? "#fb7185" : "#fff" }}>
                    {log.action.replace(/_/g, " ")}
                  </span>
                  <span style={{ fontSize: "0.75rem", fontFamily: "var(--font-mono)", background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: "6px", color: "var(--text-muted)" }}>
                    {log.id}
                  </span>
                </div>

                <div style={{ fontSize: "0.775rem", fontFamily: "var(--font-mono)", color: "var(--text-dim)" }}>
                  {new Date(log.timestamp).toLocaleString("id-ID")}
                </div>
              </div>

              <p style={{ fontSize: "0.875rem", color: isCritical ? "#fecdd3" : "#cbd5e1", lineHeight: 1.5 }}>
                {log.details}
              </p>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", fontSize: "0.775rem", paddingTop: "8px", borderTop: "1px solid rgba(255, 255, 255, 0.05)" }}>
                <span style={{ color: "var(--text-muted)" }}>
                  Aktor: <strong style={{ color: "#e2e8f0" }}>{log.actor}</strong>
                </span>
                <span style={{ fontFamily: "var(--font-mono)", color: "var(--cyan)" }}>
                  Pseudonim NIK Hash: {log.residentHash ? `${log.residentHash.slice(0, 12)}...${log.residentHash.slice(-8)}` : "-"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
