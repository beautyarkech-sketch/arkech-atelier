"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Credenziali non valide.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Errore di connessione.");
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "80vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 20px",
        background: "#f6f5f2",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#fff",
          border: "1px solid #e5e0d5",
          borderRadius: "10px",
          padding: "36px 32px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.05)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              background: "#111",
              color: "#c5a059",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: "12px",
            }}
          >
            <Lock size={20} />
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "26px", margin: 0 }}>
            Admin Arkech Atelier
          </h1>
          <p style={{ fontSize: "13px", color: "#666", margin: "6px 0 0" }}>
            Accedi per gestire ordini, pagamenti e catalogo
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label htmlFor="admin-email" style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              Email Admin
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="info@arkechatelier.com"
              style={{
                width: "100%",
                padding: "11px 14px",
                border: "1px solid #d4d4d4",
                borderRadius: "6px",
                fontSize: "14px",
              }}
            />
          </div>

          <div>
            <label htmlFor="admin-pass" style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
              Password
            </label>
            <input
              id="admin-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              style={{
                width: "100%",
                padding: "11px 14px",
                border: "1px solid #d4d4d4",
                borderRadius: "6px",
                fontSize: "14px",
              }}
            />
          </div>

          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "10px 12px", borderRadius: "6px", fontSize: "13px" }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "12px 18px",
              borderRadius: "6px",
              background: "#111",
              color: "#fff",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.1em",
              border: "none",
              cursor: "pointer",
              marginTop: "4px",
            }}
          >
            <span>{loading ? "ACCESSO..." : "ACCEDI AL PANNELLO"}</span>
            <ArrowRight size={15} />
          </button>
        </form>
      </div>
    </main>
  );
}
