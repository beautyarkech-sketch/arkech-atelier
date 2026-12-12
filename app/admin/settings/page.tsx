"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { Save, Check } from "lucide-react";

export default function AdminSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [integrations, setIntegrations] = useState<any>({});
  const [form, setForm] = useState({
    shippingStandardCents: 690,
    freeShippingThresholdCents: 15000,
    bankBeneficiary: "",
    bankIban: "",
    contactEmail: "",
    whatsappNumber: "",
  });

  useEffect(() => {
    fetch("/api/admin/settings").then(async (res) => {
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setForm(data.settings);
      setIntegrations(data.integrations || {});
      setLoading(false);
    });
  }, [router]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <AdminShell title="Impostazioni & Pagamenti">
        <p style={{ fontSize: "13px", color: "#666" }}>Caricamento...</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Impostazioni & Pagamenti"
      subtitle="Coordinate bancarie SEPA, spedizione e stato integrazioni Stripe / PayPal / Email"
    >
      <div style={{ display: "grid", gap: "24px", maxWidth: "720px" }}>
        <form
          onSubmit={handleSave}
          style={{
            background: "#fff",
            border: "1px solid #e5e0d5",
            borderRadius: "8px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "22px", margin: 0 }}>
            Coordinate Bancarie (Bonifico SEPA) &amp; Contatti
          </h2>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              Beneficiario Bonifico
            </label>
            <input
              type="text"
              value={form.bankBeneficiary}
              onChange={(e) => setForm({ ...form, bankBeneficiary: e.target.value })}
              style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              IBAN
            </label>
            <input
              type="text"
              value={form.bankIban}
              onChange={(e) => setForm({ ...form, bankIban: e.target.value })}
              style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px", fontFamily: "monospace" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                Email Ufficiale
              </label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                WhatsApp
              </label>
              <input
                type="text"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                Spedizione Standard (centesimi)
              </label>
              <input
                type="number"
                value={form.shippingStandardCents}
                onChange={(e) => setForm({ ...form, shippingStandardCents: Number(e.target.value) })}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                Soglia Spedizione Gratuita (centesimi)
              </label>
              <input
                type="number"
                value={form.freeShippingThresholdCents}
                onChange={(e) => setForm({ ...form, freeShippingThresholdCents: Number(e.target.value) })}
                style={{ width: "100%", padding: "10px 12px", border: "1px solid #d4d4d4", borderRadius: "6px" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "11px 18px",
              borderRadius: "6px",
              background: "#111",
              color: "#fff",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              border: "none",
              cursor: "pointer",
              width: "fit-content",
            }}
          >
            {saved ? <Check size={15} /> : <Save size={15} />}
            <span>{saved ? "SALVATO!" : saving ? "SALVATAGGIO..." : "SALVA IMPOSTAZIONI"}</span>
          </button>
        </form>

        <div
          style={{
            background: "#fff",
            border: "1px solid #e5e0d5",
            borderRadius: "8px",
            padding: "24px",
          }}
        >
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "22px", margin: "0 0 12px" }}>
            Stato Integrazioni Server (.env)
          </h2>
          <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", lineHeight: 2 }}>
            <li>
              PostgreSQL (<code>DATABASE_URL</code>):{" "}
              <strong>{integrations.database ? "Configurato" : "Non configurato (fallback locale attivo)"}</strong>
            </li>
            <li>
              Stripe (<code>STRIPE_SECRET_KEY</code>):{" "}
              <strong>{integrations.stripe ? "Live" : "Modalità test / simulazione"}</strong>
            </li>
            <li>
              PayPal (<code>PAYPAL_CLIENT_ID</code>):{" "}
              <strong>{integrations.paypal ? "Live / Sandbox attivo" : "Modalità test / simulazione"}</strong>
            </li>
            <li>
              Resend Email (<code>RESEND_API_KEY</code>):{" "}
              <strong>{integrations.resend ? "Attivo" : "Log console"}</strong>
            </li>
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
