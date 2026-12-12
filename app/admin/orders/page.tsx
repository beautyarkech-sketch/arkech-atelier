"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { formatEURFromCents } from "@/lib/config";
import { Trash2, Eye, X, Save } from "lucide-react";

const STATUS_OPTIONS = [
  "PENDING",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
];

const PAYMENT_STATUS_OPTIONS = [
  "pending",
  "pending_cod",
  "pending_transfer",
  "created",
  "succeeded",
  "refunded",
];

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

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

  const saveOrder = async () => {
    if (!selected) return;
    setSaving(true);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(selected.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: selected.status,
        paymentStatus: selected.paymentStatus,
        carrier: selected.carrier || null,
        trackingNumber: selected.trackingNumber || null,
        notes: selected.notes || null,
      }),
    });
    if (res.ok) {
      await loadOrders();
      setSelected(null);
    }
    setSaving(false);
  };

  const deleteOrder = async (id: string, number: string) => {
    if (!window.confirm(`Eliminare definitivamente l'ordine #${number}?`)) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSelected(null);
      await loadOrders();
    }
  };

  const filtered =
    filter === "ALL"
      ? orders
      : orders.filter((o) => o.status === filter || o.paymentMethod === filter);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 12px",
    border: "1px solid #d4d4d4",
    borderRadius: "6px",
    fontSize: "13px",
  };

  return (
    <AdminShell
      title="Gestione Ordini"
      subtitle="Controlla pagamenti Stripe, PayPal, Bonifico SEPA e Contrassegno, tracking e note"
    >
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "18px" }}>
        {[
          "ALL",
          "PAID",
          "PENDING",
          "PROCESSING",
          "SHIPPED",
          "stripe",
          "paypal",
          "cod",
          "bank_transfer",
        ].map((f) => (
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

      <div
        style={{
          background: "#fff",
          border: "1px solid #e5e0d5",
          borderRadius: "8px",
          padding: "18px",
          overflowX: "auto",
        }}
      >
        {loading ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Caricamento ordini...</p>
        ) : filtered.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Nessun ordine trovato.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "820px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e0d5", color: "#666" }}>
                <th style={{ padding: "8px" }}>Numero</th>
                <th style={{ padding: "8px" }}>Data</th>
                <th style={{ padding: "8px" }}>Cliente</th>
                <th style={{ padding: "8px" }}>Pagamento</th>
                <th style={{ padding: "8px" }}>Totale</th>
                <th style={{ padding: "8px" }}>Stato</th>
                <th style={{ padding: "8px", textAlign: "right" }}>Azioni</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f0ece4" }}>
                  <td style={{ padding: "12px 8px", fontWeight: 700 }}>#{o.number}</td>
                  <td style={{ padding: "12px 8px", color: "#666" }}>
                    {new Date(o.createdAt).toLocaleDateString("it-IT")}
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <div><strong>{o.shippingJson?.fullName || "-"}</strong></div>
                    <div style={{ fontSize: "12px", color: "#666" }}>{o.email}</div>
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <div style={{ fontWeight: 600 }}>{o.paymentMethod}</div>
                    <div style={{ fontSize: "11px", color: "#666" }}>{o.paymentStatus}</div>
                  </td>
                  <td style={{ padding: "12px 8px", fontWeight: 700 }}>
                    {formatEURFromCents(o.totalCents)}
                  </td>
                  <td style={{ padding: "12px 8px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 600,
                        background:
                          o.status === "PAID" || o.status === "DELIVERED"
                            ? "#dcfce7"
                            : o.status === "CANCELLED"
                            ? "#fee2e2"
                            : "#fef3c7",
                        color:
                          o.status === "PAID" || o.status === "DELIVERED"
                            ? "#166534"
                            : o.status === "CANCELLED"
                            ? "#991b1b"
                            : "#92400e",
                      }}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td style={{ padding: "12px 8px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => setSelected({ ...o })}
                        title="Dettagli e modifica"
                        style={{
                          padding: "6px 10px",
                          borderRadius: "6px",
                          border: "1px solid #d4cfc4",
                          background: "#fff",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                        }}
                      >
                        <Eye size={14} />
                        <span>Gestisci</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOrder(o.id, o.number)}
                        title="Elimina"
                        style={{
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#b91c1c",
                          cursor: "pointer",
                          display: "inline-flex",
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "10px",
              width: "100%",
              maxWidth: "600px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "26px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "24px", margin: 0 }}>
                Ordine #{selected.number}
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ background: "#f8f6f2", padding: "12px", borderRadius: "6px", fontSize: "13px" }}>
              <div><strong>Cliente:</strong> {selected.shippingJson?.fullName || "-"} ({selected.email})</div>
              <div><strong>Telefono:</strong> {selected.shippingJson?.phone || "-"}</div>
              <div>
                <strong>Indirizzo:</strong> {selected.shippingJson?.address || ""},{" "}
                {selected.shippingJson?.postalCode || ""} {selected.shippingJson?.city || ""}
              </div>
              <div style={{ marginTop: "8px" }}>
                <strong>Capi:</strong>{" "}
                {selected.items?.map((i: any) => `${i.quantity}x ${i.nameSnapshot} (${i.size})`).join(" • ")}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Stato Ordine
                </label>
                <select
                  value={selected.status}
                  onChange={(e) => setSelected({ ...selected, status: e.target.value })}
                  style={inputStyle}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Stato Pagamento
                </label>
                <select
                  value={selected.paymentStatus}
                  onChange={(e) => setSelected({ ...selected, paymentStatus: e.target.value })}
                  style={inputStyle}
                >
                  {PAYMENT_STATUS_OPTIONS.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Corriere
                </label>
                <input
                  value={selected.carrier || ""}
                  onChange={(e) => setSelected({ ...selected, carrier: e.target.value })}
                  placeholder="GLS / DHL / BRT"
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Codice Tracking
                </label>
                <input
                  value={selected.trackingNumber || ""}
                  onChange={(e) => setSelected({ ...selected, trackingNumber: e.target.value })}
                  placeholder="IT123456789"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                Note interne
              </label>
              <textarea
                rows={3}
                value={selected.notes || ""}
                onChange={(e) => setSelected({ ...selected, notes: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setSelected(null)}
                style={{
                  padding: "10px 16px",
                  borderRadius: "6px",
                  border: "1px solid #d4d4d4",
                  background: "#fff",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                Chiudi
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={saveOrder}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "10px 18px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#111",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                <Save size={14} />
                <span>{saving ? "SALVATAGGIO..." : "SALVA AGGIORNAMENTI"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
