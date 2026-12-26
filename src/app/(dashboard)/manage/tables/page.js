"use client";

import { useEffect, useState } from "react";
import {
    AlertTriangle,
    Check,
    Copy,
    ExternalLink,
    Plus,
    QrCode,
    Trash2,
    XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ManageTablesPage() {
    const [tables, setTables] = useState([]);
    const [subscription, setSubscription] = useState({
        plan_name: "Starter",
        max_tables: 0,
        current_count: 0,
        is_active: true,
    });
    const [tableNumber, setTableNumber] = useState("");
    const [copiedSlug, setCopiedSlug] = useState(null);
    const [origin, setOrigin] = useState("http://localhost:3000");
    const [loadError, setLoadError] = useState("");

    // Subscription Limit Modal state
    const [showLimitModal, setShowLimitModal] = useState(false);
    const [limitTitle, setLimitTitle] = useState("Table Limit Reached");
    const [limitMessage, setLimitMessage] = useState("");

    // Custom Centered Popup Modals (Replaces browser confirm/alert)
    const [confirmModal, setConfirmModal] = useState(null);
    const [popupNotice, setPopupNotice] = useState(null);

    function showPopupError(message, title = "Action Failed") {
        setPopupNotice({ title, message: message || "Something went wrong." });
    }

    useEffect(() => {
        if (typeof window !== "undefined") {
            setOrigin(window.location.origin);
        }
        loadTables();
    }, []);

    async function loadTables() {
        setLoadError("");
        try {
            const res = await apiFetch("/manage/tables/", { auth: true });
            if (Array.isArray(res)) {
                setTables(res);
            } else {
                setTables(res.tables || []);
                if (res.subscription) {
                    setSubscription(res.subscription);
                }
            }
        } catch (err) {
            console.error(err);
            setLoadError(err?.message || "Failed to load tables.");
        }
    }

    async function handleAddTable(e) {
        e.preventDefault();
        if (!tableNumber.trim()) return;

        if (!subscription.is_active) {
            setLimitTitle("Subscription Inactive");
            setLimitMessage(
                "Your restaurant does not have an active subscription. Please contact the Vendor."
            );
            setShowLimitModal(true);
            return;
        }

        if (
            subscription.max_tables > 0 &&
            tables.length >= subscription.max_tables
        ) {
            setLimitTitle("Table Limit Reached");
            setLimitMessage(
                `You have reached the limit of ${subscription.max_tables} tables on your "${subscription.plan_name}" plan. Please contact the Vendor to upgrade and add more tables.`
            );
            setShowLimitModal(true);
            return;
        }

        try {
            await apiFetch("/manage/tables/", {
                method: "POST",
                auth: true,
                body: { table_number: tableNumber.trim() },
            });
            setTableNumber("");
            await loadTables();
        } catch (err) {
            if (err?.status === 403 && err?.code === "SUBSCRIPTION_INACTIVE") {
                setLimitTitle("Subscription Inactive");
                setLimitMessage(err.message);
                setShowLimitModal(true);
            } else if (err?.status === 403 && err?.code === "TABLE_LIMIT_REACHED") {
                setLimitTitle("Table Limit Reached");
                setLimitMessage(err.message);
                setShowLimitModal(true);
            } else {
                showPopupError(err?.message || "Failed to add table.");
            }
        }
    }

    function handleDeleteTable(table) {
        setConfirmModal({
            title: `Delete Table ${table.table_number}?`,
            message:
                "This will delete the table and permanently deactivate its QR code.",
            confirmLabel: "Yes, Delete",
            onConfirm: async () => {
                setConfirmModal(null);
                try {
                    await apiFetch(`/manage/tables/${table.id}/`, {
                        method: "DELETE",
                        auth: true,
                    });
                    setTables((prev) => prev.filter((t) => t.id !== table.id));
                } catch (err) {
                    showPopupError(err?.message || "Failed to delete table.");
                }
            },
        });
    }

    function copyMenuUrl(slug) {
        const fullUrl = `${origin}/menu/${slug}`;
        navigator.clipboard.writeText(fullUrl);
        setCopiedSlug(slug);
        setTimeout(() => setCopiedSlug(null), 2000);
    }

    const isLimitReached =
        subscription.max_tables > 0 && tables.length >= subscription.max_tables;

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                        Tables & Static QR Codes
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Each table receives a permanent static QR slug for table stickers
                    </p>
                </div>

                <form
                    onSubmit={handleAddTable}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto"
                >
                    <input
                        type="text"
                        required
                        placeholder="Table No. (e.g. T-05)"
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        className="w-full sm:w-48 text-base sm:text-xs bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                    />
                    <button
                        type="submit"
                        className="min-h-[42px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition shrink-0 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Table
                    </button>
                </form>
            </div>

            {loadError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-rose-700 font-medium">{loadError}</p>
                    <button
                        type="button"
                        onClick={loadTables}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Subscription Usage Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 sm:px-5 py-3.5 shadow-2xs">
                <div>
                    <p className="text-xs font-bold text-slate-800">
                        Subscription Plan:{" "}
                        <span className="text-orange-600">{subscription.plan_name}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                        Tables Used:{" "}
                        <span className="font-semibold text-slate-800">
                            {tables.length} / {subscription.max_tables || "—"}
                        </span>
                    </p>
                </div>
                <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        !subscription.is_active
                            ? "bg-rose-100 text-rose-700"
                            : isLimitReached
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                    }`}
                >
                    {!subscription.is_active
                        ? "Subscription Inactive"
                        : isLimitReached
                        ? "Limit Reached"
                        : "Active"}
                </span>
            </div>

            {/* Printable QR Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {tables.map((table) => {
                    const guestUrl = `${origin}/menu/${table.static_qr_slug}`;
                    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                        guestUrl
                    )}`;

                    return (
                        <div
                            key={table.id}
                            className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col items-center text-center space-y-4"
                        >
                            <div className="w-full flex items-center justify-between">
                                <span className="text-xs font-extrabold bg-slate-900 text-white px-3 py-1 rounded-full">
                                    Table {table.table_number}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteTable(table)}
                                    aria-label={`Delete Table ${table.table_number}`}
                                    className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Scannable QR Preview */}
                            <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200/80">
                                <img
                                    src={qrImageUrl}
                                    alt={`QR for Table ${table.table_number}`}
                                    className="w-36 h-36 rounded-lg"
                                />
                            </div>

                            <div className="space-y-1 max-w-full">
                                <p className="text-[11px] font-mono text-slate-500 flex items-center justify-center gap-1 break-all">
                                    <QrCode className="w-3 h-3 text-orange-600 shrink-0" />
                                    Slug: {table.static_qr_slug}
                                </p>
                            </div>

                            {/* Copy & Preview Actions */}
                            <div className="w-full grid grid-cols-2 gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => copyMenuUrl(table.static_qr_slug)}
                                    className="py-2 px-3 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                                >
                                    {copiedSlug === table.static_qr_slug ? (
                                        <>
                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-3.5 h-3.5" />
                                            Copy Link
                                        </>
                                    )}
                                </button>

                                <a
                                    href={`/menu/${table.static_qr_slug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="py-2 px-3 min-h-[42px] rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Open Menu
                                </a>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Upgrade Limit Modal */}
            {showLimitModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl space-y-4">
                        <div className="flex items-start gap-3">
                            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700 shrink-0">
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900">
                                    {limitTitle}
                                </h3>
                                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                                    {limitMessage}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <button
                                type="button"
                                onClick={() => setShowLimitModal(false)}
                                className="min-h-[40px] rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white transition cursor-pointer"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Centered Delete Confirmation Popup Modal */}
            {confirmModal && (
                <div
                    className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setConfirmModal(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-bold text-slate-900">
                                {confirmModal.title}
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                {confirmModal.message}
                            </p>
                        </div>
                        <div className="flex items-center gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setConfirmModal(null)}
                                className="flex-1 min-h-[42px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={confirmModal.onConfirm}
                                className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition cursor-pointer"
                            >
                                {confirmModal.confirmLabel || "Confirm"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Centered Notification / Error Popup Modal */}
            {popupNotice && (
                <div
                    className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setPopupNotice(null)}
                >
                    <div
                        className="bg-white w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4"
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