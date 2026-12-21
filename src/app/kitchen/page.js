"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    CheckCircle2,
    ChefHat,
    Clock,
    LayoutDashboard,
    LogOut,
    MessageSquareWarning,
    PackageCheck,
    PackageX,
    RefreshCw,
} from "lucide-react";
import {
    apiFetch,
    clearStaffSession,
    getAuthToken,
    getStaffUser,
    setStaffSession,
} from "@/lib/api";

export default function KitchenAndWaiterPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("QUEUE");
    const [orders, setOrders] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoadingId, setActionLoadingId] = useState(null);

    useEffect(() => {
        const token = getAuthToken();
        const storedUser = getStaffUser();
        if (!token || !storedUser) {
            router.push("/login");
            return;
        }
        setUser(storedUser);

        apiFetch("/staff/me/", { auth: true })
            .then((freshUser) => {
                if (freshUser) {
                    setStaffSession(token, freshUser);
                    setUser(freshUser);
                }
            })
            .catch(() => {
                // 401 handled globally by apiFetch
            });
    }, [router]);

    async function fetchKitchenData(showSpinner = false) {
        if (showSpinner) setLoading(true);
        try {
            const queueData = await apiFetch("/kitchen/queue/", { auth: true });
            setOrders(queueData);

            try {
                const itemsData = await apiFetch("/manage/menu-items/", { auth: true });
                setMenuItems(itemsData);
            } catch {
                // Waiter/staff without can_manage_menu will not load this endpoint
            }
        } catch (err) {
            console.error(err);
        } finally {
            if (showSpinner) setLoading(false);
        }
    }

    useEffect(() => {
        if (!user) return;
        fetchKitchenData(true);
        const interval = setInterval(() => fetchKitchenData(false), 5000);
        return () => clearInterval(interval);
    }, [user]);

    async function handleMarkReady(orderId) {
        setActionLoadingId(orderId);
        try {
            await apiFetch(`/kitchen/orders/${orderId}/ready/`, {
                method: "POST",
                auth: true,
            });
            setOrders((prev) => prev.filter((o) => o.id !== orderId));
        } catch (err) {
            alert(err.message || "Failed to mark order as ready.");
        } finally {
            setActionLoadingId(null);
        }
    }

    async function handleToggleStock(item) {
        setActionLoadingId(item.id);
        try {
            const updated = await apiFetch(
                `/kitchen/menu-items/${item.id}/toggle-stock/`,
                {
                    method: "PATCH",
                    auth: true,
                    body: { is_available: !item.is_available },
                }
            );
            setMenuItems((prev) =>
                prev.map((m) =>
                    m.id === item.id ? { ...m, is_available: updated.is_available } : m
                )
            );
        } catch (err) {
            alert(err.message || "Could not update stock status.");
        } finally {
            setActionLoadingId(null);
        }
    }

    async function handleLogout() {
        try {
            await apiFetch("/auth/logout/", { method: "POST", auth: true });
        } catch {
            // Ignore logout network error and clear local session
        }
        clearStaffSession();
        router.push("/login");
    }

    if (!user) return null;

    const canAccessCounter =
        user.role === "RESTAURANT_ADMIN" ||
        Boolean(user.permissions?.can_handle_counter);

    return (
        <div className="min-h-screen bg-[#FAF9F6] pb-16">
            {/* Top Sticky Kitchen Header */}
            <header className="sticky top-0 z-20 bg-stone-900 text-white px-3 sm:px-4 py-3 sm:py-3.5 shadow-md">
                <div className="max-w-3xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center shrink-0">
                            <ChefHat className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-sm sm:text-base font-bold leading-tight truncate">
                                {user.restaurant?.name || "Kitchen Display"}
                            </h1>
                            <p className="text-[11px] text-stone-400 truncate">
                                {user.username} • {user.role.replace("_", " ")}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        {canAccessCounter && (
                            <button
                                onClick={() => router.push("/counter")}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-xl transition"
                            >
                                <LayoutDashboard className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                                <span className="hidden min-[360px]:inline">Counter</span>
                            </button>
                        )}
                        <button
                            onClick={() => fetchKitchenData(true)}
                            title="Refresh Queue"
                            aria-label="Refresh Queue"
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                            onClick={handleLogout}
                            title="Sign Out"
                            aria-label="Sign Out"
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-rose-950 text-stone-300 hover:text-rose-300 transition"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-3xl mx-auto p-3 sm:p-4 space-y-4 sm:space-y-5">
                {/* Workspace Switcher Tabs */}
                <div className="grid grid-cols-2 gap-2 bg-stone-200/70 p-1.5 rounded-2xl">
                    <button
                        onClick={() => setActiveTab("QUEUE")}
                        className={`py-2.5 px-2 sm:px-4 min-h-[44px] rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition ${activeTab === "QUEUE"
                                ? "bg-white text-stone-900 shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                    >
                        <ChefHat className="w-4 h-4 text-orange-600 shrink-0" />
                        <span className="truncate">Active Orders ({orders.length})</span>
                    </button>

                    <button
                        onClick={() => setActiveTab("STOCK")}
                        className={`py-2.5 px-2 sm:px-4 min-h-[44px] rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition ${activeTab === "STOCK"
                                ? "bg-white text-stone-900 shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                            }`}
                    >
                        <PackageCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">Quick Stock Toggle</span>
                    </button>
                </div>

                {/* TAB 1: Active Kitchen Orders */}
                {activeTab === "QUEUE" && (
                    <>
                        {loading ? (
                            <div className="grid sm:grid-cols-2 gap-4">
                                {[1, 2].map((n) => (
                                    <div
                                        key={n}
                                        className="h-52 rounded-3xl bg-stone-200 animate-pulse"
                                    />
                                ))}
                            </div>
                        ) : orders.length === 0 ? (
                            <div className="bg-white rounded-3xl p-10 border border-stone-200/80 text-center space-y-2">
                                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                                <h2 className="text-base font-bold text-stone-900">
                                    All Caught Up!
                                </h2>
                                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                                    No orders are currently waiting in the kitchen queue. New orders
                                    will appear here automatically.
                                </p>
                            </div>
                        ) : (
                            <div className="grid sm:grid-cols-2 gap-4">
                                {orders.map((order) => {
                                    const minsLeft = Math.ceil((order.remaining_seconds || 0) / 60);
                                    return (
                                        <div
                                            key={order.id}
                                            className="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-sm flex flex-col justify-between space-y-4"
                                        >
                                            <div className="space-y-3.5">
                                                {/* Order Header */}
                                                <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                                                    <div>
                                                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                                            Token
                                                        </span>
                                                        <h3 className="text-2xl font-extrabold text-stone-900">
                                                            #{order.order_token}
                                                        </h3>
                                                    </div>
                                                    <div className="text-right space-y-1">
                                                        <span className="inline-block bg-stone-900 text-white text-xs font-bold px-3 py-1 rounded-full">
                                                            Table {order.table_number}
                                                        </span>
                                                        <p className="text-[11px] font-semibold text-orange-600 flex items-center justify-end gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {minsLeft > 0 ? `${minsLeft}m left` : "Finalizing"}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Dish List (No Prices Shown) */}
                                                <ul className="space-y-2.5">
                                                    {order.items?.map((item) => (
                                                        <li
                                                            key={item.id}
                                                            className="bg-stone-50 rounded-2xl p-3 border border-stone-100"
                                                        >
                                                            <div className="flex items-center gap-2.5">
                                                                <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 font-extrabold text-xs flex items-center justify-center shrink-0">
                                                                    {item.quantity}×
                                                                </span>
                                                                <span className="font-bold text-sm text-stone-900">
                                                                    {item.menu_item_name}
                                                                </span>
                                                            </div>
                                                            {item.special_note && (
                                                                <div className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1.5 rounded-xl">
                                                                    <MessageSquareWarning className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                                                                    <span>{item.special_note}</span>
                                                                </div>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            {/* Tactile Mark Ready Button */}
                                            <button
                                                onClick={() => handleMarkReady(order.id)}
                                                disabled={actionLoadingId === order.id}
                                                className="w-full min-h-[48px] bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition"
                                            >
                                                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                                                {actionLoadingId === order.id
                                                    ? "Updating..."
                                                    : "Mark Order Ready"}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

                {/* TAB 2: Quick Stock Toggle */}
                {activeTab === "STOCK" && (
                    <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-sm space-y-4">
                        <div>
                            <h2 className="text-base font-bold text-stone-900">
                                Dish Availability
                            </h2>
                            <p className="text-xs text-stone-500">
                                Switch off items immediately if ingredients run out in the kitchen.
                            </p>
                        </div>

                        {menuItems.length === 0 ? (
                            <p className="text-xs text-stone-500 py-6 text-center">
                                No menu items loaded. Ask your manager to check menu setup.
                            </p>
                        ) : (
                            <div className="divide-y divide-stone-100">
                                {menuItems.map((item) => (
                                    <div
                                        key={item.id}
                                        className="py-3.5 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-stone-900 break-words">
                                                {item.name}
                                            </p>
                                            <p className="text-[11px] text-stone-400">
                                                {item.category_name}
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => handleToggleStock(item)}
                                            disabled={actionLoadingId === item.id}
                                            className={`px-3.5 py-2 min-h-[40px] shrink-0 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${item.is_available
                                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                                    : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                                                }`}
                                        >
                                            {item.is_available ? (
                                                <>
                                                    <PackageCheck className="w-3.5 h-3.5" />
                                                    In Stock
                                                </>
                                            ) : (
                                                <>
                                                    <PackageX className="w-3.5 h-3.5" />
                                                    Sold Out
                                                </>
                                            )}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}