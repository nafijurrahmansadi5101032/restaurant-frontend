"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function PaymentSettingsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        bkash_enabled: false,
        bkash_is_sandbox: true,
        bkash_app_key: "",
        bkash_app_secret: "",
        bkash_username: "",
        bkash_password: "",
        has_app_secret: false,
        has_password: false,
    });

    useEffect(() => {
        async function loadSettings() {
            try {
                const res = await apiFetch("/manage/payment-settings/", { auth: true });
                setForm((prev) => ({
                    ...prev,
                    bkash_enabled: Boolean(res.bkash_enabled),
                    bkash_is_sandbox: Boolean(res.bkash_is_sandbox),
                    bkash_app_key: res.bkash_app_key || "",
                    bkash_username: res.bkash_username || "",
                    has_app_secret: Boolean(res.has_app_secret),
                    has_password: Boolean(res.has_password),
                }));
            } catch (err) {
                setError(err.message || "Could not load payment settings.");
            } finally {
                setLoading(false);
            }
        }
        loadSettings();
    }, []);

    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        setError("");

        try {
            const payload = {
                bkash_enabled: form.bkash_enabled,
                bkash_is_sandbox: form.bkash_is_sandbox,
                bkash_app_key: form.bkash_app_key.trim(),
                bkash_username: form.bkash_username.trim(),
            };
            if (form.bkash_app_secret.trim()) {
                payload.bkash_app_secret = form.bkash_app_secret.trim();
            }
            if (form.bkash_password.trim()) {
                payload.bkash_password = form.bkash_password.trim();
            }

            const res = await apiFetch("/manage/payment-settings/", {
                method: "PATCH",
                auth: true,
                body: payload,
            });

            setForm((prev) => ({
                ...prev,
                bkash_enabled: Boolean(res.bkash_enabled),
                bkash_is_sandbox: Boolean(res.bkash_is_sandbox),
                bkash_app_key: res.bkash_app_key || "",
                bkash_username: res.bkash_username || "",
                bkash_app_secret: "",
                bkash_password: "",
                has_app_secret: Boolean(res.has_app_secret),
                has_password: Boolean(res.has_password),
            }));
            setMessage(res.detail || "Payment settings saved successfully.");
        } catch (err) {
            setError(err.message || "Failed to update payment settings.");
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="p-4 sm:p-6 max-w-2xl mx-auto">
                <p className="text-xs text-slate-400">Loading payment settings...</p>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-5 sm:space-y-6">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    bKash Payment Settings
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                    Connect your own bKash Merchant API credentials so customer payments go directly to your account.
                </p>
            </div>

            <form
                onSubmit={handleSave}
                className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-5"
            >
                {/* Enable bKash Toggle */}
                <div className="flex items-center justify-between gap-3 bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200/70">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                            <CreditCard className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900">
                                Enable bKash Online Payment
                            </p>
                            <p className="text-xs text-slate-500">
                                Show bKash option on your table QR checkout screen
                            </p>
                        </div>
                    </div>

                    <input
                        type="checkbox"
                        checked={form.bkash_enabled}
                        onChange={(e) =>
                            setForm({ ...form, bkash_enabled: e.target.checked })
                        }
                        className="w-5 h-5 accent-pink-600 cursor-pointer shrink-0"
                    />
                </div>

                {/* Sandbox Mode Toggle */}
                <label className="flex items-start sm:items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={form.bkash_is_sandbox}
                        onChange={(e) =>
                            setForm({ ...form, bkash_is_sandbox: e.target.checked })
                        }
                        className="w-4 h-4 accent-orange-600 shrink-0 mt-0.5 sm:mt-0"
                    />
                    <span>Use Sandbox Mode (uncheck for Live production payments)</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-semibold text-slate-600">
                            bKash App Key
                        </label>
                        <input
                            type="text"
                            placeholder="Enter App Key"
                            value={form.bkash_app_key}
                            onChange={(e) =>
                                setForm({ ...form, bkash_app_key: e.target.value })
                            }
                            className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-600"
                        />
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-slate-600">
                            bKash Username
                        </label>
                        <input
                            type="text"
                            placeholder="Enter Username"
                            value={form.bkash_username}
                            onChange={(e) =>
                                setForm({ ...form, bkash_username: e.target.value })
                            }
                            className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-600"
                        />
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-slate-600">
                            bKash App Secret
                        </label>
                        <input
                            type="password"
                            placeholder={
                                form.has_app_secret
                                    ? "Saved (leave blank to keep)"
                                    : "Enter App Secret"
                            }
                            value={form.bkash_app_secret}
                            onChange={(e) =>
                                setForm({ ...form, bkash_app_secret: e.target.value })
                            }
                            className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-600"
                        />
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-slate-600">
                            bKash Password
                        </label>
                        <input
                            type="password"
                            placeholder={
                                form.has_password
                                    ? "Saved (leave blank to keep)"
                                    : "Enter Password"
                            }
                            value={form.bkash_password}
                            onChange={(e) =>
                                setForm({ ...form, bkash_password: e.target.value })
                            }
                            className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-pink-600"
                        />
                    </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                        For security, your App Secret and Password are never sent back to the browser after saving. Leave them blank when updating other fields.
                    </span>
                </div>

                {error && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        {message}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={saving}
                    className="w-full min-h-[44px] bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-bold text-xs py-3 rounded-xl transition"
                >
                    {saving ? "Saving Settings..." : "Save Payment Settings"}
                </button>
            </form>
        </div>
    );
}