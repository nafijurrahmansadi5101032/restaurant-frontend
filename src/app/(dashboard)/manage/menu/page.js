"use client";

import { useEffect, useState } from "react";
import {
    AlertTriangle,
    Clock,
    FolderPlus,
    GripVertical,
    ImagePlus,
    PackageCheck,
    PackageX,
    Pencil,
    Plus,
    Trash2,
    X,
    XCircle,
} from "lucide-react";
import { apiFetch, resolveMediaUrl } from "@/lib/api";
import { compressImageToWebP } from "@/lib/imageCompressor";

function getLowestVariantPrice(rows) {
    const validPrices = rows
        .filter((r) => (r.name || "").trim() && r.price !== "" && r.price !== null)
        .map((r) => parseFloat(r.price))
        .filter((p) => !isNaN(p) && p > 0);
    if (validPrices.length === 0) return null;
    return Math.min(...validPrices);
}

export default function ManageMenuPage() {
    const [categories, setCategories] = useState([]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    // Category Form State (no manual order input)
    const [catName, setCatName] = useState("");
    const [draggingCatId, setDraggingCatId] = useState(null);

    // Menu Item Drag & Position State
    const [draggingItemId, setDraggingItemId] = useState(null);
    const [positionInputs, setPositionInputs] = useState({});

    // Create Menu Item Form State
    const [itemForm, setItemForm] = useState({
        category: "",
        name: "",
        description: "",
        price: "",
        prep_time_minutes: 15,
    });
    const [newVariants, setNewVariants] = useState([]);
    const [newAddons, setNewAddons] = useState([]);
    const [itemImage, setItemImage] = useState(null);
    const [itemImagePreview, setItemImagePreview] = useState(null);
    const [creatingItem, setCreatingItem] = useState(false);

    // Edit Menu Item Modal State
    const [editingItem, setEditingItem] = useState(null);
    const [editForm, setEditForm] = useState({
        category: "",
        name: "",
        description: "",
        price: "",
        prep_time_minutes: 15,
    });
    const [editVariants, setEditVariants] = useState([]);
    const [editAddons, setEditAddons] = useState([]);
    const [editImage, setEditImage] = useState(null);
    const [editImagePreview, setEditImagePreview] = useState(null);
    const [savingEdit, setSavingEdit] = useState(false);

    // Custom Centered Popup Modals (Replaces browser alert/confirm)
    const [confirmModal, setConfirmModal] = useState(null);
    const [popupNotice, setPopupNotice] = useState(null);

    const newLowestVariantPrice = getLowestVariantPrice(newVariants);
    const editLowestVariantPrice = getLowestVariantPrice(editVariants);

    function showPopupError(message, title = "Action Failed") {
        setPopupNotice({ title, message: message || "Something went wrong." });
    }

    async function loadMenuManagement() {
        setLoading(true);
        setLoadError("");
        try {
            const [catRes, itemRes] = await Promise.all([
                apiFetch("/manage/categories/", { auth: true }),
                apiFetch("/manage/menu-items/", { auth: true }),
            ]);
            const sortedCats = [...catRes].sort(
                (a, b) => a.display_order - b.display_order
            );
            const sortedItems = [...itemRes].sort(
                (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
            );
            setCategories(sortedCats);
            setItems(sortedItems);

            // Sync position input boxes with current 1-based index
            const posMap = {};
            sortedItems.forEach((item, idx) => {
                posMap[item.id] = String(idx + 1);
            });
            setPositionInputs(posMap);

            setItemForm((prev) => {
                const stillExists = sortedCats.some(
                    (c) => String(c.id) === String(prev.category)
                );
                if (stillExists) return prev;
                return {
                    ...prev,
                    category: sortedCats.length > 0 ? sortedCats[0].id : "",
                };
            });
        } catch (err) {
            console.error(err);
            setLoadError(err?.message || "Failed to load menu and categories.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadMenuManagement();
    }, []);

    // Revoke any active blob preview URLs on unmount
    useEffect(() => {
        return () => {
            if (itemImagePreview?.startsWith("blob:")) {
                URL.revokeObjectURL(itemImagePreview);
            }
        };
    }, [itemImagePreview]);

    useEffect(() => {
        return () => {
            if (editImagePreview?.startsWith("blob:")) {
                URL.revokeObjectURL(editImagePreview);
            }
        };
    }, [editImagePreview]);

    // --- Helper builders for Variants & Add-ons ---
    function createOptionUid() {
        return `opt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    function addRow(setter) {
        setter((prev) => [
            ...prev,
            { _uid: createOptionUid(), name: "", price: "", is_available: true },
        ]);
    }

    function updateRow(setter, index, field, value) {
        setter((prev) =>
            prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
        );
    }

    function removeRow(setter, index) {
        setter((prev) => prev.filter((_, idx) => idx !== index));
    }

    function cleanOptionRows(rows) {
        return rows
            .map((r, idx) => ({
                ...(r.id ? { id: r.id } : {}),
                name: (r.name || "").trim(),
                price: r.price,
                ...(r.discount_price !== undefined ? { discount_price: r.discount_price } : {}),
                is_available: r.is_available !== false,
                display_order: idx + 1,
            }))
            .filter((r) => r.name && r.price !== "" && r.price !== null);
    }

    // --- Category Auto-Order & Drag-and-Drop ---
    async function handleCreateCategory(e) {
        e.preventDefault();
        if (!catName.trim()) return;
        try {
            await apiFetch("/manage/categories/", {
                method: "POST",
                auth: true,
                body: { name: catName.trim() },
            });
            setCatName("");
            await loadMenuManagement();
        } catch (err) {
            showPopupError(err.message);
        }
    }

    async function saveCategoryOrder(newCats) {
        const reindexed = newCats.map((cat, idx) => ({
            ...cat,
            display_order: idx + 1,
        }));
        setCategories(reindexed);
        try {
            await apiFetch("/manage/categories/reorder/", {
                method: "POST",
                auth: true,
                body: { ordered_ids: reindexed.map((c) => c.id) },
            });
        } catch (err) {
            showPopupError(err.message || "Failed to save category order.");
            await loadMenuManagement();
        }
    }

    function handleCategoryDrop(targetCatId) {
        if (!draggingCatId || draggingCatId === targetCatId) {
            setDraggingCatId(null);
            return;
        }
        const fromIndex = categories.findIndex((c) => c.id === draggingCatId);
        const toIndex = categories.findIndex((c) => c.id === targetCatId);
        if (fromIndex === -1 || toIndex === -1) return;

        const updated = [...categories];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        setDraggingCatId(null);
        saveCategoryOrder(updated);
    }

    function handleDeleteCategory(id, name) {
        setConfirmModal({
            title: "Delete Category?",
            message: `Delete "${name}" and its associated items?`,
            confirmLabel: "Yes, Delete",
            onConfirm: async () => {
                setConfirmModal(null);
                try {
                    await apiFetch(`/manage/categories/${id}/`, {
                        method: "DELETE",
                        auth: true,
                    });
                    await loadMenuManagement();
                } catch (err) {
                    showPopupError(err.message);
                }
            },
        });
    }

    // --- Menu Item Drag-and-Drop & Integer Position Move ---
    async function saveItemOrder(newItems) {
        const reindexed = newItems.map((item, idx) => ({
            ...item,
            display_order: idx + 1,
        }));
        setItems(reindexed);
        const posMap = {};
        reindexed.forEach((item, idx) => {
            posMap[item.id] = String(idx + 1);
        });
        setPositionInputs(posMap);

        try {
            await apiFetch("/manage/menu-items/reorder/", {
                method: "POST",
                auth: true,
                body: { ordered_ids: reindexed.map((i) => i.id) },
            });
        } catch (err) {
            showPopupError(err.message || "Failed to save dish order.");
            await loadMenuManagement();
        }
    }

    function handleItemDrop(targetItemId) {
        if (!draggingItemId || draggingItemId === targetItemId) {
            setDraggingItemId(null);
            return;
        }
        const fromIndex = items.findIndex((i) => i.id === draggingItemId);
        const toIndex = items.findIndex((i) => i.id === targetItemId);
        if (fromIndex === -1 || toIndex === -1) return;

        const updated = [...items];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        setDraggingItemId(null);
        saveItemOrder(updated);
    }

    function handleMoveItemToPosition(itemId) {
        const rawPos = parseInt(positionInputs[itemId], 10);
        if (isNaN(rawPos)) return;

        const clampedPos = Math.max(1, Math.min(items.length, rawPos));
        const fromIndex = items.findIndex((i) => i.id === itemId);
        const toIndex = clampedPos - 1;
        if (fromIndex === -1 || fromIndex === toIndex) return;

        const updated = [...items];
        const [moved] = updated.splice(fromIndex, 1);
        updated.splice(toIndex, 0, moved);
        saveItemOrder(updated);
    }

    // --- Image Handlers ---
    async function handleNewImageChange(e) {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImageToWebP(file);
            setItemImage(compressed);
            setItemImagePreview(URL.createObjectURL(compressed));
        } catch (err) {
            input.value = "";
            showPopupError(err.message || "Invalid image file.", "Image Upload Error");
        }
    }

    async function handleEditImageChange(e) {
        const input = e.target;
        const file = input.files?.[0];
        if (!file) return;
        try {
            const compressed = await compressImageToWebP(file);
            setEditImage(compressed);
            setEditImagePreview(URL.createObjectURL(compressed));
        } catch (err) {
            input.value = "";
            showPopupError(err.message || "Invalid image file.", "Image Upload Error");
        }
    }

    function openEditModal(item) {
        setEditingItem(item);
        setEditForm({
            category: item.category,
            name: item.name || "",
            description: item.description || "",
            price: item.price || "",
            prep_time_minutes: item.prep_time_minutes || 15,
        });
        setEditVariants(
            (item.variants || []).map((v) => ({
                id: v.id,
                _uid: `var-${v.id}`,
                name: v.name || "",
                price: String(v.price ?? ""),
                discount_price: v.discount_price ?? null,
                is_available: v.is_available !== false,
            }))
        );
        setEditAddons(
            (item.addons || []).map((a) => ({
                id: a.id,
                _uid: `add-${a.id}`,
                name: a.name || "",
                price: String(a.price ?? ""),
                is_available: a.is_available !== false,
            }))
        );
        setEditImage(null);
        setEditImagePreview(item.image ? resolveMediaUrl(item.image) : null);
    }

    function closeEditModal() {
        setEditingItem(null);
        setEditImage(null);
        setEditImagePreview(null);
        setEditVariants([]);
        setEditAddons([]);
    }

    async function handleCreateItem(e) {
        e.preventDefault();
        const effectivePrice =
            newLowestVariantPrice !== null
                ? newLowestVariantPrice.toFixed(2)
                : itemForm.price;

        if (!itemForm.category || !itemForm.name.trim() || !effectivePrice) return;

        setCreatingItem(true);
        try {
            const formData = new FormData();
            formData.append("category", Number(itemForm.category));
            formData.append("name", itemForm.name.trim());
            formData.append("description", itemForm.description.trim());
            formData.append("price", effectivePrice);
            formData.append(
                "prep_time_minutes",
                Number(itemForm.prep_time_minutes) || 15
            );
            formData.append("is_available", "true");
            const cleanedVars = cleanOptionRows(newVariants);
            const cleanedAdds = cleanOptionRows(newAddons);
            if (cleanedVars.length > 0) {
                formData.append("variants", JSON.stringify(cleanedVars));
            }
            if (cleanedAdds.length > 0) {
                formData.append("addons", JSON.stringify(cleanedAdds));
            }
            if (itemImage) {
                formData.append("image", itemImage);
            }

            await apiFetch("/manage/menu-items/", {
                method: "POST",
                auth: true,
                body: formData,
            });

            setItemForm((prev) => ({
                ...prev,
                name: "",
                description: "",
                price: "",
                prep_time_minutes: 15,
            }));
            setNewVariants([]);
            setNewAddons([]);
            setItemImage(null);
            setItemImagePreview(null);
            await loadMenuManagement();
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setCreatingItem(false);
        }
    }

    async function handleSaveEdit(e) {
        e.preventDefault();
        if (!editingItem) return;

        const effectivePrice =
            editLowestVariantPrice !== null
                ? editLowestVariantPrice.toFixed(2)
                : editForm.price;

        if (!effectivePrice) return;

        setSavingEdit(true);
        try {
            const formData = new FormData();
            formData.append("category", Number(editForm.category));
            formData.append("name", editForm.name.trim());
            formData.append("description", editForm.description.trim());
            formData.append("price", effectivePrice);
            formData.append(
                "prep_time_minutes",
                Number(editForm.prep_time_minutes) || 15
            );
            formData.append(
                "variants",
                JSON.stringify(cleanOptionRows(editVariants))
            );
            formData.append(
                "addons",
                JSON.stringify(cleanOptionRows(editAddons))
            );
            if (editImage) {
                formData.append("image", editImage);
            }

            await apiFetch(`/manage/menu-items/${editingItem.id}/`, {
                method: "PATCH",
                auth: true,
                body: formData,
            });

            closeEditModal();
            await loadMenuManagement();
        } catch (err) {
            showPopupError(err.message);
        } finally {
            setSavingEdit(false);
        }
    }

    async function handleToggleAvailability(item) {
        try {
            const updated = await apiFetch(
                `/kitchen/menu-items/${item.id}/toggle-stock/`,
                {
                    method: "PATCH",
                    auth: true,
                    body: { is_available: !item.is_available },
                }
            );
            setItems((prev) =>
                prev.map((m) =>
                    m.id === item.id ? { ...m, is_available: updated.is_available } : m
                )
            );
        } catch (err) {
            showPopupError(err.message);
        }
    }

    function handleDeleteItem(id, name) {
        setConfirmModal({
            title: "Remove Dish?",
            message: `Remove "${name}" from the menu?`,
            confirmLabel: "Yes, Remove",
            onConfirm: async () => {
                setConfirmModal(null);
                try {
                    await apiFetch(`/manage/menu-items/${id}/`, {
                        method: "DELETE",
                        auth: true,
                    });
                    await loadMenuManagement();
                } catch (err) {
                    showPopupError(err.message);
                }
            },
        });
    }

    function renderOptionEditor(title, subtitle, rows, setter, namePlaceholder, pricePlaceholder) {
        return (
            <div className="sm:col-span-2 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <p className="text-xs font-bold text-slate-800">{title}</p>
                        <p className="text-[11px] text-slate-500">{subtitle}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => addRow(setter)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-orange-400 hover:text-orange-600 text-[11px] font-bold text-slate-700 transition cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                    </button>
                </div>

                {rows.length > 0 && (
                    <div className="space-y-2">
                        {rows.map((row, idx) => (
                            <div
                                key={row.id ?? row._uid ?? idx}
                                className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                            >
                                <input
                                    type="text"
                                    placeholder={namePlaceholder}
                                    value={row.name}
                                    onChange={(e) => updateRow(setter, idx, "name", e.target.value)}
                                    className="flex-1 min-w-[140px] text-base sm:text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-600"
                                />
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder={pricePlaceholder}
                                    value={row.price}
                                    onChange={(e) => updateRow(setter, idx, "price", e.target.value)}
                                    onWheel={(e) => e.target.blur()}
                                    className="w-24 sm:w-24 text-base sm:text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-600"
                                />
                                <button
                                    type="button"
                                    onClick={() => removeRow(setter, idx)}
                                    aria-label="Remove option"
                                    className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Menu & Category Builder
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                    Drag and drop categories or dishes to reorder sequence
                </p>
            </div>

            {loadError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-rose-700 font-medium">{loadError}</p>
                    <button
                        type="button"
                        onClick={loadMenuManagement}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Creation Forms Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
                {/* Add Category (Auto Sequential) */}
                <form
                    onSubmit={handleCreateCategory}
                    className="lg:col-span-5 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-4"
                >
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <FolderPlus className="w-4 h-4 text-orange-600" />
                        New Menu Category
                    </h2>

                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-semibold text-slate-600">
                                Category Name
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Light Bites, Snacks, Main Course"
                                value={catName}
                                onChange={(e) => setCatName(e.target.value)}
                                className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full min-h-[42px] bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition cursor-pointer"
                    >
                        Add Category
                    </button>

                    {/* Existing Categories List (Drag & Drop) */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Current Display Sequence (Drag to Reorder)
                        </p>
                        {categories.map((cat, idx) => (
                            <div
                                key={cat.id}
                                draggable
                                onDragStart={() => setDraggingCatId(cat.id)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => handleCategoryDrop(cat.id)}
                                className={`flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-xl text-xs border cursor-grab active:cursor-grabbing transition ${
                                    draggingCatId === cat.id
                                        ? "border-orange-400 bg-orange-50/70 opacity-70"
                                        : "border-transparent hover:border-slate-200"
                                }`}
                            >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="w-5 h-5 rounded-md bg-orange-100 text-orange-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                                        {idx + 1}
                                    </span>
                                    <span className="font-semibold text-slate-800 truncate">
                                        {cat.name}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                    aria-label={`Delete ${cat.name}`}
                                    className="p-1.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </form>

                {/* Add New Menu Item */}
                <form
                    onSubmit={handleCreateItem}
                    className="lg:col-span-7 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs space-y-4"
                >
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-orange-600" />
                        Add New Dish
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs font-semibold text-slate-600">
                                Category
                            </label>
                            <select
                                required
                                value={itemForm.category}
                                onChange={(e) =>
                                    setItemForm({ ...itemForm, category: e.target.value })
                                }
                                className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-600"
                            >
                                <option value="" disabled>
                                    Select category
                                </option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-600">
                                Dish Name
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g. Chicken Dum Biryani"
                                value={itemForm.name}
                                onChange={(e) =>
                                    setItemForm({ ...itemForm, name: e.target.value })
                                }
                                className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-600">
                                Base Price (BDT)
                            </label>
                            <input
                                type="number"
                                step="1"
                                min="1"
                                required={newLowestVariantPrice === null}
                                disabled={newLowestVariantPrice !== null}
                                placeholder="280"
                                value={
                                    newLowestVariantPrice !== null
                                        ? newLowestVariantPrice
                                        : itemForm.price
                                }
                                onChange={(e) =>
                                    setItemForm({ ...itemForm, price: e.target.value })
                                }
                                onWheel={(e) => e.target.blur()}
                                className={`mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border focus:outline-none ${
                                    newLowestVariantPrice !== null
                                        ? "border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                                        : "border-slate-200 focus:border-orange-600"
                                }`}
                            />
                            {newLowestVariantPrice !== null && (
                                <p className="text-[10px] text-orange-600 font-semibold mt-1">
                                    Auto-set from lowest variant (৳ {newLowestVariantPrice})
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="text-xs font-semibold text-slate-600">
                                Prep Time (Minutes)
                            </label>
                            <input
                                type="number"
                                min="1"
                                required
                                value={itemForm.prep_time_minutes}
                                onChange={(e) =>
                                    setItemForm({
                                        ...itemForm,
                                        prep_time_minutes: e.target.value,
                                    })
                                }
                                onWheel={(e) => e.target.blur()}
                                className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-600">
                                Short Description
                            </label>
                            <input
                                type="text"
                                placeholder="Aromatic basmati rice slow-cooked with marinated chicken..."
                                value={itemForm.description}
                                onChange={(e) =>
                                    setItemForm({ ...itemForm, description: e.target.value })
                                }
                                className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                            />
                        </div>

                        {renderOptionEditor(
                            "Size / Variants (Optional)",
                            "e.g. Small, Medium, Large with their full price",
                            newVariants,
                            setNewVariants,
                            "e.g. Large (12\")",
                            "Price (৳)"
                        )}

                        {renderOptionEditor(
                            "Extra Add-ons / Toppings (Optional)",
                            "e.g. Extra Cheese, Extra Chicken (+ extra price)",
                            newAddons,
                            setNewAddons,
                            "e.g. Extra Cheese",
                            "+ Price (৳)"
                        )}

                        {/* Dish Image Upload */}
                        <div className="sm:col-span-2">
                            <label className="text-xs font-semibold text-slate-600">
                                Dish Image (Optional)
                            </label>
                            <div className="mt-1 flex flex-wrap items-center gap-3">
                                <label className="cursor-pointer inline-flex items-center gap-2 min-h-[42px] text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-dashed border-slate-300 px-4 py-2.5 rounded-xl transition">
                                    <ImagePlus className="w-4 h-4 text-orange-600" />
                                    {itemImage ? "Change Image" : "Upload Dish Photo"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleNewImageChange}
                                        className="hidden"
                                    />
                                </label>

                                {itemImagePreview && (
                                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200">
                                        <img
                                            src={itemImagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setItemImage(null);
                                                setItemImagePreview(null);
                                            }}
                                            className="absolute top-0 right-0 bg-black/60 text-white p-0.5 rounded-bl-lg cursor-pointer"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={creatingItem}
                        className="w-full sm:w-auto min-h-[42px] bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
                    >
                        {creatingItem ? "Saving..." : "Save Dish to Menu"}
                    </button>
                </form>
            </div>

            {/* Full Menu Items Table (Drag & Drop + Integer Position Box) */}
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                        All Menu Dishes ({items.length})
                    </h2>
                    <span className="text-xs text-slate-400">
                        Drag rows or enter a position number to reorder
                    </span>
                </div>

                {loading ? (
                    <p className="text-xs text-slate-400 py-6">Loading dishes...</p>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {items.map((item) => {
                            const thumbUrl = item.image ? resolveMediaUrl(item.image) : null;
                            const varCount = item.variants?.length || 0;
                            const addonCount = item.addons?.length || 0;

                            return (
                                <div
                                    key={item.id}
                                    draggable
                                    onDragStart={() => setDraggingItemId(item.id)}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={() => handleItemDrop(item.id)}
                                    className={`py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl px-2 transition cursor-grab active:cursor-grabbing ${
                                        draggingItemId === item.id
                                            ? "bg-orange-50/70 opacity-70"
                                            : "hover:bg-slate-50/60"
                                    }`}
                                >
                                    <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                                        <GripVertical className="w-4 h-4 text-slate-400 shrink-0 mt-1 sm:mt-0" />

                                        {/* Integer Position Box + Set Button */}
                                        <div className="flex items-center gap-1 shrink-0">
                                            <input
                                                type="number"
                                                min="1"
                                                max={items.length}
                                                value={positionInputs[item.id] ?? ""}
                                                onChange={(e) =>
                                                    setPositionInputs((prev) => ({
                                                        ...prev,
                                                        [item.id]: e.target.value,
                                                    }))
                                                }
                                                onWheel={(e) => e.target.blur()}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        handleMoveItemToPosition(item.id);
                                                    }
                                                }}
                                                className="w-12 text-center text-base sm:text-xs font-bold text-slate-800 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-orange-600"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleMoveItemToPosition(item.id)}
                                                className="px-2.5 py-1.5 min-h-[40px] rounded-lg bg-slate-100 hover:bg-orange-100 text-[11px] font-bold text-slate-600 hover:text-orange-700 transition cursor-pointer"
                                            >
                                                Set
                                            </button>
                                        </div>

                                        {/* Dish Thumbnail */}
                                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 flex items-center justify-center shrink-0">
                                            {thumbUrl ? (
                                                <img
                                                    src={thumbUrl}
                                                    alt={item.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <ImagePlus className="w-4 h-4 text-slate-400" />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                <span className="text-sm font-bold text-slate-900 break-words">
                                                    {item.name}
                                                </span>
                                                <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                                    {item.category_name}
                                                </span>
                                                {varCount > 0 && (
                                                    <span className="text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-md">
                                                        {varCount} {varCount === 1 ? "size" : "sizes"}
                                                    </span>
                                                )}
                                                {addonCount > 0 && (
                                                    <span className="text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded-md">
                                                        {addonCount} {addonCount === 1 ? "add-on" : "add-ons"}
                                                    </span>
                                                )}
                                            </div>
                                            {item.description && (
                                                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 max-w-md">
                                                    {item.description}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                                                <span className="font-bold text-slate-800">
                                                    {varCount > 0 ? "From " : ""}৳ {parseFloat(item.price).toFixed(0)}
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="w-3 h-3 text-orange-600" />
                                                    {item.prep_time_minutes} min
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-2 w-full lg:w-auto shrink-0">
                                        <button
                                            onClick={() => openEditModal(item)}
                                            className="px-3 py-1.5 min-h-[40px] rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition cursor-pointer"
                                        >
                                            <Pencil className="w-3.5 h-3.5" />
                                            Edit
                                        </button>

                                        <button
                                            onClick={() => handleToggleAvailability(item)}
                                            className={`px-3 py-1.5 min-h-[40px] rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                                                item.is_available
                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                            }`}
                                        >
                                            {item.is_available ? (
                                                <>
                                                    <PackageCheck className="w-3.5 h-3.5" />
                                                    Available
                                                </>
                                            ) : (
                                                <>
                                                    <PackageX className="w-3.5 h-3.5" />
                                                    Stock Out
                                                </>
                                            )}
                                        </button>

                                        <button
                                            onClick={() => handleDeleteItem(item.id, item.name)}
                                            aria-label={`Delete ${item.name}`}
                                            className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Edit Dish Modal */}
            {editingItem && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                    <div className="bg-white w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
                        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900">
                                    Edit Dish
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Update details, sizes, add-ons, or dish photo
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeEditModal}
                                aria-label="Close edit modal"
                                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveEdit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                                    {editImagePreview ? (
                                        <img
                                            src={editImagePreview}
                                            alt="Dish Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <ImagePlus className="w-5 h-5 text-slate-400" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <label className="cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl transition">
                                        <ImagePlus className="w-3.5 h-3.5 text-orange-600" />
                                        Change Photo
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleEditImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                    <p className="text-[11px] text-slate-400 mt-1">
                                        Leave empty to keep the current photo
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">
                                        Category
                                    </label>
                                    <select
                                        required
                                        value={editForm.category}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, category: e.target.value })
                                        }
                                        className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-orange-600"
                                    >
                                        {categories.map((c, idx) => (
                                            <option key={c.id} value={c.id}>
                                                {idx + 1}. {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-600">
                                        Dish Name
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={editForm.name}
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, name: e.target.value })
                                        }
                                        className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-600">
                                        Base Price (BDT)
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="1"
                                        required={editLowestVariantPrice === null}
                                        disabled={editLowestVariantPrice !== null}
                                        value={
                                            editLowestVariantPrice !== null
                                                ? editLowestVariantPrice
                                                : editForm.price
                                        }
                                        onChange={(e) =>
                                            setEditForm({ ...editForm, price: e.target.value })
                                        }
                                        onWheel={(e) => e.target.blur()}
                                        className={`mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border focus:outline-none ${
                                            editLowestVariantPrice !== null
                                                ? "border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                                                : "border-slate-200 focus:border-orange-600"
                                        }`}
                                    />
                                    {editLowestVariantPrice !== null && (
                                        <p className="text-[10px] text-orange-600 font-semibold mt-1">
                                            Auto-set from lowest variant (৳ {editLowestVariantPrice})
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-600">
                                        Prep Time (Minutes)
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={editForm.prep_time_minutes}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                prep_time_minutes: e.target.value,
                                            })
                                        }
                                        onWheel={(e) => e.target.blur()}
                                        className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="text-xs font-semibold text-slate-600">
                                        Short Description
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.description}
                                        onChange={(e) =>
                                            setEditForm({
                                                ...editForm,
                                                description: e.target.value,
                                            })
                                        }
                                        className="mt-1 w-full text-base sm:text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-orange-600"
                                    />
                                </div>

                                {renderOptionEditor(
                                    "Size / Variants (Optional)",
                                    "e.g. Small, Medium, Large with their full price",
                                    editVariants,
                                    setEditVariants,
                                    "e.g. Large (12\")",
                                    "Price (৳)"
                                )}

                                {renderOptionEditor(
                                    "Extra Add-ons / Toppings (Optional)",
                                    "e.g. Extra Cheese, Extra Chicken (+ extra price)",
                                    editAddons,
                                    setEditAddons,
                                    "e.g. Extra Cheese",
                                    "+ Price (৳)"
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeEditModal}
                                    className="px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingEdit}
                                    className="px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 transition cursor-pointer"
                                >
                                    {savingEdit ? "Updating..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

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