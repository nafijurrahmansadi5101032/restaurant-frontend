"use client";

import { useEffect, useMemo, useState } from "react";
import {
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

    useEffect(() => {
        setCurrentUser(getStaffUser());
    }, []);

    const canRefundCash =
        currentUser?.role === "RESTAURANT_ADMIN" ||
        Boolean(currentUser?.permissions?.can_refund_cash);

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
            alert(err.message);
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
            alert(err.message);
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
            alert(err.message);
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
            alert(err.message);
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
            alert(err.message);
        } finally {
            setBusyId(null);
        }
    }

    function openAdjustModal(order) {
        setAdjustOrder(order);
        setAdjustItems(
            order.items.map((item) => ({
                menu_item_id: item.menu_item,
                name: item.menu_item_name,
                price: parseFloat(item.unit_price),
                quantity: item.quantity,
                special_note: item.special_note || "",
            }))
        );
    }

    function updateAdjustQty(menuItem, delta) {
        setAdjustItems((prev) => {
            const idx = prev.findIndex((i) => i.menu_item_id === menuItem.id);
            if (idx === -1 && delta > 0) {
                return [
                    ...prev,
                    {
                        menu_item_id: menuItem.id,
                        name: menuItem.name,
                        price: parseFloat(menuItem.price),
                        quantity: 1,
                        special_note: "",
                    },
                ];
            }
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

    const adjustSummary = useMemo(() => {
        if (!adjustOrder || !adjustOrder.payment) {
            return { netPaid: 0, newTotal: 0, diff: 0 };
        }
        const netPaid =
            parseFloat(adjustOrder.payment.paid_amount) -
            parseFloat(adjustOrder.payment.cash_refunded_amount);
        const newTotal = adjustItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );
        return {
            netPaid,
            newTotal,
            diff: newTotal - netPaid,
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
            alert(err.message);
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
                    className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl shadow-2xs transition shrink-0"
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
                                                className="w-full min-h-[38px] py-1.5 px-2.5 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-[11px] shadow-2xs transition"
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
                                                className="min-h-[38px] py-1.5 px-3 rounded-xl bg-rose-600 text-white font-bold text-[11px] hover:bg-rose-700 transition shrink-0"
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
                                className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 ${orderFilter === tab.key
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
                                        className={`rounded-2xl p-4 border space-y-3 ${isCashPending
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
                                                    className={`inline-block text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${isCashPending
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
                                            {order.items?.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="flex items-start justify-between text-xs"
                                                >
                                                    <div>
                                                        <span className="font-bold text-slate-800">
                                                            {item.quantity}× {item.menu_item_name}
                                                        </span>
                                                        {item.special_note && (
                                                            <span className="block text-[11px] text-orange-600 font-medium">
                                                                Note: {item.special_note}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-slate-500 font-semibold">
                                                        ৳ {parseFloat(item.subtotal).toFixed(0)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                            {isCashPending && (
                                                <button
                                                    onClick={() => handleConfirmCash(order.id)}
                                                    disabled={busyId === `order-${order.id}`}
                                                    className="flex-1 min-h-[42px] bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition"
                                                >
                                                    <Wallet className="w-3.5 h-3.5" />
                                                    Confirm Cash & Start
                                                </button>
                                            )}

                                            {!isCashPending && !order.kot_printed && (
                                                <button
                                                    onClick={() => handleMarkKotPrinted(order.id)}
                                                    disabled={busyId === `kot-${order.id}`}
                                                    className="min-h-[40px] bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition"
                                                >
                                                    <Printer className="w-3.5 h-3.5" />
                                                    Print KOT
                                                </button>
                                            )}

                                            {!isCashPending && canRefundCash && (
                                                <button
                                                    onClick={() => openAdjustModal(order)}
                                                    className="min-h-[40px] bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition"
                                                >
                                                    <ArrowLeftRight className="w-3.5 h-3.5" />
                                                    Adjust / Refund
                                                </button>
                                            )}

                                            {!isCashPending && (
                                                <button
                                                    onClick={() => handleCallPickup(order.id)}
                                                    disabled={busyId === `call-${order.id}`}
                                                    className="min-h-[40px] bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition"
                                                >
                                                    <BellRing className="w-3.5 h-3.5" />
                                                    {isReady ? "Call Again" : "Call Pickup"}
                                                </button>
                                            )}

                                            {!isCashPending && (
                                                <button
                                                    onClick={() => handleMarkServed(order.id)}
                                                    disabled={busyId === `serve-${order.id}`}
                                                    className="flex-1 min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition whitespace-nowrap"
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
                                    Swap items, or reduce all quantities to 0 for a full refund
                                </p>
                            </div>
                            <button
                                onClick={() => setAdjustOrder(null)}
                                aria-label="Close adjustment modal"
                                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={submitOrderAdjustment}
                            className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1"
                        >
                            {/* Available Menu Picker */}
                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 divide-y divide-slate-100">
                                {menuItems.map((m) => {
                                    const selected = adjustItems.find(
                                        (i) => i.menu_item_id === m.id
                                    );
                                    const qty = selected ? selected.quantity : 0;

                                    return (
                                        <div
                                            key={m.id}
                                            className="py-2.5 flex items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-bold text-slate-900 break-words">{m.name}</p>
                                                <p className="text-[11px] text-slate-500">
                                                    ৳ {parseFloat(m.price).toFixed(0)}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1.5 bg-slate-100 rounded-xl px-1.5 py-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => updateAdjustQty(m, -1)}
                                                    aria-label="Decrease quantity"
                                                    className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-600 hover:text-orange-600"
                                                >
                                                    <Minus className="w-3.5 h-3.5" />
                                                </button>
                                                <span className="text-xs font-bold w-5 text-center">
                                                    {qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateAdjustQty(m, 1)}
                                                    aria-label="Increase quantity"
                                                    className="p-1.5 min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-600 hover:text-orange-600"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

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
                                className={`w-full min-h-[44px] disabled:opacity-50 text-white font-bold text-xs py-3.5 rounded-2xl flex items-center justify-center gap-2 transition ${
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
        </div>
    );
}