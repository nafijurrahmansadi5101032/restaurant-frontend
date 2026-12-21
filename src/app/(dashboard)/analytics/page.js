"use client";

import { useEffect, useState } from "react";
import {
    Award,
    Calendar,
    CreditCard,
    DollarSign,
    RotateCcw,
    ShoppingBag,
    TrendingUp,
    Utensils,
    Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

function getLocalToday() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().split("T")[0];
}

export default function SalesAnalyticsPage() {
    const todayStr = getLocalToday();
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadReport() {
            setLoading(true);
            try {
                const res = await apiFetch(
                    `/dashboard/sales-analytics/?date=${selectedDate}`,
                    { auth: true }
                );
                setReport(res);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        loadReport();
    }, [selectedDate]);

    const summary = report?.summary || {
        net_sales_revenue: "0.00",
        total_collected: "0.00",
        total_cash_refunded: "0.00",
        total_orders: 0,
        total_items_sold: 0,
    };

    const paymentBreakdown = report?.payment_breakdown || {
        cash: {
            orders_count: 0,
            total_collected: "0.00",
            total_cash_refunded: "0.00",
            net_revenue: "0.00",
        },
        online: {
            orders_count: 0,
            total_collected: "0.00",
            total_cash_refunded: "0.00",
            net_revenue: "0.00",
        },
    };

    const cashOrders = paymentBreakdown.cash?.orders_count || 0;
    const onlineOrders = paymentBreakdown.online?.orders_count || 0;
    const totalPaymentOrders = cashOrders + onlineOrders;
    const cashPct = totalPaymentOrders > 0 ? Math.round((cashOrders / totalPaymentOrders) * 100) : 0;
    const onlinePct = totalPaymentOrders > 0 ? Math.round((onlineOrders / totalPaymentOrders) * 100) : 0;

    const breakdown = report?.item_breakdown || [];
    const maxQty = breakdown.length > 0 ? breakdown[0].quantity_sold : 1;

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6">
            {/* Header & Single-Date Picker */}
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                        Sales & Item Performance
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Track daily net revenue, cash refunds, and top-selling dishes
                    </p>
                </div>

                <div className="w-full sm:w-auto flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 min-h-[42px] shadow-2xs">
                    <Calendar className="w-4 h-4 text-orange-600 shrink-0" />
                    <input
                        type="date"
                        value={selectedDate}
                        max={todayStr}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full sm:w-auto text-base sm:text-xs font-bold text-slate-800 focus:outline-none"
                    />
                </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <DollarSign className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500">Net Sales Revenue</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                        ৳ {parseFloat(summary.net_sales_revenue).toFixed(0)}
                    </p>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500">Paid Orders</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                        {summary.total_orders}
                    </p>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                        <Utensils className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500">Dishes Sold</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                        {summary.total_items_sold}
                    </p>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                        <RotateCcw className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-500">Cash Refunded</p>
                    <p className="text-2xl font-extrabold text-rose-600">
                        ৳ {parseFloat(summary.total_cash_refunded).toFixed(0)}
                    </p>
                </div>
            </div>

            {/* Cash vs Online Payment Breakdown */}
            <div className="grid sm:grid-cols-2 gap-4">
                {/* Cash Payments Card */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-slate-900">Cash Payments</p>
                                <p className="text-xs text-slate-500">
                                    {cashOrders} {cashOrders === 1 ? "order" : "orders"} ({cashPct}%)
                                </p>
                            </div>
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                            ৳ {parseFloat(paymentBreakdown.cash?.net_revenue || 0).toFixed(0)}
                        </p>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-amber-500 rounded-full transition-all"
                            style={{ width: `${cashPct}%` }}
                        />
                    </div>
                </div>

                {/* Online Payments (bKash) Card */}
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                                <CreditCard className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-slate-900">Online Payments (bKash)</p>
                                <p className="text-xs text-slate-500">
                                    {onlineOrders} {onlineOrders === 1 ? "order" : "orders"} ({onlinePct}%)
                                </p>
                            </div>
                        </div>
                        <p className="text-xl font-extrabold text-slate-900">
                            ৳ {parseFloat(paymentBreakdown.online?.net_revenue || 0).toFixed(0)}
                        </p>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-pink-500 rounded-full transition-all"
                            style={{ width: `${onlinePct}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Top Selling Dish Spotlight */}
            {report?.top_selling_item && (
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 text-white rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-md">
                    <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-400/30 text-orange-400 flex items-center justify-center shrink-0">
                            <Award className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
                                Top-Selling Dish on {report.date}
                            </span>
                            <h2 className="text-lg sm:text-xl font-extrabold mt-0.5 break-words">
                                {report.top_selling_item.name}
                            </h2>
                        </div>
                    </div>

                    <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                        <div>
                            <p className="text-[11px] text-slate-400">Portions Sold</p>
                            <p className="text-lg font-extrabold">
                                {report.top_selling_item.quantity_sold} pcs
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] text-slate-400">Item Revenue</p>
                            <p className="text-lg font-extrabold text-emerald-400">
                                ৳ {parseFloat(report.top_selling_item.revenue).toFixed(0)}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Item-Wise Sales Breakdown Table */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-orange-600" />
                        Item-Wise Sales Breakdown
                    </h2>
                    <span className="text-xs text-slate-400">
                        Sorted by highest volume
                    </span>
                </div>

                {loading ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                        Loading sales data...
                    </div>
                ) : breakdown.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                        No completed orders recorded on {selectedDate}.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {breakdown.map((item, idx) => {
                            const pct = Math.max(8, Math.round((item.quantity_sold / maxQty) * 100));
                            return (
                                <div
                                    key={item.menu_item_id}
                                    className="py-3.5 grid sm:grid-cols-12 items-center gap-3"
                                >
                                    <div className="sm:col-span-5 flex items-center gap-3">
                                        <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                                            {idx + 1}
                                        </span>
                                        <span className="text-sm font-bold text-slate-900">
                                            {item.name}
                                        </span>
                                    </div>

                                    <div className="sm:col-span-4">
                                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-orange-500 rounded-full transition-all"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-4 text-xs">
                                        <span className="font-semibold text-slate-600">
                                            {item.quantity_sold} sold
                                        </span>
                                        <span className="font-extrabold text-slate-900">
                                            ৳ {parseFloat(item.revenue).toFixed(0)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}