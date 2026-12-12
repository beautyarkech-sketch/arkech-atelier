"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Settings,
  LogOut,
  ExternalLink,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Ordini", icon: ShoppingBag },
  { href: "/admin/products", label: "Prodotti", icon: Package },
  { href: "/admin/settings", label: "Impostazioni & Pagamenti", icon: Settings },
];

export default function AdminShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "#f6f5f2",
        color: "#141414",
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          width: "250px",
          flexShrink: 0,
          background: "#111111",
          color: "#f5f5f5",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "24px 16px",
        }}
      >
        <div>
          <div style={{ padding: "0 10px 22px", borderBottom: "1px solid #262626" }}>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: "20px", letterSpacing: "0.14em" }}>
              ARKECH
            </div>
            <div style={{ fontSize: "10px", letterSpacing: "0.22em", color: "#c5a059", marginTop: "4px" }}>
              ATELIER • ADMIN
            </div>
          </div>

          <nav style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "6px" }}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: active ? 600 : 400,
                    background: active ? "rgba(197, 160, 89, 0.16)" : "transparent",
                    color: active ? "#e2c384" : "#d4d4d4",
                    textDecoration: "none",
                  }}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: "1px solid #262626", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <Link
            href="/"
            target="_blank"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "9px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              color: "#a3a3a3",
              textDecoration: "none",
            }}
          >
            <ExternalLink size={15} />
            <span>Vedi il sito</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "9px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              color: "#f87171",
              background: "transparent",
              border: "none",
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <LogOut size={15} />
            <span>Esci</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: "32px 36px", overflowX: "auto" }}>
        <header style={{ marginBottom: "26px" }}>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "30px", margin: 0, color: "#111" }}>
            {title}
          </h1>
          {subtitle && (
            <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#666" }}>{subtitle}</p>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
