"use client";

import { useEffect, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  Search,
  Check,
  ExternalLink,
} from "lucide-react";

const CATEGORIES = [
  "Completi",
  "T-Shirt",
  "Felpe",
  "Pantaloni",
  "Cappellini",
  "Abaya & Couture",
];
const GENDERS = ["Uomo", "Donna", "Unisex"];

type FormState = {
  slug: string;
  name: string;
  subtitle: string;
  price: string;
  category: string;
  gender: string;
  collection: string;
  color: string;
  sizes: string;
  badge: string;
  stock: string;
  image: string;
  description: string;
  active: boolean;
};

const EMPTY_FORM: FormState = {
  slug: "",
  name: "",
  subtitle: "Rebirth Collection",
  price: "99.98",
  category: "Completi",
  gender: "Unisex",
  collection: "Rebirth Collection",
  color: "Nero",
  sizes: "S, M, L, XL",
  badge: "NUOVO ARRIVO",
  stock: "25",
  image: "/images/products/IMG_0761.JPEG",
  description: "Creazione esclusiva ARKECH ATELIER.",
  active: true,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [storage, setStorage] = useState<string>("local");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3500);
  };

  const loadProducts = async () => {
    const res = await fetch("/api/admin/products");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = await res.json();
    setProducts(data.products || []);
    setStorage(data.storage || "local");
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const openCreate = () => {
    setEditingSlug(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: any) => {
    setEditingSlug(p.slug);
    setForm({
      slug: p.slug || "",
      name: p.name || "",
      subtitle: p.subtitle || "",
      price: String(p.price ?? ""),
      category: p.category || "Completi",
      gender: p.gender || "Unisex",
      collection: p.collection || "Rebirth Collection",
      color: p.color || "",
      sizes: Array.isArray(p.sizes) ? p.sizes.join(", ") : "",
      badge: p.badge || "",
      stock: String(p.stock ?? 25),
      image: p.image || "",
      description: p.description || "",
      active: p.active !== false,
    });
    setModalOpen(true);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify("err", data?.error || "Errore durante il caricamento immagine.");
      } else {
        setForm((f) => ({ ...f, image: data.url }));
        notify("ok", "Immagine caricata con successo.");
      }
    } catch {
      notify("err", "Errore di rete durante l'upload.");
    }
    setUploading(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price.replace(",", ".")),
        stock: Number(form.stock),
        sizes: form.sizes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const res = editingSlug
        ? await fetch(`/api/admin/products/${encodeURIComponent(editingSlug)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        notify("err", data?.error || "Errore nel salvataggio.");
      } else {
        setModalOpen(false);
        await loadProducts();
        notify(
          "ok",
          editingSlug
            ? "Prodotto aggiornato con successo."
            : "Nuovo prodotto aggiunto al catalogo."
        );
      }
    } catch {
      notify("err", "Errore di rete.");
    }
    setSaving(false);
  };

  const handleDelete = async (slug: string, name: string) => {
    if (!window.confirm(`Vuoi eliminare definitivamente "${name}"?`)) return;
    const res = await fetch(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadProducts();
      notify("ok", `Prodotto "${name}" eliminato.`);
    } else {
      notify("err", "Impossibile eliminare il prodotto.");
    }
  };

  const filtered = products.filter((p) => {
    const matchCat = catFilter === "ALL" || p.category === catFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.slug?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 12px",
    border: "1px solid #d4d4d4",
    borderRadius: "6px",
    fontSize: "13px",
  };

  return (
    <AdminShell
      title="Gestione Prodotti"
      subtitle={`${products.length} capi nel catalogo • Archiviazione: ${
        storage === "database" ? "PostgreSQL" : "Locale (data/products.json)"
      }`}
    >
      {message && (
        <div
          style={{
            marginBottom: "16px",
            padding: "11px 16px",
            borderRadius: "6px",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: message.type === "ok" ? "#dcfce7" : "#fee2e2",
            color: message.type === "ok" ? "#166534" : "#991b1b",
            border: `1px solid ${message.type === "ok" ? "#bbf7d0" : "#fecaca"}`,
          }}
        >
          <Check size={15} />
          <span>{message.text}</span>
        </div>
      )}

      {/* Toolbar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "18px",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search
              size={15}
              style={{ position: "absolute", left: "10px", top: "10px", color: "#888" }}
            />
            <input
              type="text"
              placeholder="Cerca prodotto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...inputStyle, paddingLeft: "32px", width: "220px", background: "#fff" }}
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            style={{ ...inputStyle, width: "180px", background: "#fff" }}
          >
            <option value="ALL">Tutte le categorie</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            borderRadius: "6px",
            background: "#111",
            color: "#fff",
            border: "none",
            fontSize: "12px",
            fontWeight: 700,
            letterSpacing: "0.06em",
            cursor: "pointer",
          }}
        >
          <Plus size={16} />
          <span>NUOVO PRODOTTO</span>
        </button>
      </div>

      {/* Products Table */}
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
          <p style={{ fontSize: "13px", color: "#666" }}>Caricamento prodotti...</p>
        ) : filtered.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Nessun prodotto trovato.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "820px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e0d5", color: "#666" }}>
                <th style={{ padding: "8px" }}>Foto</th>
                <th style={{ padding: "8px" }}>Prodotto</th>
                <th style={{ padding: "8px" }}>Categoria</th>
                <th style={{ padding: "8px" }}>Prezzo</th>
                <th style={{ padding: "8px" }}>Stock</th>
                <th style={{ padding: "8px" }}>Stato</th>
                <th style={{ padding: "8px", textAlign: "right" }}>Azioni</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.slug} style={{ borderBottom: "1px solid #f0ece4" }}>
                  <td style={{ padding: "8px" }}>
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{
                        width: "46px",
                        height: "56px",
                        objectFit: "cover",
                        borderRadius: "4px",
                        border: "1px solid #eee",
                      }}
                    />
                  </td>
                  <td style={{ padding: "8px" }}>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ fontSize: "11px", color: "#888" }}>
                      {p.gender} • {p.sizes?.join(", ")}
                    </div>
                  </td>
                  <td style={{ padding: "8px" }}>{p.category}</td>
                  <td style={{ padding: "8px", fontWeight: 700 }}>
                    {Number(p.price).toLocaleString("it-IT", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    €
                  </td>
                  <td style={{ padding: "8px" }}>{p.stock ?? 25}</td>
                  <td style={{ padding: "8px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 600,
                        background: p.active !== false ? "#dcfce7" : "#f3f4f6",
                        color: p.active !== false ? "#166534" : "#6b7280",
                      }}
                    >
                      {p.active !== false ? "Pubblicato" : "Bozza"}
                    </span>
                  </td>
                  <td style={{ padding: "8px", textAlign: "right" }}>
                    <div style={{ display: "inline-flex", gap: "6px" }}>
                      <Link
                        href={`/produit/${p.slug}`}
                        target="_blank"
                        title="Vedi sul sito"
                        style={{
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #e5e0d5",
                          color: "#333",
                          display: "inline-flex",
                        }}
                      >
                        <ExternalLink size={14} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title="Modifica"
                        style={{
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #d4cfc4",
                          background: "#fff",
                          color: "#111",
                          cursor: "pointer",
                          display: "inline-flex",
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.slug, p.name)}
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

      {/* Create / Edit Modal */}
      {modalOpen && (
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
          <form
            onSubmit={handleSubmit}
            style={{
              background: "#fff",
              borderRadius: "10px",
              width: "100%",
              maxWidth: "680px",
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
                {editingSlug ? "Modifica Prodotto" : "Aggiungi Nuovo Prodotto"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Nome Prodotto *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Prezzo (€) *
                </label>
                <input
                  required
                  type="text"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="109.98"
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Categoria
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  style={inputStyle}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Genere
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  style={inputStyle}
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Stock
                </label>
                <input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Taglie (es. S, M, L, XL)
                </label>
                <input
                  value={form.sizes}
                  onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Colore
                </label>
                <input
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                  Badge
                </label>
                <input
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="REBIRTH COLLECTION"
                  style={inputStyle}
                />
              </div>
            </div>

            {/* Image Upload & Preview */}
            <div style={{ border: "1px dashed #d4cfc4", borderRadius: "8px", padding: "12px", display: "flex", gap: "14px", alignItems: "center" }}>
              {form.image && (
                <img
                  src={form.image}
                  alt="Anteprima"
                  style={{ width: "60px", height: "72px", objectFit: "cover", borderRadius: "6px" }}
                />
              )}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                <input
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="/images/products/... oppure URL immagine"
                  style={inputStyle}
                />
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#111",
                    cursor: "pointer",
                    width: "fit-content",
                  }}
                >
                  <Upload size={14} />
                  <span>{uploading ? "Caricamento..." : "Carica immagine dal computer"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: 600, display: "block", marginBottom: "4px" }}>
                Descrizione
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                style={inputStyle}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span>Pubblicato e visibile nel negozio</span>
            </label>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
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
                Annulla
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{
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
                {saving
                  ? "SALVATAGGIO..."
                  : editingSlug
                  ? "SALVA MODIFICHE"
                  : "CREA PRODOTTO"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
