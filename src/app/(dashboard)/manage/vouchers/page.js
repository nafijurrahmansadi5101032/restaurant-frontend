"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Plus,
  Tag,
  Trash2,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ManageVouchersPage() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("FIXED");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  async function loadVouchers() {
    try {
      setLoading(true);
      setError("");
      const data = await apiFetch("/manage/vouchers/", { auth: true });
      setVouchers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load vouchers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVouchers();
  }, []);

  async function handleCreateVoucher(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const payload = {
        code: code.trim().toUpperCase(),
        discount_type: discountType,
        discount_value: discountValue,
        min_order_amount: minOrderAmount || "0",
        max_uses: maxUses ? Number(maxUses) : null,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        is_active: true,
      };
      const created = await apiFetch("/manage/vouchers/", {
        method: "POST",
        body: payload,
        auth: true,
      });
      setVouchers((prev) => [created, ...prev]);
      setCode("");
      setDiscountValue("");
      setMinOrderAmount("0");
      setMaxUses("");
      setExpiresAt("");
    } catch (err) {
      setError(err.message || "Could not create voucher.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(voucher) {
    try {
      const updated = await apiFetch(`/manage/vouchers/${voucher.id}/`, {
        method: "PATCH",
        body: { is_active: !voucher.is_active },
        auth: true,
      });
      setVouchers((prev) =>
        prev.map((v) => (v.id === voucher.id ? updated : v))
      );
    } catch (err) {
      setError(err.message || "Could not update voucher status.");
    }
  }

  async function handleDelete(voucherId) {
    if (!window.confirm("Delete this voucher?")) return;
    try {
      await apiFetch(`/manage/vouchers/${voucherId}/`, {
        method: "DELETE",
        auth: true,
      });
      setVouchers((prev) => prev.filter((v) => v.id !== voucherId));
    } catch (err) {
      setError(err.message || "Could not delete voucher.");
    }
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Vouchers & Discounts
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Create promo codes that guests can apply during checkout.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Create Voucher Form */}
      <form
        onSubmit={handleCreateVoucher}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4"
      >
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-orange-600" />
          Add New Voucher
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Voucher Code *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. SAVE50"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Discount Type
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs bg-white focus:outline-none focus:border-orange-500"
            >
              <option value="FIXED">Fixed Amount (৳)</option>
              <option value="PERCENT">Percentage (%)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Discount Value *
            </label>
            <input
              type="number"
              required
              min="1"
              step="0.01"
              placeholder={discountType === "PERCENT" ? "e.g. 10" : "e.g. 50"}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Min Order Amount (৳)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Max Uses (Optional)
            </label>
            <input
              type="number"
              min="1"
              placeholder="Unlimited"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Expires At (Optional)
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold transition"
        >
          {submitting ? "Saving..." : "Create Voucher"}
        </button>
      </form>

      {/* Vouchers List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading vouchers...
          </div>
        ) : vouchers.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Tag className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              No vouchers yet
            </p>
            <p className="text-xs text-slate-400">
              Create your first discount code above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Min Order</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vouchers.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                      {v.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-orange-600 whitespace-nowrap">
                      {v.discount_type === "PERCENT"
                        ? `${v.discount_value}%`
                        : `৳ ${v.discount_value}`}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      ৳ {v.min_order_amount}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {v.used_count} / {v.max_uses ?? "∞"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {v.is_active ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                          <XCircle className="w-3.5 h-3.5" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(v)}
                          className="px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 transition"
                        >
                          {v.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v.id)}
                          aria-label={`Delete ${v.code}`}
                          className="p-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}