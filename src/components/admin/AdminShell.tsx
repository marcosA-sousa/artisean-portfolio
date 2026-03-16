"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  BarChart3,
  ShoppingCart,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Tag,
} from "lucide-react";
import { signOut } from "next-auth/react";

interface AdminShellProps {
  user: { name?: string | null; email?: string | null };
  children: React.ReactNode;
}

const navItems = [
  { href: "/admin", icon: LayoutDashboard, label: "Dashboard", badgeKey: null },
  { href: "/admin/products", icon: Package, label: "Produtos", badgeKey: "lowStock" as const },
  { href: "/admin/orders", icon: ShoppingCart, label: "Pedidos", badgeKey: "pendingOrders" as const },
  { href: "/admin/coupons", icon: Tag, label: "Cupons", badgeKey: null },
  { href: "/admin/analytics", icon: BarChart3, label: "Analytics", badgeKey: null },
];

export default function AdminShell({ user, children }: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const [badges, setBadges] = useState<{ pendingOrders: number; lowStock: number }>({ pendingOrders: 0, lowStock: 0 });

  const loadBadges = useCallback(() => {
    fetch("/api/analytics?days=1")
      .then((r) => r.json())
      .then((response) => {
        const data = response.data || {};
        setBadges({
          pendingOrders: data.pendingOrdersCount || 0,
          lowStock: data.lowStockProducts?.length || 0,
        });
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    loadBadges();
    const interval = setInterval(loadBadges, 60000);
    return () => clearInterval(interval);
  }, [loadBadges]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-100 transform transition-transform duration-200 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex flex-col h-full">
          {/* Brand */}
          <div className="flex items-center justify-between px-6 h-16 border-b border-gray-100">
            <Link href="/admin">
              <span
                className="text-lg font-bold text-wine tracking-[0.15em] uppercase"
                style={{ fontFamily: "var(--font-display)" }}
              >
                ARTISEAN
              </span>
            </Link>
            <button
              className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/admin" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                    ${isActive
                      ? "bg-wine/10 text-wine"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                    }`}
                >
                  <item.icon size={18} />
                  {item.label}
                  {item.badgeKey && badges[item.badgeKey] > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-[9px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                      {badges[item.badgeKey]}
                    </span>
                  )}
                  {!item.badgeKey && isActive && (
                    <ChevronRight size={14} className="ml-auto" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* User / Logout */}
          <div className="px-3 py-4 border-t border-gray-100">
            <div className="px-3 py-2 mb-2">
              <p className="text-sm font-medium text-gray-800 truncate">
                {user.name || "Admin"}
              </p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/"
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-50 transition-colors"
              >
                Ver Loja
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-500 hover:bg-red-50 transition-colors"
              >
                <LogOut size={14} />
                Sair
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-gray-100 flex items-center px-4 lg:px-8 gap-4">
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-wine/20 flex items-center justify-center text-wine text-xs font-bold">
              {(user.name || "A")[0].toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
