"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { formatEURFromCents } from "@/lib/config";

const STATUS_OPTIONS = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"];

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadOrders = async () => {
    const res = await fetch("/api/admin/orders");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = await res.json();
    setOrders(data.orders || []);
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setSavingId(id);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadOrders();
    }
    setSavingId(null);
  };

  const filtered =
    filter === "ALL" ? orders : orders.filter((o) => o.status === filter || o.paymentMethod === filter);

  return (
    <AdminShell title="Gestione Ordini" subtitle="Controlla pagamenti Stripe, PayPal, Bonifico SEPA e Contrassegno">
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "18px" }}>
        {["ALL", "PAID", "PENDING", "PROCESSING", "SHIPPED", "stripe", "paypal", "cod", "bank_transfer"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            style={{
              padding: "7px 12px",
              borderRadius: "999px",
              fontSize: "12px",
              border: "1px solid #d4cfc4",
              background: filter === f ? "#111" : "#fff",
              color: filter === f ? "#fff" : "#333",
              cursor: "pointer",
            }}
          >
            {f === "ALL" ? "Tutti" : f}
          </button>
        ))}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e0d5", borderRadius: "8px", padding: "18px", overflowX: "auto" }}>
        {loading ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Caricamento ordini...</p>
        ) : filtered.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Nessun ordine trovato per questo filtro.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "780px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e0d5", color: "#666" }}>
                <th style={{ padding: "8px" }}>Numero</th>
                <th style={{ padding: "8px" }}>Data</th>
                <th style={{ padding: "8px" }}>Cliente &amp; Città</th>
                <th style={{ padding: "8px" }}>Capi</th>
                <th style={{ padding: "8px" }}>Pagamento</th>
                <th style={{ padding: "8px" }}>Totale</th>
                <th style={{ padding: "8px" }}>Stato</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f0ece4", verticalAlign: "top" }}>
                  <td style={{ padding: "12px 8px", fontWeight: 700 }}>#{o.number}</td>
                  <td style={{ padding: "12px 8px", color: "#666" }}>
                    {new Date(o.createdAt).toLocaleDateString("it-IT")}
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <div><strong>{o.shippingJson?.fullName || "-"}</strong></div>
                    <div style={{ fontSize: "12px", color: "#666" }}>{o.email}</div>
                    <div style={{ fontSize: "12px", color: "#666" }}>
                      {o.shippingJson?.phone || ""} • {o.shippingJson?.city || ""}
                    </div>
                  </td>
                  <td style={{ padding: "12px 8px", fontSize: "12px" }}>
                    {o.items?.map((i: any, idx: number) => (
                      <div key={idx}>
                        {i.quantity}x {i.nameSnapshot} ({i.size})
                      </div>
                    ))}
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <div style={{ fontWeight: 600 }}>{o.paymentMethod}</div>
                    <div style={{ fontSize: "11px", color: "#666" }}>{o.paymentStatus}</div>
                  </td>
                  <td style={{ padding: "12px 8px", fontWeight: 700 }}>
                    {formatEURFromCents(o.totalCents)}
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <select
                      value={o.status}
                      disabled={savingId === o.id}
                      onChange={(e) => updateStatus(o.id, e.target.value)}
                      style={{
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #d4d4d4",
                        fontSize: "12px",
                      }}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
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
