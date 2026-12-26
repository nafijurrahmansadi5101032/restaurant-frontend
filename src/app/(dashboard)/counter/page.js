"use client";

import { useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    ArrowLeftRight,
    BellRing,
    CheckCircle2,
    Minus,
    Plus,
    Printer,
    RefreshCw,
    Sparkles,
    Wallet,
    X,
    XCircle,
} from "lucide-react";
import { apiFetch, getStaffUser } from "@/lib/api";

const TABLE_STATUS_STYLES = {
    AVAILABLE: {
        label: "Available",
        card: "bg-emerald-50/70 border-emerald-200 text-emerald-950",
        dot: "bg-emerald-500",
        badge: "bg-emerald-100 text-emerald-800",
    },
    BROWSING: {
        label: "Browsing Menu",
        card: "bg-sky-50/70 border-sky-200 text-sky-950",
        dot: "bg-sky-500",
        badge: "bg-sky-100 text-sky-800",
    },
    CASH_REQUEST: {
        label: "Cash Request",
        card: "bg-amber-50 border-amber-300 text-amber-950 ring-1 ring-amber-400/50",
        dot: "bg-amber-500 animate-ping",
        badge: "bg-amber-200 text-amber-900",
    },
    IN_PROCESS: {
        label: "Cooking",
        card: "bg-orange-50/70 border-orange-200 text-orange-950",
        dot: "bg-orange-500",
        badge: "bg-orange-100 text-orange-800",
    },
    SERVED: {
        label: "Served",
        card: "bg-indigo-50/70 border-indigo-200 text-indigo-950",
        dot: "bg-indigo-500",
        badge: "bg-indigo-100 text-indigo-800",
    },
    NEEDS_CLEANING: {
        label: "Needs Cleaning",
        card: "bg-rose-50/70 border-rose-200 text-rose-950",
        dot: "bg-rose-500",
        badge: "bg-rose-100 text-rose-800",
    },
};

function formatOrderToken(token) {
    if (!token) return "";
    return token.startsWith("#") ? token : `#${token}`;
}

function formatOrderStatusLabel(status) {
    if (status === "IN_PROCESS") return "COOKING";
    if (!status) return "";
    return status.replaceAll("_", " ");
}

function formatAddonSummary(addons) {
    if (!Array.isArray(addons) || addons.length === 0) return "";
    return addons
        .map((a) => {
            const qty = Number(a.quantity || 1);
            return qty > 1 ? `${qty}× ${a.name}` : a.name;
        })
        .join(", ");
}

export default function CounterDashboardPage() {
    const [currentUser, setCurrentUser] = useState(null);
    const [tables, setTables] = useState([]);
    const [orders, setOrders] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [orderFilter, setOrderFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    // Order Adjustment & Cash Refund Modal State
    const [adjustOrder, setAdjustOrder] = useState(null);
    const [adjustItems, setAdjustItems] = useState([]);
    const [adjustSubmitting, setAdjustSubmitting] = useState(false);

    // Custom Centered Popup Modal States (Replaces browser alert/confirm)
    const [cancelConfirmOrder, setCancelConfirmOrder] = useState(null);
    const [popupNotice, setPopupNotice] = useState(null); // { title, message, type: "error" | "success" }

    useEffect(() => {
        setCurrentUser(getStaffUser());
    }, []);

    const canRefundCash =
        currentUser?.role === "RESTAURANT_ADMIN" ||
        Boolean(currentUser?.permissions?.can_refund_cash);

    function showPopupError(message, title = "Action Failed") {
        setPopupNotice({ title, message: message || "Something went wrong.", type: "error" });
    }

    async function loadDashboardData(showSpinner = false) {
        if (showSpinner) setLoading(true);
        try {
            const [tablesRes, ordersRes] = await Promise.all([
                apiFetch("/counter/tables/", { auth: true }),
                apiFetch("/counter/orders/", { auth: true }),
            ]);
            setTables(tablesRes);
            setOrders(ordersRes);
        } catch (err) {
            console.error(err);
        } finally {
            if (showSpinner) setLoading(false);
        }

        // Load menu items separately so a 403 does not block Counter tables/orders
        try {
            const menuRes = await apiFetch("/manage/menu-items/", { auth: true });
            setMenuItems(menuRes.filter((m) => m.is_available));
        } catch {
            // Staff without can_manage_menu will simply not load replacement menu items
        }
    }

    useEffect(() => {
        loadDashboardData(true);
        const interval = setInterval(() => loadDashboardData(false), 5000);
        return () => clearInterval(interval);
    }, []);

    async function handleTableStatusChange(tableId, liveStatus) {
        setBusyId(`table-${tableId}`);
        try {
            const updated = await apiFetch(`/counter/tables/${tableId}/status/`, {
                method: "PATCH",
                auth: true,
                body: { live_status: liveStatus },
            });
            setTables((prev) => prev.map((t) => (t.id === tableId ? updated : t)));
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function handleConfirmCash(orderId) {
        setBusyId(`order-${orderId}`);
        try {
            await apiFetch(`/counter/orders/${orderId}/confirm-cash/`, {
                method: "POST",
                auth: true,
            });
            await loadDashboardData(false);
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function confirmCancelCashOrder() {
        if (!cancelConfirmOrder) return;
        const orderId = cancelConfirmOrder.id;
        setCancelConfirmOrder(null);
        setBusyId(`cancel-${orderId}`);
        try {
            await apiFetch(`/counter/orders/${orderId}/cancel-cash/`, {
                method: "POST",
                auth: true,
            });
            await loadDashboardData(false);
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function handleMarkKotPrinted(orderId) {
        setBusyId(`kot-${orderId}`);
        try {
            await apiFetch(`/counter/orders/${orderId}/kot-printed/`, {
                method: "POST",
                auth: true,
            });
            setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, kot_printed: true } : o))
            );
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function handleCallPickup(orderId) {
        setBusyId(`call-${orderId}`);
        try {
            await apiFetch(`/counter/orders/${orderId}/call-pickup/`, {
                method: "POST",
                auth: true,
            });
            await loadDashboardData(false);
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    async function handleMarkServed(orderId) {
        setBusyId(`serve-${orderId}`);
        try {
            await apiFetch(`/counter/orders/${orderId}/served/`, {
                method: "POST",
                auth: true,
            });
            await loadDashboardData(false);
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    function openAdjustModal(order) {
        setAdjustOrder(order);
        setAdjustItems(
            (order.items || []).map((item) => {
                const addons = Array.isArray(item.selected_addons)
                    ? item.selected_addons.map((a) => ({
                          id: a.id,
                          name: a.name,
                          price: parseFloat(a.price || 0),
                          quantity: Number(a.quantity || 1),
                      }))
                    : [];
                const addonsUnitTotal = addons.reduce(
                    (sum, a) => sum + a.price * a.quantity,
                    0
                );
                const basePrice = Math.max(
                    0,
                    parseFloat(item.unit_price || 0) - addonsUnitTotal
                );

                // Match variant_id from menuItems if available
                const menuObj = menuItems.find((m) => m.id === item.menu_item);
                const matchedVariant = menuObj?.variants?.find(
                    (v) => v.name === item.variant_name
                );

                return {
                    key: `${item.id}-${item.menu_item}`,
                    menu_item_id: item.menu_item,
                    variant_id: matchedVariant ? matchedVariant.id : null,
                    variant_name: item.variant_name || "",
                    name: item.menu_item_name,
                    base_price: basePrice,
                    addons,
                    quantity: item.quantity,
                    special_note: item.special_note || "",
                };
            })
        );
    }

    function updateAdjustItemQty(itemKey, delta) {
        setAdjustItems((prev) => {
            const idx = prev.findIndex((i) => i.key === itemKey);
            if (idx === -1) return prev;
            const updated = [...prev];
            const nextQty = updated[idx].quantity + delta;
            if (nextQty <= 0) {
                updated.splice(idx, 1);
            } else {
                updated[idx] = { ...updated[idx], quantity: nextQty };
            }
            return updated;
        });
    }

    function updateAdjustAddonQty(itemKey, addonId, delta) {
        setAdjustItems((prev) =>
            prev.map((item) => {
                if (item.key !== itemKey) return item;
                const updatedAddons = item.addons
                    .map((addon) => {
                        if (addon.id !== addonId) return addon;
                        const nextQty = addon.quantity + delta;
                        return { ...addon, quantity: nextQty };
                    })
                    .filter((addon) => addon.quantity > 0);
                return { ...item, addons: updatedAddons };
            })
        );
    }

    function addReplacementItem(menuItem) {
        const hasRequiredVariant = (menuItem.variants || []).some(
            (v) => v.is_available !== false
        );
        if (hasRequiredVariant) {
            showPopupError(
                `"${menuItem.name}" has required size/variant options and cannot be quick-added without selecting a variant.`,
                "Variant Selection Required"
            );
            return;
        }

        const effectivePrice = getEffectivePrice(menuItem);
        setAdjustItems((prev) => {
            const existingIdx = prev.findIndex(
                (i) =>
                    i.menu_item_id === menuItem.id &&
                    !i.variant_id &&
                    i.addons.length === 0
            );
            if (existingIdx !== -1) {
                const updated = [...prev];
                updated[existingIdx] = {
                    ...updated[existingIdx],
                    quantity: updated[existingIdx].quantity + 1,
                };
                return updated;
            }
            return [
                ...prev,
                {
                    key: `new-${menuItem.id}-${Date.now()}`,
                    menu_item_id: menuItem.id,
                    variant_id: null,
                    variant_name: "",
                    name: menuItem.name,
                    base_price: effectivePrice,
                    addons: [],
                    quantity: 1,
                    special_note: "",
                },
            ];
        });
    }

    const adjustSummary = useMemo(() => {
        if (!adjustOrder || !adjustOrder.payment) {
            return { netPaid: 0, newTotal: 0, diff: 0, hasVoucherDiscount: false };
        }
        const netPaid =
            parseFloat(adjustOrder.payment.paid_amount) -
            parseFloat(adjustOrder.payment.cash_refunded_amount);
        const newSubtotal = adjustItems.reduce((sum, item) => {
            const addonsUnitTotal = item.addons.reduce(
                (aSum, a) => aSum + a.price * a.quantity,
                0
            );
            return sum + (item.base_price + addonsUnitTotal) * item.quantity;
        }, 0);
        const discount = parseFloat(adjustOrder.discount_amount || 0);
        const newTotal = Math.max(0, newSubtotal - discount);
        return {
            netPaid,
            newTotal,
            diff: newTotal - netPaid,
            hasVoucherDiscount: discount > 0,
        };
    }, [adjustOrder, adjustItems]);

    async function submitOrderAdjustment(e) {
        e.preventDefault();
        if (!adjustOrder) return;

        const isFullRefund = adjustItems.length === 0;

        setAdjustSubmitting(true);
        try {
            await apiFetch(`/counter/orders/${adjustOrder.id}/adjust/`, {
                method: "POST",
                auth: true,
                body: {
                    items: adjustItems.map((i) => ({
                        menu_item_id: i.menu_item_id,
                        variant_id: i.variant_id || null,
                        addon_ids: i.addons.flatMap((a) =>
                            Array(a.quantity).fill(a.id)
                        ),
                        quantity: i.quantity,
                        special_note: i.special_note,
                    })),
                    ...(isFullRefund
                        ? {
                              refund_amount: Math.max(0, adjustSummary.netPaid),
                              refund_type: "FULL",
                          }
                        : {}),
                },
            });
            setAdjustOrder(null);
            await loadDashboardData(false);
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setAdjustSubmitting(false);
        }
    }

    const filteredOrders = useMemo(() => {
        if (orderFilter === "ALL") {
            return orders.filter((o) =>
                [
                    "AWAITING_CASH",
                    "IN_PROCESS",
                    "READY_FOR_PICKUP",
                    "ADJUSTED",
                ].includes(o.status)
            );
        }
        return orders.filter((o) => o.status === orderFilter);
    }, [orders, orderFilter]);

    return (
        <div className="p-4 sm:p-6 max-w-[1600px] mx-auto space-y-5 sm:space-y-6">
            {/* Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                        Counter & Live Floor Monitor
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Real-time table occupancy, cash confirmations, KOT tracking, and refunds
                    </p>
                </div>

                <button
                    onClick={() => loadDashboardData(true)}
                    className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl shadow-2xs transition cursor-pointer shrink-0"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    Sync Live Feed
                </button>
            </div>

            {/* Split Screen Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* LEFT COLUMN (7 cols): Live Table CCTV Grid */}
                <section className="lg:col-span-7 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900">
                            Live Table Floor ({tables.length})
                        </h2>
                        <span className="text-[11px] font-medium text-slate-400">
                            Auto-refreshes every 5s
                        </span>
                    </div>

                    <div className="grid grid-cols-1 min-[420px]:grid-cols-2 xl:grid-cols-3 gap-3.5">
                        {tables.map((table) => {
                            const style =
                                TABLE_STATUS_STYLES[table.live_status] ||
                                TABLE_STATUS_STYLES.AVAILABLE;

                            return (
                                <div
                                    key={table.id}
                                    className={`rounded-2xl p-4 border transition-all flex flex-col justify-between space-y-3 ${style.card}`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                                                Table
                                            </span>
                                            <h3 className="text-xl font-extrabold leading-tight">
                                                {table.table_number}
                                            </h3>
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full ${style.badge}`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                                            {style.label}
                                        </span>
                                    </div>

                                    {/* Quick Table Status Controls */}
                                    <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-2">
                                        {table.live_status !== "AVAILABLE" ? (
                                            <button
                                                onClick={() =>
                                                    handleTableStatusChange(table.id, "AVAILABLE")
                                                }
                                                disabled={busyId === `table-${table.id}`}
                                                className="w-full min-h-[38px] py-1.5 px-2.5 rounded-xl bg-white/95 border border-emerald-200/80 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-emerald-800 font-bold text-[11px] shadow-2xs hover:shadow-sm active:scale-[0.98] transition-all duration-150 cursor-pointer disabled:opacity-50"
                                            >
                                                Mark Available
                                            </button>
                                        ) : (
                                            <span className="text-[11px] font-medium opacity-70">
                                                Ready for guests
                                            </span>
                                        )}

                                        {table.live_status === "SERVED" && (
                                            <button
                                                onClick={() =>
                                                    handleTableStatusChange(table.id, "NEEDS_CLEANING")
                                                }
                                                disabled={busyId === `table-${table.id}`}
                                                className="min-h-[38px] py-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 hover:shadow-sm active:scale-[0.98] text-white font-bold text-[11px] transition-all duration-150 cursor-pointer shrink-0 disabled:opacity-50"
                                            >
                                                Clean
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* RIGHT COLUMN (5 cols): Active Order Queue */}
                <section className="lg:col-span-5 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-900">
                            Counter Order Queue
                        </h2>
                    </div>

                    {/* Filter Pills */}
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                        {[
                            { key: "ALL", label: "Active All" },
                            { key: "AWAITING_CASH", label: "Cash Requests" },
                            { key: "IN_PROCESS", label: "Cooking" },
                            { key: "READY_FOR_PICKUP", label: "Ready" },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setOrderFilter(tab.key)}
                                className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                                    orderFilter === tab.key
                                        ? "bg-slate-900 text-white"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Order Cards */}
                    <div className="space-y-3.5 lg:max-h-[75vh] lg:overflow-y-auto lg:pr-1">
                        {filteredOrders.length === 0 ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                No orders in this queue right now.
                            </div>
                        ) : (
                            filteredOrders.map((order) => {
                                const isCashPending = order.status === "AWAITING_CASH";
                                const isReady = order.status === "READY_FOR_PICKUP";

                                return (
                                    <div
                                        key={order.id}
                                        className={`rounded-2xl p-4 border space-y-3 ${
                                            isCashPending
                                                ? "bg-amber-50/60 border-amber-300"
                                                : isReady
                                                ? "bg-emerald-50/60 border-emerald-300"
                                                : "bg-slate-50/70 border-slate-200"
                                        }`}
                                    >
                                        {/* Ticket Top Row */}
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-lg font-extrabold text-slate-900">
                                                        {formatOrderToken(order.order_token)}
                                                    </span>
                                                    <span className="text-xs font-bold bg-slate-900 text-white px-2.5 py-0.5 rounded-full">
                                                        Table {order.table_number}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                                                    {order.payment?.payment_method} •{" "}
                                                    <span className="text-slate-900 font-bold">
                                                        ৳ {parseFloat(order.payment?.total_amount || 0).toFixed(0)}
                                                    </span>
                                                </p>
                                            </div>

                                            <div className="text-right space-y-1">
                                                <span
                                                    className={`inline-block text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                                                        isCashPending
                                                            ? "bg-amber-200 text-amber-900"
                                                            : isReady
                                                            ? "bg-emerald-200 text-emerald-900"
                                                            : "bg-orange-100 text-orange-800"
                                                    }`}
                                                >
                                                    {formatOrderStatusLabel(order.status)}
                                                </span>
                                                {order.kot_printed && (
                                                    <p className="text-[10px] font-bold text-slate-500 flex items-center justify-end gap-1">
                                                        <Printer className="w-3 h-3 text-emerald-600" />
                                                        KOT Printed
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Items Summary */}
                                        <div className="bg-white rounded-xl p-3 border border-slate-200/60 space-y-1.5">
                                            {order.items?.map((item) => {
                                                const addonText = formatAddonSummary(item.selected_addons);
                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="flex items-start justify-between text-xs gap-2"
                                                    >
                                                        <div className="min-w-0">
                                                            <span className="font-bold text-slate-800">
                                                                {item.quantity}× {item.menu_item_name}
                                                                {item.variant_name && (
                                                                    <span className="text-orange-600 font-semibold ml-1">
                                                                        ({item.variant_name})
                                                                    </span>
                                                                )}
                                                            </span>
                                                            {addonText && (
                                                                <span className="block text-[11px] text-slate-500">
                                                                    + {addonText}
                                                                </span>
                                                            )}
                                                            {item.special_note && (
                                                                <span className="block text-[11px] text-orange-600 font-medium">
                                                                    Note: {item.special_note}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-slate-500 font-semibold shrink-0">
                                                            ৳ {parseFloat(item.subtotal).toFixed(0)}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            {isCashPending && (
                                                <>
                                                    <button
                                                        onClick={() => handleConfirmCash(order.id)}
                                                        disabled={busyId === `order-${order.id}`}
                                                        className="flex-1 min-h-[42px] bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Wallet className="w-3.5 h-3.5" />
                                                        Confirm Cash & Start
                                                    </button>
                                                    <button
                                                        onClick={() => setCancelConfirmOrder(order)}
                                                        disabled={busyId === `cancel-${order.id}`}
                                                        className="min-h-[42px] bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-300 hover:border-rose-600 font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer disabled:opacity-50"
                                                    >
                                                        <XCircle className="w-3.5 h-3.5" />
                                                        Cancel
                                                    </button>
                                                </>
                                            )}

                                            {!isCashPending && !order.kot_printed && (
                                                <button
                                                    onClick={() => handleMarkKotPrinted(order.id)}
                                                    disabled={busyId === `kot-${order.id}`}
                                                    className="min-h-[40px] bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                >
                                                    <Printer className="w-3.5 h-3.5" />
                                                    Print KOT
                                                </button>
                                            )}

                                            {!isCashPending && canRefundCash && (
                                                <button
                                                    onClick={() => openAdjustModal(order)}
                                                    className="min-h-[40px] bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                >
                                                    <ArrowLeftRight className="w-3.5 h-3.5" />
                                                    Adjust / Refund
                                                </button>
                                            )}

                                            {!isCashPending && (
                                                <button
                                                    onClick={() => handleCallPickup(order.id)}
                                                    disabled={busyId === `call-${order.id}`}
                                                    className="min-h-[40px] bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                                                >
                                                    <BellRing className="w-3.5 h-3.5" />
                                                    {isReady ? "Call Again" : "Call Pickup"}
                                                </button>
                                            )}

                                            {!isCashPending && (
                                                <button
                                                    onClick={() => handleMarkServed(order.id)}
                                                    disabled={busyId === `serve-${order.id}`}
                                                    className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                                                >
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    Mark Served
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>
            </div>

            {/* Order Adjustment & Cash Refund Modal */}
            {adjustOrder && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                    <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900">
                                    Adjust Order {formatOrderToken(adjustOrder.order_token)}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Adjust dish or add-on quantities, or set all to 0 for a full refund
                                </p>
                            </div>
                            <button
                                onClick={() => setAdjustOrder(null)}
                                aria-label="Close adjustment modal"
                                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={submitOrderAdjustment}
                            className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1"
                        >
                            {/* Current Order Items + Add-on Steppers */}
                            <div className="space-y-3">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Current Order Items
                                </p>
                                {adjustItems.length === 0 ? (
                                    <div className="py-5 text-center text-xs text-rose-600 bg-rose-50 rounded-2xl border border-rose-200 font-semibold">
                                        All items removed — this will issue a full refund.
                                    </div>
                                ) : (
                                    adjustItems.map((item) => {
                                        const addonsUnitTotal = item.addons.reduce(
                                            (s, a) => s + a.price * a.quantity,
                                            0
                                        );
                                        const lineTotal =
                                            (item.base_price + addonsUnitTotal) * item.quantity;

                                        return (
                                            <div
                                                key={item.key}
                                                className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 space-y-2.5"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs font-bold text-slate-900 break-words">
                                                            {item.name}
                                                            {item.variant_name && (
                                                                <span className="text-orange-600 font-semibold ml-1">
                                                                    ({item.variant_name})
                                                                </span>
                                                            )}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500">
                                                            Base: ৳ {item.base_price.toFixed(0)} • Line Total: ৳{" "}
                                                            {lineTotal.toFixed(0)}
                                                        </p>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-1.5 py-1 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => updateAdjustItemQty(item.key, -1)}
                                                            aria-label="Decrease dish quantity"
                                                            className="p-1 min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-600 hover:text-orange-600 cursor-pointer"
                                                        >
                                                            <Minus className="w-3.5 h-3.5" />
                                                        </button>
                                                        <span className="text-xs font-bold w-5 text-center">
                                                            {item.quantity}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => updateAdjustItemQty(item.key, 1)}
                                                            aria-label="Increase dish quantity"
                                                            className="p-1 min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-600 hover:text-orange-600 cursor-pointer"
                                                        >
                                                            <Plus className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Add-on Steppers (e.g., 5 eggs -> 3 eggs) */}
                                                {item.addons.length > 0 && (
                                                    <div className="pl-3 border-l-2 border-orange-200 space-y-2 pt-1">
                                                        {item.addons.map((addon) => (
                                                            <div
                                                                key={addon.id}
                                                                className="flex items-center justify-between gap-2 text-xs"
                                                            >
                                                                <span className="text-slate-700 font-medium">
                                                                    + {addon.name} (৳ {addon.price.toFixed(0)})
                                                                </span>
                                                                <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-1 py-0.5 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            updateAdjustAddonQty(item.key, addon.id, -1)
                                                                        }
                                                                        aria-label={`Decrease ${addon.name}`}
                                                                        className="p-1 text-slate-600 hover:text-rose-600 cursor-pointer"
                                                                    >
                                                                        <Minus className="w-3 h-3" />
                                                                    </button>
                                                                    <span className="text-xs font-bold w-5 text-center">
                                                                        {addon.quantity}
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            updateAdjustAddonQty(item.key, addon.id, 1)
                                                                        }
                                                                        aria-label={`Increase ${addon.name}`}
                                                                        className="p-1 text-slate-600 hover:text-orange-600 cursor-pointer"
                                                                    >
                                                                        <Plus className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {/* Quick Add Replacement Menu Items */}
                            {menuItems.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Add Replacement Item
                                    </p>
                                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                                        {menuItems.map((m) => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => addReplacementItem(m)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-orange-100 text-slate-700 hover:text-orange-700 text-[11px] font-bold transition cursor-pointer"
                                            >
                                                <Plus className="w-3 h-3" />
                                                {m.name} (৳ {parseFloat(m.price).toFixed(0)})
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Financial Difference Highlight Box */}
                            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs">
                                <div className="flex justify-between text-slate-600">
                                    <span>Previously Net Paid:</span>
                                    <span className="font-bold">
                                        ৳ {adjustSummary.netPaid.toFixed(0)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-slate-900 text-sm font-bold">
                                    <span>New Order Total:</span>
                                    <span>৳ {adjustSummary.newTotal.toFixed(0)}</span>
                                </div>

                                {adjustItems.length === 0 && adjustSummary.netPaid > 0 && (
                                    <div className="mt-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold flex items-center justify-between">
                                        <span>Full Refund to Customer:</span>
                                        <span className="text-base">
                                            ৳ {adjustSummary.netPaid.toFixed(0)}
                                        </span>
                                    </div>
                                )}

                                {adjustItems.length > 0 && adjustSummary.diff < 0 && (
                                    <div className="mt-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold flex items-center justify-between">
                                        <span>Return Cash to Customer:</span>
                                        <span className="text-base">
                                            ৳ {Math.abs(adjustSummary.diff).toFixed(0)}
                                        </span>
                                    </div>
                                )}

                                {adjustSummary.diff > 0 && (
                                    <div className="mt-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center justify-between">
                                        <span>Collect Extra Cash at Counter:</span>
                                        <span className="text-base">
                                            ৳ {adjustSummary.diff.toFixed(0)}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={adjustSubmitting}
                                className={`w-full min-h-[44px] disabled:opacity-50 text-white font-bold text-xs py-3.5 rounded-2xl flex items-center justify-center gap-2 transition cursor-pointer ${
                                    adjustItems.length === 0
                                        ? "bg-rose-600 hover:bg-rose-700"
                                        : "bg-slate-900 hover:bg-slate-800"
                                }`}
                            >
                                <Sparkles className="w-4 h-4 text-orange-400" />
                                {adjustSubmitting
                                    ? adjustItems.length === 0
                                        ? "Processing Refund..."
                                        : "Saving Adjustment..."
                                    : adjustItems.length === 0
                                    ? `Confirm Full Refund (৳ ${Math.max(0, adjustSummary.netPaid).toFixed(0)})`
                                    : "Confirm Order Adjustment"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Centered Cancel Cash Request Confirmation Modal */}
            {cancelConfirmOrder && (
                <div
                    className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setCancelConfirmOrder(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-slate-900">
                                Cancel Order {formatOrderToken(cancelConfirmOrder.order_token)}?
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                This will cancel the unpaid cash request and free{" "}
                                <span className="font-semibold text-slate-700">
                                    Table {cancelConfirmOrder.table_number}
                                </span>
                                .
                            </p>
                        </div>
                        <div className="flex items-center gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setCancelConfirmOrder(null)}
                                className="flex-1 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                            >
                                Keep Order
                            </button>
                            <button
                                type="button"
                                onClick={confirmCancelCashOrder}
                                className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition cursor-pointer"
                            >
                                Yes, Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Centered Notification / Error Popup Modal */}
            {popupNotice && (
                <div
                    className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setPopupNotice(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                            <XCircle className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-slate-900">
                                {popupNotice.title}
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                {popupNotice.message}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPopupNotice(null)}
                            className="w-full min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}