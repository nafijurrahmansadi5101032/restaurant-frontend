"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Percent,
  Plus,
  Tag,
  Trash2,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

export default function ManageVouchersPage() {
  const [vouchers, setVouchers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Voucher form state
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("FIXED");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("0");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState([]);
  const [selectedItemIds, setSelectedItemIds] = useState([]);

  // Direct Product / Variant Discount form state
  const [offerItemId, setOfferItemId] = useState("");
  const [offerPrice, setOfferPrice] = useState("");
  const [savingOffer, setSavingOffer] = useState(false);

  // Custom Centered Popup Modals
  const [confirmModal, setConfirmModal] = useState(null);
  const [popupNotice, setPopupNotice] = useState(null);

  function showPopupError(message, title = "Action Failed") {
    setPopupNotice({ title, message: message || "Something went wrong." });
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      const [vData, cData, mData] = await Promise.all([
        apiFetch("/manage/vouchers/", { auth: true }),
        apiFetch("/manage/categories/", { auth: true }).catch(() => []),
        apiFetch("/manage/menu-items/", { auth: true }).catch(() => []),
      ]);
      setVouchers(Array.isArray(vData) ? vData : []);
      setCategories(Array.isArray(cData) ? cData : []);
      setMenuItems(Array.isArray(mData) ? mData : []);
    } catch (err) {
      setError(err.message || "Failed to load vouchers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function toggleId(setter, id) {
    setter((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function getScopeSummary(voucher) {
    const catIds = voucher.applicable_categories || [];
    const itemIds = voucher.applicable_items || [];
    if (catIds.length === 0 && itemIds.length === 0) {
      return "All Menu Items";
    }
    const parts = [];
    if (catIds.length > 0) {
      const catNames = catIds
        .map((id) => categories.find((c) => c.id === id)?.name)
        .filter(Boolean);
      parts.push(
        catNames.length > 0
          ? `Cats: ${catNames.join(", ")}`
          : `${catIds.length} ${catIds.length === 1 ? "category" : "categories"}`
      );
    }
    if (itemIds.length > 0) {
      const itemNames = itemIds
        .map((id) => menuItems.find((m) => m.id === id)?.name)
        .filter(Boolean);
      parts.push(
        itemNames.length > 0
          ? `Items: ${itemNames.join(", ")}`
          : `${itemIds.length} ${itemIds.length === 1 ? "item" : "items"}`
      );
    }
    return parts.join(" • ");
  }

  const offerOptions = menuItems.flatMap((item) => {
    const variants = item.variants || [];
    if (variants.length > 0) {
      return variants.map((v) => ({
        value: `variant:${item.id}:${v.id}`,
        type: "variant",
        item,
        variant: v,
        label: `${item.name} — ${v.name}`,
        price: parseFloat(v.price),
        discount_price: v.discount_price,
      }));
    }
    return [
      {
        value: `item:${item.id}`,
        type: "item",
        item,
        variant: null,
        label: item.name,
        price: parseFloat(item.price),
        discount_price: item.discount_price,
      },
    ];
  });

  const selectedOfferOption = offerOptions.find(
    (opt) => opt.value === offerItemId
  );

  const activeDirectOffers = offerOptions.filter(
    (opt) =>
      opt.discount_price !== null &&
      opt.discount_price !== undefined &&
      parseFloat(opt.discount_price) < opt.price
  );

  async function handleSaveDirectOffer(e) {
    e.preventDefault();
    if (!selectedOfferOption) return;

    const regular = selectedOfferOption.price;
    const discounted = parseFloat(offerPrice);

    if (Number.isNaN(discounted) || discounted < 0 || discounted >= regular) {
      showPopupError(
        `Offer price must be lower than regular price (৳ ${regular.toFixed(0)}).`,
        "Invalid Offer Price"
      );
      return;
    }

    setSavingOffer(true);
    try {
      let payload = {};
      if (selectedOfferOption.type === "variant") {
        const updatedVariants = (selectedOfferOption.item.variants || []).map(
          (v) =>
            v.id === selectedOfferOption.variant.id
              ? { ...v, discount_price: discounted.toFixed(2) }
              : v
        );
        payload = { variants: JSON.stringify(updatedVariants) };
      } else {
        payload = { discount_price: discounted.toFixed(2) };
      }

      const updated = await apiFetch(
        `/manage/menu-items/${selectedOfferOption.item.id}/`,
        {
          method: "PATCH",
          body: payload,
          auth: true,
        }
      );
      setMenuItems((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      setOfferItemId("");
      setOfferPrice("");
    } catch (err) {
      showPopupError(err.message || "Could not apply item discount.");
    } finally {
      setSavingOffer(false);
    }
  }

  function handleRemoveDirectOffer(opt) {
    setConfirmModal({
      title: `Remove offer on "${opt.label}"?`,
      message: `Price will return to regular ৳ ${opt.price.toFixed(0)}.`,
      confirmLabel: "Yes, Remove",
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          let payload = {};
          if (opt.type === "variant") {
            const updatedVariants = (opt.item.variants || []).map((v) =>
              v.id === opt.variant.id ? { ...v, discount_price: null } : v
            );
            payload = { variants: JSON.stringify(updatedVariants) };
          } else {
            payload = { discount_price: null };
          }

          const updated = await apiFetch(
            `/manage/menu-items/${opt.item.id}/`,
            {
              method: "PATCH",
              body: payload,
              auth: true,
            }
          );
          setMenuItems((prev) =>
            prev.map((m) => (m.id === updated.id ? updated : m))
          );
        } catch (err) {
          showPopupError(err.message || "Could not remove item discount.");
        }
      },
    });
  }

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
        applicable_categories: selectedCategoryIds,
        applicable_items: selectedItemIds,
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
      setSelectedCategoryIds([]);
      setSelectedItemIds([]);
    } catch (err) {
      const msg = err.message || "Could not create voucher.";
      setError(msg);
      showPopupError(msg);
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
      const msg = err.message || "Could not update voucher status.";
      setError(msg);
      showPopupError(msg);
    }
  }

  function handleDelete(voucher) {
    setConfirmModal({
      title: "Delete Voucher?",
      message: `Delete voucher "${voucher.code}"? This action cannot be undone.`,
      confirmLabel: "Yes, Delete",
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await apiFetch(`/manage/vouchers/${voucher.id}/`, {
            method: "DELETE",
            auth: true,
          });
          setVouchers((prev) => prev.filter((v) => v.id !== voucher.id));
        } catch (err) {
          const msg = err.message || "Could not delete voucher.";
          setError(msg);
          showPopupError(msg);
        }
      },
    });
  }

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Vouchers & Discounts
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Set direct offer prices on specific dishes or variants for everyone, or create promo voucher codes.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      {/* Direct Item / Variant Discounts (No Voucher Needed) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Percent className="w-4 h-4 text-emerald-600" />
            Direct Item Discount (No Voucher Needed)
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Shows the regular price crossed out with the new offer price next to it for every guest.
          </p>
        </div>

        <form
          onSubmit={handleSaveDirectOffer}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Select Menu Item / Variant
            </label>
            <select
              required
              value={offerItemId}
              onChange={(e) => {
                setOfferItemId(e.target.value);
                const found = offerOptions.find(
                  (o) => o.value === e.target.value
                );
                setOfferPrice(
                  found?.discount_price ? String(found.discount_price) : ""
                );
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs bg-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">Choose an item or variant...</option>
              {offerOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} (Regular ৳ {opt.price.toFixed(0)}
                  {opt.discount_price
                    ? ` • Offer ৳ ${parseFloat(opt.discount_price).toFixed(0)}`
                    : ""}
                  )
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">
              Offer Price (৳)
              {selectedOfferOption && (
                <span className="text-slate-400 font-normal ml-1">
                  — Regular ৳ {selectedOfferOption.price.toFixed(0)}
                </span>
              )}
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="e.g. 90"
              value={offerPrice}
              onChange={(e) => setOfferPrice(e.target.value)}
              onWheel={(e) => e.target.blur()}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingOffer}
            className="min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
          >
            {savingOffer ? "Applying..." : "Apply Offer Price"}
          </button>
        </form>

        {activeDirectOffers.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Active Direct Offers ({activeDirectOffers.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {activeDirectOffers.map((opt) => (
                <div
                  key={opt.value}
                  className="inline-flex flex-wrap items-center gap-2 max-w-full bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs"
                >
                  <span className="font-bold text-slate-900 break-words min-w-0">
                    {opt.label}
                  </span>
                  <span className="text-slate-400 line-through shrink-0">
                    ৳ {opt.price.toFixed(0)}
                  </span>
                  <span className="font-bold text-emerald-700 shrink-0">
                    ৳ {parseFloat(opt.discount_price).toFixed(0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDirectOffer(opt)}
                    aria-label={`Remove offer on ${opt.label}`}
                    className="text-rose-500 hover:text-rose-700 p-1 min-w-[30px] min-h-[30px] flex items-center justify-center cursor-pointer shrink-0"
                    title="Remove Offer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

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
              placeholder="e.g. BURGER20"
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
              onWheel={(e) => e.target.blur()}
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
              onWheel={(e) => e.target.blur()}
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
              onWheel={(e) => e.target.blur()}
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

        {/* Applicable Categories & Items Scope */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
          <div>
            <p className="text-xs font-bold text-slate-800">
              Discount Scope (Optional)
            </p>
            <p className="text-[11px] text-slate-500">
              Leave both empty to apply to all menu items. Select specific categories or dishes to restrict.
            </p>
          </div>

          {categories.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Applicable Categories
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => {
                  const selected = selectedCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleId(setSelectedCategoryIds, cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? "bg-orange-600 text-white border-orange-600"
                          : "bg-white text-slate-700 border-slate-200 hover:border-orange-400"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {menuItems.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Applicable Specific Items
              </p>
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
                {menuItems.map((item) => {
                  const selected = selectedItemIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleId(setSelectedItemIds, item.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        selected
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto min-h-[42px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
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
                  <th className="px-4 py-3">Applies To</th>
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
                    <td className="px-4 py-3 text-slate-600 max-w-[220px] truncate" title={getScopeSummary(v)}>
                      {getScopeSummary(v)}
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
                          className="px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 transition cursor-pointer"
                        >
                          {v.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v)}
                          aria-label={`Delete ${v.code}`}
                          className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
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

      {/* Centered Confirmation Popup Modal */}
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