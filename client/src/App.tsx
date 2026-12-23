import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { DashboardView } from "./components/DashboardView";
import { MusdesModal } from "./components/MusdesModal";
import { VerifyPublicView } from "./components/VerifyPublicView";
import { TamperSimulatorView } from "./components/TamperSimulatorView";
import { AuditLogsView } from "./components/AuditLogsView";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [residents, setResidents] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Musdes modal state
  const [isMusdesOpen, setIsMusdesOpen] = useState(false);
  const [targetResident, setTargetResident] = useState<any>(null);

  // Fetch initial data
  const fetchData = async () => {
    try {
      const [resResidents, resStats, resLogs] = await Promise.all([
        fetch("/api/residents"),
        fetch("/api/stats"),
        fetch("/api/audit-logs"),
      ]);

      if (resResidents.ok) setResidents(await resResidents.json());
      if (resStats.ok) setStats(await resStats.json());
      if (resLogs.ok) setLogs(await resLogs.json());
    } catch (err) {
      console.error("Gagal memuat data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000); // Polling otomatis setiap 8 detik
    return () => clearInterval(interval);
  }, []);

  // Pindai integritas tamper
  const handleScanTamper = async () => {
    try {
      await fetch("/api/tamper/scan", { method: "POST" });
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Pulihkan data warga dari konsensus blockchain
  const handleRestore = async (nik: string) => {
    try {
      await fetch("/api/tamper/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nik }),
      });
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenMusdes = (resident: any) => {
    setTargetResident(resident);
    setIsMusdesOpen(true);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        systemHealth={stats?.securitySummary.systemHealth || "SECURE_100%"}
        tamperedCount={stats?.securitySummary.tamperedCount || 0}
      />

      {/* Main Content Area */}
      <main style={{ flex: 1, maxWidth: "1280px", margin: "0 auto", width: "100%", padding: "28px 24px" }}>
        {activeTab === "dashboard" && (
          <DashboardView
            residents={residents}
            stats={stats}
            onRefresh={fetchData}
            onOpenMusdes={handleOpenMusdes}
            onScanTamper={handleScanTamper}
            onRestore={handleRestore}
          />
        )}

        {activeTab === "musdes" && (
          <div>
            <div style={{ marginBottom: "20px" }}>
              <h2 style={{ fontSize: "1.4rem", color: "#fff" }}>Penetapan &amp; Musyawarah Desa (Musdes)</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                Pilih salah satu warga dari tabel di bawah untuk memulai sesi pemutakhiran indikator kemiskinan dan pengesahan digital Kepala Desa.
              </p>
            </div>
            <DashboardView
              residents={residents}
              stats={stats}
              onRefresh={fetchData}
              onOpenMusdes={handleOpenMusdes}
              onScanTamper={handleScanTamper}
              onRestore={handleRestore}
            />
          </div>
        )}

        {activeTab === "verify" && <VerifyPublicView />}

        {activeTab === "tamper-lab" && (
          <TamperSimulatorView
            residents={residents}
            onScan={handleScanTamper}
            onRefresh={fetchData}
          />
        )}

        {activeTab === "audit-logs" && <AuditLogsView logs={logs} />}
      </main>

      {/* Modal Musdes */}
      {isMusdesOpen && targetResident && (
        <MusdesModal
          resident={targetResident}
          onClose={() => setIsMusdesOpen(false)}
          onSuccess={fetchData}
        />
      )}

      {/* Footer */}
      <footer style={{ borderTop: "1px solid var(--border-glass)", padding: "20px 24px", textAlign: "center", fontSize: "0.8rem", color: "var(--text-dim)", background: "rgba(11, 16, 27, 0.7)" }}>
        <p>
          &copy; 2026 Sistem Pendataan Desil Desa Berbasis Blockchain Audit Trail &bull; Kepatuhan Regulasi UU No. 27/2022 (UU PDP) &bull; Dilengkapi Bukti Kriptografi On-Chain
        </p>
      </footer>
    </div>
  );
}
