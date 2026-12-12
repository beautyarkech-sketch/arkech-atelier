"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { formatEURFromCents } from "@/lib/config";
import {
  ShoppingBag,
  Euro,
  Clock,
  CheckCircle2,
  ArrowRight,
  Database,
  CreditCard,
  Mail,
} from "lucide-react";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [ordersData, setOrdersData] = useState<any>(null);
  const [settingsData, setSettingsData] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/orders"),
      fetch("/api/admin/settings"),
    ]).then(async ([oRes, sRes]) => {
      if (oRes.status === 401 || sRes.status === 401) {
        router.push("/admin/login");
        return;
      }
      setOrdersData(await oRes.json());
      setSettingsData(await sRes.json());
      setLoading(false);
    });
  }, [router]);

  if (loading) {
    return (
      <AdminShell title="Dashboard" subtitle="Caricamento dati...">
        <p style={{ color: "#666", fontSize: "14px" }}>Caricamento in corso...</p>
      </AdminShell>
    );
  }

  const kpis = ordersData?.kpis || {
    totalOrders: 0,
    totalRevenueCents: 0,
    paidOrders: 0,
    pendingOrders: 0,
  };
  const recentOrders = (ordersData?.orders || []).slice(0, 6);
  const integrations = settingsData?.integrations || {};

  const cardStyle: React.CSSProperties = {
    background: "#fff",
    border: "1px solid #e5e0d5",
    borderRadius: "8px",
    padding: "20px",
  };

  return (
    <AdminShell
      title="Dashboard Atelier"
      subtitle="Panoramica vendite, ordini e stato dei pagamenti Arkech Atelier"
    >
      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "16px",
          marginBottom: "28px",
        }}
      >
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#666", fontSize: "12px", marginBottom: "8px" }}>
            <span>FATTURATO TOTALE</span>
            <Euro size={16} color="#c5a059" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700 }}>
            {formatEURFromCents(kpis.totalRevenueCents)}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#666", fontSize: "12px", marginBottom: "8px" }}>
            <span>ORDINI TOTALI</span>
            <ShoppingBag size={16} color="#111" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700 }}>{kpis.totalOrders}</div>
        </div>

        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#666", fontSize: "12px", marginBottom: "8px" }}>
            <span>ORDINI PAGATI</span>
            <CheckCircle2 size={16} color="#16a34a" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700 }}>{kpis.paidOrders}</div>
        </div>

        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#666", fontSize: "12px", marginBottom: "8px" }}>
            <span>IN ATTESA / COD</span>
            <Clock size={16} color="#d97706" />
          </div>
          <div style={{ fontSize: "26px", fontWeight: 700 }}>{kpis.pendingOrders}</div>
        </div>
      </div>

      {/* Integration Status Strip */}
      <div
        style={{
          ...cardStyle,
          marginBottom: "28px",
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", fontSize: "13px" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Database size={15} color={integrations.database ? "#16a34a" : "#d97706"} />
            PostgreSQL: <strong>{integrations.database ? "Connesso" : "Modalità locale"}</strong>
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <CreditCard size={15} color={integrations.stripe ? "#16a34a" : "#d97706"} />
            Stripe: <strong>{integrations.stripe ? "Live" : "Test / Simulazione"}</strong>
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <CreditCard size={15} color={integrations.paypal ? "#16a34a" : "#d97706"} />
            PayPal: <strong>{integrations.paypal ? "Live" : "Test / Simulazione"}</strong>
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Mail size={15} color={integrations.resend ? "#16a34a" : "#d97706"} />
            Email (Resend): <strong>{integrations.resend ? "Attivo" : "Log console"}</strong>
          </span>
        </div>
        <Link href="/admin/settings" style={{ fontSize: "12px", fontWeight: 600, color: "#111", textDecoration: "underline" }}>
          Configura &rarr;
        </Link>
      </div>

      {/* Recent Orders */}
      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "22px", margin: 0 }}>
            Ultimi Ordini
          </h2>
          <Link href="/admin/orders" style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "12px", fontWeight: 600, color: "#111" }}>
            <span>Vedi tutti</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#666" }}>
            Nessun ordine ancora registrato. Appena un cliente effettua un ordine dal Checkout apparirà qui.
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e0d5", color: "#666" }}>
                <th style={{ padding: "8px" }}>Ordine</th>
                <th style={{ padding: "8px" }}>Cliente</th>
                <th style={{ padding: "8px" }}>Metodo</th>
                <th style={{ padding: "8px" }}>Stato</th>
                <th style={{ padding: "8px", textAlign: "right" }}>Totale</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o: any) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f0ece4" }}>
                  <td style={{ padding: "10px 8px", fontWeight: 600 }}>#{o.number}</td>
                  <td style={{ padding: "10px 8px" }}>{o.shippingJson?.fullName || o.email}</td>
                  <td style={{ padding: "10px 8px" }}>{o.paymentMethod}</td>
                  <td style={{ padding: "10px 8px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 600,
                        background: o.status === "PAID" ? "#dcfce7" : "#fef3c7",
                        color: o.status === "PAID" ? "#166534" : "#92400e",
                      }}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 600 }}>
                    {formatEURFromCents(o.totalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminShell>
  );
}
