"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  CreditCard,
  ImageIcon,
  LayoutGrid,
  LogOut,
  QrCode,
  ShieldAlert,
  Tag,
  Users,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import {
  apiFetch,
  clearStaffSession,
  getAuthToken,
  getStaffUser,
  resolveMediaUrl,
  setStaffSession,
} from "@/lib/api";

const ROUTE_PERMISSION_MAP = {
  "/counter": "can_handle_counter",
  "/kitchen": "can_toggle_stock",
  "/analytics": "can_view_analytics",
  "/manage/menu": "can_manage_menu",
  "/manage/vouchers": "can_manage_menu",
  "/manage/branding": "can_manage_menu",
  "/manage/payments": "__ADMIN_ONLY__",
  "/manage/tables": "can_manage_tables",
  "/manage/staff": "can_manage_staff",
};

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = getAuthToken();
    const storedUser = getStaffUser();
    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    setUser(storedUser);

    // Always sync fresh permissions & active status from /api/staff/me/
    apiFetch("/staff/me/", { auth: true })
      .then((freshUser) => {
        if (freshUser) {
          setStaffSession(token, freshUser);
          setUser(freshUser);
        }
      })
      .catch(() => {
        // 401 is handled globally inside apiFetch
      });
  }, [router]);

  async function handleLogout() {
    try {
      await apiFetch("/auth/logout/", { method: "POST", auth: true });
    } catch {
      // Clear local session regardless of network response
    }
    clearStaffSession();
    router.push("/login");
  }

  if (!user) return null;

  const isAdmin = user.role === "RESTAURANT_ADMIN";
  const perms = user.permissions || {};
  const logoUrl = resolveMediaUrl(user.restaurant?.logo);

  const navItems = [
    {
      label: "Counter & Tables",
      href: "/counter",
      icon: LayoutGrid,
      visible: isAdmin || Boolean(perms.can_handle_counter),
    },
    {
      label: "Kitchen Display",
      href: "/kitchen",
      icon: ChefHat,
      visible: isAdmin || Boolean(perms.can_toggle_stock),
    },
    {
      label: "Sales Analytics",
      href: "/analytics",
      icon: BarChart3,
      visible: isAdmin || Boolean(perms.can_view_analytics),
    },
    {
      label: "Menu & Categories",
      href: "/manage/menu",
      icon: Utensils,
      visible: isAdmin || Boolean(perms.can_manage_menu),
    },
    {
      label: "Vouchers & Discounts",
      href: "/manage/vouchers",
      icon: Tag,
      visible: isAdmin || Boolean(perms.can_manage_menu),
    },
    {
      label: "Branding & Settings",
      href: "/manage/branding",
      icon: ImageIcon,
      visible: isAdmin || Boolean(perms.can_manage_menu),
    },
    {
      label: "Payment Settings",
      href: "/manage/payments",
      icon: CreditCard,
      visible: isAdmin,
    },
    {
      label: "Tables & QR Codes",
      href: "/manage/tables",
      icon: QrCode,
      visible: isAdmin || Boolean(perms.can_manage_tables),
    },
    {
      label: "Staff Accounts",
      href: "/manage/staff",
      icon: Users,
      visible: isAdmin || Boolean(perms.can_manage_staff),
    },
  ];

  const visibleNavItems = navItems.filter((item) => item.visible);

  // Route-level guard based on pathname
  const requiredPermKey = Object.entries(ROUTE_PERMISSION_MAP).find(([route]) =>
    pathname.startsWith(route)
  )?.[1];
  const hasRouteAccess =
    isAdmin ||
    !requiredPermKey ||
    (requiredPermKey !== "__ADMIN_ONLY__" && Boolean(perms[requiredPermKey]));

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Permanent Fixed Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-950 text-slate-200 flex flex-col justify-between sticky top-0 h-screen border-r border-slate-800">
        <div className="p-5 space-y-6">
          {/* App & Restaurant Identity */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-800/80">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center overflow-hidden shrink-0 shadow-md">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={user.restaurant?.name || "Restaurant"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <UtensilsCrossed className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {user.restaurant?.name || "TableFlow SaaS"}
              </p>
              <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-orange-400">
                {user.role.replace("_", " ")}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {visibleNavItems.length === 0 ? (
              <p className="text-[11px] text-slate-400 px-3 py-2 leading-relaxed bg-slate-900/60 rounded-xl border border-slate-800">
                No permissions assigned yet. Please ask your Restaurant Admin to grant access.
              </p>
            ) : (
              visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-orange-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white hover:bg-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })
            )}
          </nav>
        </div>

        {/* Bottom Staff Profile & Logout */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="px-2">
            <p className="text-xs font-bold text-white truncate">{user.username}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-rose-950/80 text-slate-300 hover:text-rose-300 border border-slate-800 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        {hasRouteAccess ? (
          children
        ) : (
          <div className="min-h-full flex items-center justify-center p-8">
            <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
              <p className="text-xs text-slate-500">
                You do not have permission to view this page. Please contact your Restaurant Admin if you need access.
              </p>
              {visibleNavItems.length > 0 && (
                <Link
                  href={visibleNavItems[0].href}
                  className="inline-block mt-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
                >
                  Go to {visibleNavItems[0].label}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}