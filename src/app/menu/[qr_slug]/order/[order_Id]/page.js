"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    ArrowLeft,
    Bell,
    BellRing,
    CheckCircle2,
    ChefHat,
    Clock,
    Receipt,
    Sparkles,
    Tag,
    Wallet,
    XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function GuestOrderTrackerPage() {
    const { qr_slug, order_Id } = useParams();
    const router = useRouter();

    const [order, setOrder] = useState(null);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [alertEnabled, setAlertEnabled] = useState(
        () =>
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
    );
    const [popupNotice, setPopupNotice] = useState(null);

    // Track last notified call to prevent duplicate alerts and detect "Call Again"
    const lastNotifiedRef = useRef(null);

    // Trigger native notification and vibration (follows device Normal / Vibrate / Silent mode)
    function triggerPickupAlert(token, callKey) {
        if (typeof window === "undefined") return;

        // 1. Native browser notification (uses device's default sound and vibration settings)
        if ("Notification" in window && Notification.permission === "granted") {
            try {
                new Notification(`Order ${token} is Ready!`, {
                    body: "Your food is freshly prepared. Please collect it from the counter.",
                    tag: `pickup-${order_Id}`,
                    renotify: true,
                    vibrate: [300, 150, 300],
                });
            } catch (err) {
                console.warn("Notification error:", err);
            }
        }

        // 2. Fallback vibration for supported Android browsers
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
                navigator.vibrate([300, 150, 300]);
            } catch (err) {
                console.warn("Vibration error:", err);
            }
        }

        lastNotifiedRef.current = callKey;
    }

    // Request notification permission when clicking Enable Pickup Alert
    async function handleEnableAlert() {
        if (typeof window === "undefined") return;

        if (!("Notification" in window)) {
            if ("vibrate" in navigator) {
                navigator.vibrate(150);
            }
            setAlertEnabled(true);
            return;
        }

        try {
            const permission = await Notification.requestPermission();
            if (permission === "granted") {
                setAlertEnabled(true);
                if ("vibrate" in navigator) {
                    navigator.vibrate(150);
                }
            } else {
                setPopupNotice({
                    title: "Notifications Blocked",
                    message:
                        "Please allow notifications in your browser settings to get pickup alerts.",
                });
            }
        } catch (err) {
            console.error("Failed to request notification permission:", err);
        }
    }

    useEffect(() => {
        let active = true;
        let pollInterval = null;

        async function fetchStatus() {
            try {
                const res = await apiFetch(`/public/orders/${order_Id}/`);
                if (!active) return;
                setError("");
                setOrder(res);
                setSecondsLeft(res.remaining_seconds || 0);

                // Trigger alert when order is READY_FOR_PICKUP or recalled via pickup_called_at
                const isReady = res.status === "READY_FOR_PICKUP" && res.is_self_service;
                if (isReady) {
                    const callKey = res.pickup_called_at || "ready";
                    if (lastNotifiedRef.current !== callKey) {
                        const tokenText = res.order_token?.startsWith("#")
                            ? res.order_token
                            : `#${res.order_token || ""}`;
                        triggerPickupAlert(tokenText, callKey);
                    }
                }
            } catch (err) {
                console.error(err);
                if (!active) return;
                setError(err?.message || "Could not load your order status.");
                if (err?.status === 404 && pollInterval) {
                    clearInterval(pollInterval);
                    pollInterval = null;
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        fetchStatus();
        pollInterval = setInterval(fetchStatus, 5000);
        return () => {
            active = false;
            if (pollInterval) clearInterval(pollInterval);
        };
    }, [order_Id]);

    // Smooth 1-second local countdown
    const hasSeconds = secondsLeft > 0;
    useEffect(() => {
        if (!hasSeconds) return;
        const timer = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [hasSeconds]);

    function formatTimer(totalSec) {
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    const menuHref = qr_slug ? `/menu/${encodeURIComponent(qr_slug)}` : "/";

    if (loading) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] p-6 flex items-center justify-center">
                <div className="text-center space-y-2">
                    <div className="w-10 h-10 border-4 border-orange-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs font-medium text-stone-500">Loading your order status...</p>
                </div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] p-6 flex items-center justify-center">
                <div className="bg-white w-full rounded-3xl p-6 border border-stone-200/80 shadow-sm text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                        <XCircle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                        <h1 className="text-base font-bold text-stone-900">Order Unavailable</h1>
                        <p className="text-xs text-stone-500 leading-relaxed">
                            {error || "We could not find this order. Please return to the menu."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.push(menuHref)}
                        className="w-full min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition"
                    >
                        Back to Menu
                    </button>
                </div>
            </div>
        );
    }

    const isAwaitingCash = order.status === "AWAITING_CASH";
    const isSelfServiceReady =
        order.status === "READY_FOR_PICKUP" && order.is_self_service;
    const isServed = order.status === "SERVED" || order.status === "ADJUSTED";

    // Prevent double '#' since backend order_token already starts with '#'
    const displayToken = order.order_token?.startsWith("#")
        ? order.order_token
        : `#${order.order_token || ""}`;

    const subtotal = (order.items || []).reduce(
        (sum, item) => sum + parseFloat(item.subtotal || 0),
        0
    );
    const discountAmount = parseFloat(order.discount_amount || 0);
    const totalAmount = parseFloat(order.payment?.total_amount || 0);
    const paidAmount = parseFloat(order.payment?.paid_amount || totalAmount || 0);
    const cashRefundedAmount = parseFloat(order.payment?.cash_refunded_amount || 0);
    const netPaidAmount = Math.max(0, paidAmount - cashRefundedAmount);

    return (
        <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] p-4 sm:p-5 space-y-5">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                    onClick={() => router.push(menuHref)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 bg-white border border-stone-200 px-3.5 py-2 min-h-[44px] rounded-full hover:bg-stone-50"
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Menu
                </button>
                <span className="text-xs font-bold bg-stone-900 text-white px-3.5 py-1.5 rounded-full shrink-0">
                    Table {order.table_number}
                </span>
            </div>

            {/* Token & Live Status Hero Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-sm text-center space-y-4">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 bg-stone-100 px-3 py-1 rounded-full">
                    <Receipt className="w-3.5 h-3.5 text-orange-600" />
                    Order Token
                </div>

                <h1 className="text-4xl font-extrabold tracking-tight text-stone-900">
                    {displayToken}
                </h1>

                {/* Dynamic Status Box */}
                {isAwaitingCash ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
                        <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                            <Wallet className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-amber-900">
                            Awaiting Cash Payment at Counter
                        </p>
                        <p className="text-xs text-amber-700 leading-relaxed">
                            Please show token <span className="font-bold">{displayToken}</span> and pay{" "}
                            <span className="font-bold">৳ {totalAmount.toFixed(0)}</span>{" "}
                            at the counter so the kitchen can begin preparing your meal.
                        </p>
                    </div>
                ) : isSelfServiceReady ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-2 animate-pulse">
                        <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                            <Sparkles className="w-6 h-6" />
                        </div>
                        <p className="text-base font-bold text-emerald-900">
                            Order Ready for Pickup!
                        </p>
                        <p className="text-xs text-emerald-700">
                            Your food is freshly prepared. Please collect it from the counter.
                        </p>
                    </div>
                ) : isServed ? (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 space-y-2">
                        <CheckCircle2 className="w-10 h-10 text-indigo-600 mx-auto" />
                        <p className="text-base font-bold text-indigo-950">Enjoy Your Meal!</p>
                        <p className="text-xs text-indigo-700">
                            Your order has been served. Need anything else? Feel free to order anytime.
                        </p>
                    </div>
                ) : (
                    <div className="bg-orange-50/70 border border-orange-200/80 rounded-2xl p-5 space-y-3">
                        <div className="w-11 h-11 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center mx-auto">
                            <ChefHat className="w-6 h-6" />
                        </div>

                        {secondsLeft > 0 ? (
                            <>
                                <div className="text-3xl font-extrabold text-orange-600 tabular-nums">
                                    {formatTimer(secondsLeft)}
                                </div>
                                <p className="text-xs font-semibold text-stone-700 flex items-center justify-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-orange-600" />
                                    Estimated time until your meal is ready
                                </p>
                            </>
                        ) : (
                            <div className="space-y-1">
                                <p className="text-sm font-bold text-orange-700 animate-pulse">
                                    {order.customer_display_status}
                                </p>
                                <p className="text-xs text-stone-500">
                                    Our chefs are plating your order with care.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Pickup Alert Button */}
                {!isServed && (
                    <div className="pt-1">
                        {alertEnabled ? (
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-full">
                                <BellRing className="w-3.5 h-3.5" />
                                Pickup Alert Enabled
                            </div>
                        ) : (
                            <button
                                onClick={handleEnableAlert}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200/80 border border-stone-200 px-4 py-2.5 min-h-[42px] rounded-full transition"
                            >
                                <Bell className="w-3.5 h-3.5 text-orange-600" />
                                Enable Pickup Alert
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Order Summary Receipt */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-stone-200/80 shadow-sm space-y-3.5">
                <h2 className="text-sm font-bold text-stone-900">Items Ordered</h2>
                <div className="divide-y divide-stone-100">
                    {order.items?.map((item) => {
                        const addons = Array.isArray(item.selected_addons)
                            ? item.selected_addons
                            : [];
                        const itemQty = Number(item.quantity || 1);
                        const unitPrice = parseFloat(item.unit_price || 0);
                        const addonsUnitTotal = addons.reduce(
                            (sum, a) =>
                                sum + parseFloat(a.price || 0) * Number(a.quantity || 1),
                            0
                        );
                        const baseUnitPrice = Math.max(0, unitPrice - addonsUnitTotal);
                        const baseLineTotal = baseUnitPrice * itemQty;

                        return (
                            <div key={item.id} className="py-2.5 space-y-1">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-stone-800 break-words">
                                            {itemQty}× {item.menu_item_name}
                                            {item.variant_name && (
                                                <span className="text-stone-500 font-medium ml-1">
                                                    ({item.variant_name})
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <span className="text-xs font-bold text-stone-700 shrink-0">
                                        ৳ {baseLineTotal.toFixed(0)}
                                    </span>
                                </div>

                                {addons.map((addon, idx) => {
                                    const addonQty = Number(addon.quantity || 1);
                                    const totalAddonQty = addonQty * itemQty;
                                    const addonUnitPrice = parseFloat(addon.price || 0);
                                    const addonLineTotal = addonUnitPrice * totalAddonQty;

                                    return (
                                        <div
                                            key={addon.id ?? idx}
                                            className="flex items-start justify-between gap-3 pl-3 text-[11px] text-stone-500"
                                        >
                                            <span className="break-words">
                                                + {totalAddonQty}× {addon.name}
                                                {addonQty > 1 || itemQty > 1
                                                    ? ` (৳ ${addonUnitPrice.toFixed(0)})`
                                                    : ""}
                                            </span>
                                            <span className="font-semibold text-stone-600 shrink-0">
                                                ৳ {addonLineTotal.toFixed(0)}
                                            </span>
                                        </div>
                                    );
                                })}

                                {item.special_note && (
                                    <p className="text-[11px] text-orange-600 pt-0.5 pl-3 break-words">
                                        Note: {item.special_note}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="pt-3 border-t border-stone-200 space-y-2">
                    {discountAmount > 0 && (
                        <>
                            <div className="flex items-center justify-between text-xs text-stone-600">
                                <span>Subtotal</span>
                                <span className="font-semibold text-stone-800">
                                    ৳ {subtotal.toFixed(0)}
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-xs text-emerald-700">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                    <Tag className="w-3.5 h-3.5" />
                                    Voucher Discount
                                    {order.voucher_code ? ` (${order.voucher_code})` : ""}
                                </span>
                                <span className="font-bold">
                                    -৳ {discountAmount.toFixed(0)}
                                </span>
                            </div>
                        </>
                    )}

                    <div className="flex items-center justify-between text-sm font-bold text-stone-900 pt-1">
                        <span>Total ({order.payment?.payment_method})</span>
                        <span>৳ {totalAmount.toFixed(0)}</span>
                    </div>

                    {cashRefundedAmount > 0 && (
                        <>
                            <div className="flex items-center justify-between text-xs text-rose-700">
                                <span className="font-medium">Cash Refunded</span>
                                <span className="font-bold">-৳ {cashRefundedAmount.toFixed(0)}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm font-bold text-stone-900 pt-1 border-t border-stone-100">
                                <span>Net Paid</span>
                                <span>৳ {netPaidAmount.toFixed(0)}</span>
                            </div>
                        </>
                    )}

                    {discountAmount > 0 && (
                        <div className="mt-2 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2 text-[11px] font-medium text-emerald-800 text-center">
                            You saved ৳ {discountAmount.toFixed(0)}
                            {order.voucher_code ? ` using voucher ${order.voucher_code}` : ""}!
                        </div>
                    )}
                </div>
            </div>

            {/* In-App Notification Modal */}
            {popupNotice && (
                <div
                    className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setPopupNotice(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-2xl border border-stone-200 text-center space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                            <Bell className="w-6 h-6" />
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
                            className="w-full min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs transition"
                        >
                            OK
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}