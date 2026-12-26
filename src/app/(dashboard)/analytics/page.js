"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
    Award,
    BarChart3,
    Calendar,
    CreditCard,
    DollarSign,
    RotateCcw,
    ShoppingBag,
    TrendingDown,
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

function useCountUp(target, duration = 900, animKey = "") {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        const numericTarget = Number(target) || 0;
        if (numericTarget === 0) {
            setDisplayValue(0);
            return;
        }

        let rafId;
        const startTime = performance.now();

        function tick(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Smooth ease-out cubic
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplayValue(numericTarget * eased);
            if (progress < 1) {
                rafId = requestAnimationFrame(tick);
            } else {
                setDisplayValue(numericTarget);
            }
        }

        setDisplayValue(0);
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [target, duration, animKey]);

    return displayValue;
}

const PERIOD_TABS = [
    { key: "today", label: "Today" },
    { key: "weekly", label: "Weekly" },
    { key: "monthly", label: "Monthly" },
    { key: "yearly", label: "Yearly" },
];

export default function SalesAnalyticsPage() {
    const todayStr = getLocalToday();
    const [period, setPeriod] = useState("today");
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const [animKey, setAnimKey] = useState(0);

    useEffect(() => {
        let active = true;
        async function loadReport() {
            setLoading(true);
            setLoadError("");
            try {
                const query =
                    period === "today"
                        ? `/dashboard/sales-analytics/?period=today&date=${selectedDate}`
                        : `/dashboard/sales-analytics/?period=${period}`;
                const res = await apiFetch(query, { auth: true });
                if (!active) return;
                setReport(res);
                setAnimKey((k) => k + 1);
            } catch (err) {
                console.error(err);
                if (active) {
                    setLoadError(err?.message || "Failed to load sales analytics.");
                }
            } finally {
                if (active) setLoading(false);
            }
        }
        loadReport();
        return () => {
            active = false;
        };
    }, [period, selectedDate, reloadKey]);

    const summary = report?.summary || {
        net_sales_revenue: "0.00",
        previous_net_revenue: "0.00",
        growth_percentage: 0,
        comparison_label: "vs yesterday",
        total_collected: "0.00",
        total_cash_refunded: "0.00",
        total_orders: 0,
        avg_order_value: "0.00",
        total_items_sold: 0,
    };

    const netRevenueNum = parseFloat(summary.net_sales_revenue || "0");
    const growthPctNum = Number(summary.growth_percentage || 0);
    const isPositiveGrowth = growthPctNum >= 0;

    const animatedRevenue = useCountUp(netRevenueNum, 850, `${animKey}-rev`);
    const animatedGrowth = useCountUp(Math.abs(growthPctNum), 950, `${animKey}-growth`);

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
    const cashPct =
        totalPaymentOrders > 0 ? Math.round((cashOrders / totalPaymentOrders) * 100) : 0;
    const onlinePct =
        totalPaymentOrders > 0 ? Math.round((onlineOrders / totalPaymentOrders) * 100) : 0;

    const chartData = report?.chart_data || [];
    const maxChartRevenue = useMemo(() => {
        if (chartData.length === 0) return 1;
        return Math.max(...chartData.map((d) => Number(d.revenue) || 0), 1);
    }, [chartData]);

    const topItems = report?.top_items || (report?.item_breakdown || []).slice(0, 7);
    const maxQty = topItems.length > 0 ? topItems[0].quantity_sold : 1;

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6">
            {/* Header, Period Tabs & Date Picker */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                            Sales & Item Performance
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Track net revenue, growth trends, cash refunds, and top-selling dishes
                        </p>
                    </div>

                    {period === "today" && (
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
                    )}
                </div>

                {/* Period Selector Tabs */}
                <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs w-fit overflow-x-auto no-scrollbar max-w-full">
                    {PERIOD_TABS.map((tab) => {
                        const isActive = period === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setPeriod(tab.key)}
                                className={`relative px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                                    isActive
                                        ? "text-white"
                                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                                }`}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="analytics-active-period"
                                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                                        className="absolute inset-0 bg-slate-900 rounded-xl"
                                    />
                                )}
                                <span className="relative z-10">{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {loadError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-rose-700 font-medium">{loadError}</p>
                    <button
                        type="button"
                        onClick={() => setReloadKey((k) => k + 1)}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <DollarSign className="w-5 h-5" />
                        </div>
                        <span
                            className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                                isPositiveGrowth
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                            }`}
                        >
                            {isPositiveGrowth ? (
                                <TrendingUp className="w-3.5 h-3.5" />
                            ) : (
                                <TrendingDown className="w-3.5 h-3.5" />
                            )}
                            {isPositiveGrowth ? "+" : "-"}
                            {animatedGrowth.toFixed(1)}%
                        </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500">Net Sales Revenue</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                        ৳ {Math.round(animatedRevenue).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 font-medium">
                        {summary.comparison_label} (৳{" "}
                        {parseFloat(summary.previous_net_revenue || 0).toFixed(0)})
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
                    <p className="text-[11px] text-slate-400 font-medium">
                        Avg Order: ৳ {parseFloat(summary.avg_order_value || 0).toFixed(0)}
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
                    <p className="text-[11px] text-slate-400 font-medium">
                        Total portions served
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
                    <p className="text-[11px] text-slate-400 font-medium">
                        Deducted from net revenue
                    </p>
                </div>
            </div>

            {/* Animated Revenue Bar Chart */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-orange-600" />
                        Revenue Trend ({PERIOD_TABS.find((t) => t.key === period)?.label})
                    </h2>
                    {report?.range && (
                        <span className="text-[11px] font-semibold text-slate-400">
                            {report.range.start_date}
                            {report.range.start_date !== report.range.end_date
                                ? ` → ${report.range.end_date}`
                                : ""}
                        </span>
                    )}
                </div>

                {loading ? (
                    <div className="h-44 flex items-center justify-center text-xs text-slate-400">
                        Loading chart...
                    </div>
                ) : chartData.length === 0 ? (
                    <div className="h-44 flex items-center justify-center text-xs text-slate-400">
                        No revenue data available for this period.
                    </div>
                ) : (
                    <div className="flex items-end gap-2 sm:gap-3 h-48 pt-6 pb-2 overflow-x-auto">
                        {chartData.map((point, idx) => {
                            const val = Number(point.revenue) || 0;
                            const heightPct = Math.max(6, Math.round((val / maxChartRevenue) * 100));
                            return (
                                <div
                                    key={`${animKey}-${point.label}-${idx}`}
                                    className="flex-1 min-w-[38px] h-full flex flex-col items-center justify-end group relative"
                                >
                                    <span className="text-[10px] font-bold text-slate-600 mb-1 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                        ৳ {Math.round(val)}
                                    </span>
                                    <div className="w-full max-w-[44px] h-[75%] flex items-end bg-slate-100/70 rounded-xl overflow-hidden">
                                        <motion.div
                                            initial={{ height: 0 }}
                                            animate={{ height: `${heightPct}%` }}
                                            transition={{
                                                duration: 0.7,
                                                delay: Math.min(idx * 0.04, 0.45),
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="w-full bg-gradient-to-t from-orange-600 to-amber-400 rounded-xl group-hover:from-orange-500 group-hover:to-amber-300 transition-colors"
                                        />
                                    </div>
                                    <span className="text-[10px] font-semibold text-slate-500 mt-1.5 whitespace-nowrap">
                                        {point.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Cash vs Online Payment Breakdown */}
            <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">Cash Payments</p>
                                <p className="text-xs text-slate-500">
                                    {cashOrders} {cashOrders === 1 ? "order" : "orders"} ({cashPct}%)
                                </p>
                            </div>
                        </div>
                        <p className="text-xl font-extrabold text-slate-900 shrink-0">
                            ৳ {parseFloat(paymentBreakdown.cash?.net_revenue || 0).toFixed(0)}
                        </p>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                            key={`${animKey}-cash`}
                            initial={{ width: 0 }}
                            animate={{ width: `${cashPct}%` }}
                            transition={{ duration: 0.7, ease: "easeOut" }}
                            className="h-full bg-amber-500 rounded-full"
                        />
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
                                <CreditCard className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                    Online Payments (bKash)
                                </p>
                                <p className="text-xs text-slate-500">
                                    {onlineOrders} {onlineOrders === 1 ? "order" : "orders"} ({onlinePct}%)
                                </p>
                            </div>
                        </div>
                        <p className="text-xl font-extrabold text-slate-900 shrink-0">
                            ৳ {parseFloat(paymentBreakdown.online?.net_revenue || 0).toFixed(0)}
                        </p>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                            key={`${animKey}-online`}
                            initial={{ width: 0 }}
                            animate={{ width: `${onlinePct}%` }}
                            transition={{ duration: 0.7, ease: "easeOut" }}
                            className="h-full bg-pink-500 rounded-full"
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
                                #1 Top-Selling Dish ({PERIOD_TABS.find((t) => t.key === period)?.label})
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

            {/* Top 7 Best-Selling Items Leaderboard */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-orange-600" />
                        Top 7 Best-Selling Items
                    </h2>
                    <span className="text-xs text-slate-400">Sorted by highest volume</span>
                </div>

                {loading ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                        Loading sales data...
                    </div>
                ) : topItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                        No completed orders recorded in this period.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {topItems.map((item, idx) => {
                            const pct = Math.max(8, Math.round((item.quantity_sold / maxQty) * 100));
                            return (
                                <div
                                    key={item.menu_item_id}
                                    className="py-3.5 grid sm:grid-cols-12 items-center gap-3"
                                >
                                    <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
                                        <span
                                            className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                                idx === 0
                                                    ? "bg-amber-100 text-amber-800"
                                                    : idx === 1
                                                    ? "bg-slate-200 text-slate-700"
                                                    : idx === 2
                                                    ? "bg-orange-100 text-orange-800"
                                                    : "bg-slate-100 text-slate-600"
                                            }`}
                                        >
                                            {idx + 1}
                                        </span>
                                        <span className="text-sm font-bold text-slate-900 break-words min-w-0">
                                            {item.name}
                                        </span>
                                    </div>

                                    <div className="sm:col-span-4">
                                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                            <motion.div
                                                key={`${animKey}-item-${item.menu_item_id}`}
                                                initial={{ width: 0 }}
                                                animate={{ width: `${pct}%` }}
                                                transition={{
                                                    duration: 0.7,
                                                    delay: idx * 0.05,
                                                    ease: "easeOut",
                                                }}
                                                className="h-full bg-orange-500 rounded-full"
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