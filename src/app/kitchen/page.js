"use client";

import { useEffect, useRef, useState } from "react";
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
    XCircle,
} from "lucide-react";
import {
    apiFetch,
    clearStaffSession,
    getAuthToken,
    getStaffUser,
    setStaffSession,
} from "@/lib/api";

function formatAddonSummary(addons) {
    if (!Array.isArray(addons) || addons.length === 0) return "";
    return addons
        .map((a) => {
            const qty = Number(a.quantity || 1);
            return qty > 1 ? `${qty}× ${a.name}` : a.name;
        })
        .join(", ");
}

export default function KitchenAndWaiterPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("QUEUE");
    const [orders, setOrders] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionLoadingId, setActionLoadingId] = useState(null);
    const [popupNotice, setPopupNotice] = useState(null);
    const pollingInFlightRef = useRef(false);
    const isMountedRef = useRef(true);

    function showPopupError(message, title = "Action Failed") {
        setPopupNotice({ title, message: message || "Something went wrong." });
    }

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
        if (!showSpinner && pollingInFlightRef.current) return;
        pollingInFlightRef.current = true;
        if (showSpinner) setLoading(true);
        try {
            const queueData = await apiFetch("/kitchen/queue/", { auth: true });
            if (!isMountedRef.current) return;
            setOrders(queueData);
            setLoadError("");

            try {
                const itemsData = await apiFetch("/manage/menu-items/", { auth: true });
                if (isMountedRef.current) {
                    setMenuItems(itemsData);
                }
            } catch {
                // Waiter/staff without can_manage_menu will not load this endpoint
            }
        } catch (err) {
            console.error(err);
            if (isMountedRef.current) {
                setLoadError(err?.message || "Failed to load kitchen queue.");
            }
        } finally {
            pollingInFlightRef.current = false;
            if (showSpinner && isMountedRef.current) setLoading(false);
        }
    }

    const userId = user?.id ?? user?.username ?? null;

    useEffect(() => {
        if (!userId) return;
        isMountedRef.current = true;
        fetchKitchenData(true);
        const interval = setInterval(() => fetchKitchenData(false), 5000);
        return () => {
            isMountedRef.current = false;
            clearInterval(interval);
        };
    }, [userId]);

    async function handleMarkReady(orderId) {
        setActionLoadingId(orderId);
        try {
            await apiFetch(`/kitchen/orders/${orderId}/ready/`, {
                method: "POST",
                auth: true,
            });
            setOrders((prev) => prev.filter((o) => o.id !== orderId));
        } catch (err) {
            showPopupError(err.message || "Failed to mark order as ready.");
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
            showPopupError(err.message || "Could not update stock status.");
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
                                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-xl transition cursor-pointer"
                            >
                                <LayoutDashboard className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                                <span className="hidden min-[360px]:inline">Counter</span>
                            </button>
                        )}
                        <button
                            onClick={() => fetchKitchenData(true)}
                            title="Refresh Queue"
                            aria-label="Refresh Queue"
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition cursor-pointer"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                            onClick={handleLogout}
                            title="Sign Out"
                            aria-label="Sign Out"
                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-stone-800 hover:bg-rose-950 text-stone-300 hover:text-rose-300 transition cursor-pointer"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-3xl mx-auto p-3 sm:p-4 space-y-4 sm:space-y-5">
                {loadError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-rose-700 font-medium">{loadError}</p>
                        <button
                            type="button"
                            onClick={() => fetchKitchenData(true)}
                            className="px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Workspace Switcher Tabs */}
                <div className="grid grid-cols-2 gap-2 bg-stone-200/70 p-1.5 rounded-2xl">
                    <button
                        onClick={() => setActiveTab("QUEUE")}
                        className={`py-2.5 px-2 sm:px-4 min-h-[44px] rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition cursor-pointer ${
                            activeTab === "QUEUE"
                                ? "bg-white text-stone-900 shadow-xs"
                                : "text-stone-600 hover:text-stone-900"
                        }`}
                    >
                        <ChefHat className="w-4 h-4 text-orange-600 shrink-0" />
                        <span className="truncate">Active Orders ({orders.length})</span>
                    </button>

                    <button
                        onClick={() => setActiveTab("STOCK")}
                        className={`py-2.5 px-2 sm:px-4 min-h-[44px] rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition cursor-pointer ${
                            activeTab === "STOCK"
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
                                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                                                    <div className="min-w-0">
                                                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                                                            Token
                                                        </span>
                                                        <h3 className="text-2xl font-extrabold text-stone-900">
                                                            {order.order_token}
                                                        </h3>
                                                    </div>
                                                    <div className="text-right space-y-1 shrink-0">
                                                        <span className="inline-block bg-stone-900 text-white text-xs font-bold px-3 py-1 rounded-full">
                                                            Table {order.table_number}
                                                        </span>
                                                        <p className="text-[11px] font-semibold text-orange-600 flex items-center justify-end gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {minsLeft > 0 ? `${minsLeft}m left` : "Finalizing"}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Dish List with Variant, Add-ons & Note (No Prices Shown) */}
                                                <ul className="space-y-2.5">
                                                    {order.items?.map((item) => {
                                                        const addonText = formatAddonSummary(
                                                            item.selected_addons
                                                        );
                                                        return (
                                                            <li
                                                                key={item.id}
                                                                className="bg-stone-50 rounded-2xl p-3 border border-stone-100 space-y-1.5"
                                                            >
                                                                <div className="flex items-start gap-2.5">
                                                                    <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-800 font-extrabold text-xs flex items-center justify-center shrink-0">
                                                                        {item.quantity}×
                                                                    </span>
                                                                    <div className="min-w-0 flex-1 pt-0.5">
                                                                        <span className="font-bold text-sm text-stone-900 break-words">
                                                                            {item.menu_item_name}
                                                                            {item.variant_name && (
                                                                                <span className="text-orange-600 font-semibold ml-1.5 text-xs">
                                                                                    ({item.variant_name})
                                                                                </span>
                                                                            )}
                                                                        </span>
                                                                        {addonText && (
                                                                            <p className="text-xs font-semibold text-stone-600 mt-0.5">
                                                                                + {addonText}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {item.special_note && (
                                                                    <div className="flex items-start gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1.5 rounded-xl">
                                                                        <MessageSquareWarning className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                                                                        <span>{item.special_note}</span>
                                                                    </div>
                                                                )}
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            </div>

                                            {/* Tactile Mark Ready Button */}
                                            <button
                                                onClick={() => handleMarkReady(order.id)}
                                                disabled={actionLoadingId === order.id}
                                                className="w-full min-h-[48px] bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-2xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition cursor-pointer"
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
                                            className={`px-3.5 py-2 min-h-[40px] shrink-0 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                                                item.is_available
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
                                                    Stock Out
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

            {/* Centered Notification / Error Popup Modal */}
            {popupNotice && (
                <div
                    className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setPopupNotice(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-2xl border border-stone-200 text-center space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                            <XCircle className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-stone-900">
                                {popupNotice.title}
                            </h3>
                            <p className="text-xs text-stone-500 leading-relaxed">
                                {popupNotice.message}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPopupNotice(null)}
                            className="w-full min-h-[42px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition cursor-pointer"
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}