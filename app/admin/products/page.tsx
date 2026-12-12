"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [storage, setStorage] = useState<string>("static");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/products").then(async (res) => {
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setProducts(data.products || []);
      setStorage(data.storage || "static");
      setLoading(false);
    });
  }, [router]);

  return (
    <AdminShell
      title="Catalogo Prodotti"
      subtitle={`${products.length} capi • Sorgente: ${storage === "database" ? "PostgreSQL" : "Catalogo statico (lib/products.ts)"}`}
    >
      <div style={{ background: "#fff", border: "1px solid #e5e0d5", borderRadius: "8px", padding: "18px", overflowX: "auto" }}>
        {loading ? (
          <p style={{ fontSize: "13px", color: "#666" }}>Caricamento prodotti...</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", minWidth: "700px" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e0d5", color: "#666" }}>
                <th style={{ padding: "8px" }}>Foto</th>
                <th style={{ padding: "8px" }}>Prodotto</th>
                <th style={{ padding: "8px" }}>Categoria</th>
                <th style={{ padding: "8px" }}>Genere</th>
                <th style={{ padding: "8px" }}>Prezzo</th>
                <th style={{ padding: "8px" }}>Taglie</th>
                <th style={{ padding: "8px" }}>Link</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.slug} style={{ borderBottom: "1px solid #f0ece4" }}>
                  <td style={{ padding: "8px" }}>
                    <img
                      src={p.image}
                      alt={p.name}
                      style={{ width: "44px", height: "54px", objectFit: "cover", borderRadius: "4px" }}
                    />
                  </td>
                  <td style={{ padding: "8px" }}>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div style={{ fontSize: "11px", color: "#888" }}>{p.slug}</div>
                  </td>
                  <td style={{ padding: "8px" }}>{p.category}</td>
                  <td style={{ padding: "8px" }}>{p.gender}</td>
                  <td style={{ padding: "8px", fontWeight: 700 }}>
                    {Number(p.price).toLocaleString("it-IT", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    €
                  </td>
                  <td style={{ padding: "8px", fontSize: "12px" }}>{p.sizes?.join(", ")}</td>
                  <td style={{ padding: "8px" }}>
                    <Link
                      href={`/produit/${p.slug}`}
                      target="_blank"
                      style={{ fontSize: "12px", textDecoration: "underline", color: "#111" }}
                    >
                      Apri
                    </Link>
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
