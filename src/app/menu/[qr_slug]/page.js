"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
    ChevronLeft,
    ChevronRight,
    Clock,
    MapPin,
    Minus,
    Plus,
    Search,
    Sparkles,
    Utensils,
    Wallet,
    CreditCard,
    X,
    MessageSquare,
    Tag,
    CheckCircle2,
} from "lucide-react";
import { apiFetch, resolveMediaUrl } from "@/lib/api";

const ITEMS_PER_PAGE = 10; // 2 columns x 5 rows

export default function GuestTableMenuPage() {
    const { qr_slug } = useParams();
    const router = useRouter();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeCategoryId, setActiveCategoryId] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");

    // Pagination & Page Flip state
    const [currentPage, setCurrentPage] = useState(1);
    const [flipDirection, setFlipDirection] = useState("next");
    const [pageAnimKey, setPageAnimKey] = useState(0);

    // Item Details Float-Up Modal state
    const [activeItem, setActiveItem] = useState(null);
    const [modalQty, setModalQty] = useState(1);

    // Cart state: { [itemId]: { item, quantity, special_note } }
    const [cart, setCart] = useState({});
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [submitting, setSubmitting] = useState(false);
    const [orderError, setOrderError] = useState("");

    // Voucher state
    const [voucherInput, setVoucherInput] = useState("");
    const [appliedVoucher, setAppliedVoucher] = useState(null);
    const [voucherError, setVoucherError] = useState("");
    const [applyingVoucher, setApplyingVoucher] = useState(false);

    useEffect(() => {
        async function loadMenu() {
            try {
                setLoading(true);
                const res = await apiFetch(
                    `/public/menu/${encodeURIComponent(qr_slug)}/`
                );
                setData(res);
                setActiveCategoryId("ALL");
            } catch (err) {
                setError(err.message || "Unable to load table menu.");
            } finally {
                setLoading(false);
            }
        }
        if (qr_slug) loadMenu();
    }, [qr_slug]);

    const isBkashReady = Boolean(data?.restaurant?.is_bkash_ready);

    // Ensure paymentMethod falls back to CASH if bKash is disabled
    useEffect(() => {
        if (!isBkashReady && paymentMethod === "BKASH") {
            setPaymentMethod("CASH");
        }
    }, [isBkashReady, paymentMethod]);

    // Lock background body scroll while checkout or item detail modal is open
    useEffect(() => {
        if (!isCartOpen && !activeItem) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = originalOverflow;
        };
    }, [isCartOpen, activeItem]);

    const menuCategories = data?.menu || [];

    const displayedItems = useMemo(() => {
        const allItems = menuCategories.flatMap((cat) =>
            (cat.items || []).map((item) => ({
                ...item,
                category_name: cat.name,
            }))
        );
        const trimmed = searchQuery.trim().toLowerCase();

        if (trimmed) {
            return allItems.filter(
                (item) =>
                    item.name.toLowerCase().includes(trimmed) ||
                    (item.description &&
                        item.description.toLowerCase().includes(trimmed))
            );
        }

        if (activeCategoryId === "ALL") {
            return allItems;
        }

        const activeCategory = menuCategories.find(
            (cat) => cat.id === activeCategoryId
        );
        return activeCategory
            ? (activeCategory.items || []).map((item) => ({
                  ...item,
                  category_name: activeCategory.name,
              }))
            : [];
    }, [menuCategories, activeCategoryId, searchQuery]);

    const totalPages = Math.max(
        1,
        Math.ceil(displayedItems.length / ITEMS_PER_PAGE)
    );

    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return displayedItems.slice(start, start + ITEMS_PER_PAGE);
    }, [displayedItems, currentPage]);

    const cartItems = useMemo(() => Object.values(cart), [cart]);

    const totalCount = useMemo(
        () => cartItems.reduce((sum, entry) => sum + entry.quantity, 0),
        [cartItems]
    );

    const subtotalAmount = useMemo(
        () =>
            cartItems.reduce(
                (sum, entry) => sum + parseFloat(entry.item.price) * entry.quantity,
                0
            ),
        [cartItems]
    );

    const discountAmount = appliedVoucher
        ? parseFloat(appliedVoucher.discount_amount || "0")
        : 0;

    const finalTotalAmount = Math.max(0, subtotalAmount - discountAmount);

    // Clear applied voucher if cart subtotal changes so discount stays accurate
    useEffect(() => {
        if (appliedVoucher) {
            setAppliedVoucher(null);
            setVoucherError("");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [subtotalAmount]);

    function updateQuantity(item, delta) {
        setCart((prev) => {
            const existing = prev[item.id];
            const nextQty = (existing ? existing.quantity : 0) + delta;
            if (nextQty <= 0) {
                const copy = { ...prev };
                delete copy[item.id];
                return copy;
            }
            return {
                ...prev,
                [item.id]: {
                    item,
                    quantity: nextQty,
                    special_note: existing?.special_note || "",
                },
            };
        });
    }

    function openItemDetails(item) {
        setActiveItem(item);
        const existingQty = cart[item.id]?.quantity || 0;
        setModalQty(existingQty > 0 ? existingQty : 1);
    }

    function handleModalAdd() {
        if (!activeItem) return;
        setCart((prev) => ({
            ...prev,
            [activeItem.id]: {
                item: activeItem,
                quantity: modalQty,
                special_note: prev[activeItem.id]?.special_note || "",
            },
        }));
        setActiveItem(null);
    }

    function updateSpecialNote(itemId, note) {
        setCart((prev) => {
            if (!prev[itemId]) return prev;
            return {
                ...prev,
                [itemId]: {
                    ...prev[itemId],
                    special_note: note,
                },
            };
        });
    }

    function handleCategorySelect(catId) {
        setSearchQuery("");
        setActiveCategoryId(catId);
        setCurrentPage(1);
        setFlipDirection("next");
        setPageAnimKey((k) => k + 1);
    }

    function handleSearchChange(val) {
        setSearchQuery(val);
        setCurrentPage(1);
    }

    function goToPage(nextPage) {
        if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return;
        setFlipDirection(nextPage > currentPage ? "next" : "prev");
        setCurrentPage(nextPage);
        setPageAnimKey((k) => k + 1);
    }

    async function handleApplyVoucher() {
        const code = voucherInput.trim().toUpperCase();
        if (!code || subtotalAmount <= 0) return;

        setVoucherError("");
        setApplyingVoucher(true);
        try {
            const res = await apiFetch("/public/vouchers/validate/", {
                method: "POST",
                body: {
                    qr_slug,
                    code,
                    subtotal: subtotalAmount.toFixed(2),
                },
            });
            setAppliedVoucher(res);
        } catch (err) {
            setAppliedVoucher(null);
            setVoucherError(err.message || "Invalid or expired voucher code.");
        } finally {
            setApplyingVoucher(false);
        }
    }

    function handleRemoveVoucher() {
        setAppliedVoucher(null);
        setVoucherInput("");
        setVoucherError("");
    }

    async function handlePlaceOrder(e) {
        e.preventDefault();
        if (cartItems.length === 0) return;

        setOrderError("");
        setSubmitting(true);

        const itemsPayload = cartItems.map((entry) => ({
            menu_item_id: entry.item.id,
            quantity: entry.quantity,
            special_note: entry.special_note.trim(),
        }));

        try {
            if (paymentMethod === "BKASH" && isBkashReady) {
                const res = await apiFetch("/public/payments/bkash/create/", {
                    method: "POST",
                    body: {
                        qr_slug,
                        voucher_code: appliedVoucher ? appliedVoucher.code : "",
                        items: itemsPayload,
                    },
                });
                if (res.bkash_url) {
                    window.location.href = res.bkash_url;
                    return;
                }
                throw new Error("Could not initiate bKash payment. Please try again.");
            }

            // Cash at counter flow
            const createdOrder = await apiFetch("/public/orders/", {
                method: "POST",
                body: {
                    qr_slug,
                    payment_method: "CASH",
                    voucher_code: appliedVoucher ? appliedVoucher.code : "",
                    items: itemsPayload,
                },
            });

            setCart({});
            setAppliedVoucher(null);
            setVoucherInput("");
            setIsCartOpen(false);
            router.push(`/menu/${encodeURIComponent(qr_slug)}/order/${createdOrder.id}`);
        } catch (err) {
            setOrderError(err.message || "Could not submit your order. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="max-w-md mx-auto min-h-screen bg-[#FAF9F6] p-5 space-y-5 animate-pulse">
                <div className="h-40 rounded-3xl bg-stone-200" />
                <div className="h-10 rounded-xl bg-stone-200" />
                <div className="flex gap-2">
                    <div className="h-9 w-24 rounded-full bg-stone-200" />
                    <div className="h-9 w-24 rounded-full bg-stone-200" />
                    <div className="h-9 w-24 rounded-full bg-stone-200" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-44 rounded-2xl bg-stone-200" />
                    ))}
                </div>
            </div>
        );
    }

    if (error || !data) {
        return (
            <div className="max-w-md mx-auto min-h-screen flex flex-col items-center justify-center p-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                    <Utensils className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold text-stone-900">Table QR Unavailable</h1>
                <p className="text-sm text-stone-500 mt-1.5 max-w-xs">
                    {error || "Please scan a valid QR code on your restaurant table."}
                </p>
            </div>
        );
    }

    const { restaurant, table, menu } = data;
    const bannerUrl = resolveMediaUrl(restaurant.banner);
    const logoUrl = resolveMediaUrl(restaurant.logo);

    return (
        <div className={`max-w-md mx-auto min-h-screen bg-[#FAF9F6] relative shadow-sm overflow-x-clip ${totalCount > 0 ? "pb-28" : "pb-6"}`}>
            {/* Restaurant Hero Banner (UNCHANGED) */}
            <div className="relative h-44 w-full bg-gradient-to-br from-stone-900 via-stone-800 to-orange-950 overflow-hidden">
                {bannerUrl && (
                    <img
                        src={bannerUrl}
                        alt={restaurant.name}
                        className="w-full h-full object-cover opacity-75"
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                {/* Table Pill */}
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md text-stone-900 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-md flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Table {table.table_number}
                </div>

                {/* Restaurant Identity */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-white p-1 shadow-lg shrink-0 overflow-hidden flex items-center justify-center">
                        {logoUrl ? (
                            <img
                                src={logoUrl}
                                alt={restaurant.name}
                                className="w-full h-full object-cover rounded-xl"
                            />
                        ) : (
                            <Utensils className="w-6 h-6 text-orange-600" />
                        )}
                    </div>
                    <div className="text-white min-w-0">
                        <h1 className="text-xl font-bold truncate leading-tight">
                            {restaurant.name}
                        </h1>
                        {restaurant.address && (
                            <p className="text-xs text-stone-300 flex items-center gap-1 mt-0.5 truncate">
                                <MapPin className="w-3.5 h-3.5 shrink-0 text-orange-400" />
                                {restaurant.address}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Sticky Search Bar & Category Navigation (UNCHANGED) */}
            <div className="sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-stone-200/80 px-4 py-3 space-y-3">
                {/* Search Input */}
                <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder="Search your food..."
                        value={searchQuery}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="w-full bg-white text-base sm:text-xs text-stone-900 placeholder:text-stone-400 pl-9 pr-10 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 transition"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => handleSearchChange("")}
                            aria-label="Clear search"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-600"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <button
                        onClick={() => handleCategorySelect("ALL")}
                        className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                            !searchQuery.trim() && activeCategoryId === "ALL"
                                ? "bg-stone-900 text-white shadow-sm"
                                : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
                        }`}
                    >
                        All
                    </button>

                    {menu.map((category) => {
                        const isActive =
                            !searchQuery.trim() && activeCategoryId === category.id;
                        return (
                            <button
                                key={category.id}
                                onClick={() => handleCategorySelect(category.id)}
                                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                                    isActive
                                        ? "bg-stone-900 text-white shadow-sm"
                                        : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
                                }`}
                            >
                                {category.name}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Filtered Menu Items: 2 Columns x 5 Rows = 10 Items per Page */}
            <div className="px-4 pt-4 space-y-4">
                {paginatedItems.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 border border-stone-200/70 text-center space-y-1.5">
                        <Utensils className="w-7 h-7 text-stone-300 mx-auto" />
                        <p className="text-sm font-semibold text-stone-700">
                            No items found
                        </p>
                        <p className="text-xs text-stone-400">
                            {searchQuery.trim()
                                ? `No food matches "${searchQuery.trim()}"`
                                : "No items available in this category."}
                        </p>
                    </div>
                ) : (
                    <div
                        key={pageAnimKey}
                        className={`grid grid-cols-2 gap-3 ${
                            flipDirection === "next"
                                ? "animate-page-next"
                                : "animate-page-prev"
                        }`}
                    >
                        {paginatedItems.map((item) => {
                            const imgUrl = resolveMediaUrl(item.image);
                            const inCartQty = cart[item.id]?.quantity || 0;
                            const available = item.is_available;

                            return (
                                <div
                                    key={item.id}
                                    className={`bg-white rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                                        available
                                            ? "border-stone-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.06)]"
                                            : "border-stone-200/60 opacity-75"
                                    }`}
                                >
                                    {/* Clickable Top Area -> Opens Float-Up Detail Popup */}
                                    <button
                                        type="button"
                                        onClick={() => openItemDetails(item)}
                                        className="text-left focus:outline-none group flex-1 flex flex-col"
                                    >
                                        <div className="w-full h-28 bg-stone-100 overflow-hidden relative">
                                            {imgUrl ? (
                                                <img
                                                    src={imgUrl}
                                                    alt={item.name}
                                                    className={`w-full h-full object-cover group-hover:scale-105 transition duration-300 ${
                                                        !available ? "grayscale" : ""
                                                    }`}
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-stone-300">
                                                    <Utensils className="w-7 h-7" />
                                                </div>
                                            )}

                                            {!available && (
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                    <span className="text-[10px] font-bold text-amber-100 bg-stone-900/80 px-2 py-0.5 rounded-full">
                                                        Sold Out
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="p-2.5 pb-1.5 space-y-0.5">
                                            <h3 className="font-semibold text-stone-900 text-xs leading-snug line-clamp-1">
                                                {item.name}
                                            </h3>
                                            <p className="font-bold text-orange-600 text-xs">
                                                ৳ {parseFloat(item.price).toFixed(0)}
                                            </p>
                                        </div>
                                    </button>

                                    {/* Bottom Add Button / Stepper */}
                                    <div className="px-2.5 pb-2.5">
                                        {!available ? (
                                            <span className="block w-full text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 py-1.5 rounded-xl text-center">
                                                Fresh Batch Soon
                                            </span>
                                        ) : inCartQty === 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => updateQuantity(item, 1)}
                                                className="w-full min-h-[36px] bg-white text-orange-600 border border-orange-200 hover:bg-orange-50 active:scale-95 font-bold text-xs py-1.5 rounded-xl shadow-2xs transition-all flex items-center justify-center gap-1"
                                            >
                                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                Add
                                            </button>
                                        ) : (
                                            <div className="w-full min-h-[36px] bg-orange-600 text-white rounded-xl shadow-sm flex items-center justify-between px-1.5 py-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(item, -1)}
                                                    aria-label="Decrease quantity"
                                                    className="p-1.5 min-w-[30px] min-h-[30px] flex items-center justify-center hover:bg-orange-700 rounded-lg transition"
                                                >
                                                    <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                </button>
                                                <span className="text-xs font-bold min-w-[14px] text-center">
                                                    {inCartQty}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(item, 1)}
                                                    aria-label="Increase quantity"
                                                    className="p-1.5 min-w-[30px] min-h-[30px] flex items-center justify-center hover:bg-orange-700 rounded-lg transition"
                                                >
                                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Book Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 bg-white rounded-2xl px-3 sm:px-3.5 py-2.5 border border-stone-200/80 shadow-2xs">
                        <button
                            type="button"
                            disabled={currentPage === 1}
                            onClick={() => goToPage(currentPage - 1)}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            Previous
                        </button>

                        <span className="text-xs font-bold text-stone-700 text-center">
                            Page {currentPage} of {totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={currentPage === totalPages}
                            onClick={() => goToPage(currentPage + 1)}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0"
                        >
                            Next
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
            </div>

            {/* Floating Bottom Cart Bar (UNCHANGED) */}
            {totalCount > 0 && (
                <div className="fixed bottom-4 left-0 right-0 z-30 px-4 max-w-md mx-auto">
                    <button
                        onClick={() => setIsCartOpen(true)}
                        className="w-full bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white rounded-2xl p-4 shadow-xl flex items-center justify-between transition-all"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-bold text-sm">
                                {totalCount}
                            </div>
                            <div className="text-left">
                                <p className="text-xs text-stone-300">Your Table Order</p>
                                <p className="text-sm font-bold">৳ {finalTotalAmount.toFixed(0)}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-orange-400">
                            Review & Order
                            <ChevronRight className="w-4 h-4" />
                        </div>
                    </button>
                </div>
            )}

            {/* Float-Up Item Details Popup */}
            {activeItem && (
                <div
                    className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                    onClick={() => setActiveItem(null)}
                >
                    <div
                        className="animate-float-up bg-white w-full max-w-sm max-h-[90vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-stone-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="relative w-full h-44 sm:h-48 bg-stone-100 shrink-0">
                            {resolveMediaUrl(activeItem.image) ? (
                                <img
                                    src={resolveMediaUrl(activeItem.image)}
                                    alt={activeItem.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-stone-300">
                                    <Utensils className="w-12 h-12" />
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => setActiveItem(null)}
                                aria-label="Close item details"
                                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    {activeItem.category_name && (
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md">
                                            {activeItem.category_name}
                                        </span>
                                    )}
                                    <h2 className="text-base font-extrabold text-stone-900 mt-1 break-words">
                                        {activeItem.name}
                                    </h2>
                                </div>
                                <p className="text-base font-extrabold text-stone-900 shrink-0">
                                    ৳ {parseFloat(activeItem.price).toFixed(0)}
                                </p>
                            </div>

                            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-lg">
                                <Clock className="w-3.5 h-3.5 text-orange-600" />
                                Prep time: {activeItem.prep_time_minutes} min
                            </div>

                            <p className="text-xs text-stone-600 leading-relaxed">
                                {activeItem.description ||
                                    "Freshly prepared with authentic ingredients."}
                            </p>

                            {activeItem.is_available ? (
                                <div className="flex items-center gap-2.5 pt-1">
                                    <div className="flex items-center gap-1.5 bg-stone-100 rounded-xl px-1.5 py-1">
                                        <button
                                            type="button"
                                            onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                                            aria-label="Decrease quantity"
                                            className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-700 hover:text-orange-600"
                                        >
                                            <Minus className="w-3.5 h-3.5" />
                                        </button>
                                        <span className="text-xs font-extrabold text-stone-900 w-5 text-center">
                                            {modalQty}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setModalQty((q) => q + 1)}
                                            aria-label="Increase quantity"
                                            className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-700 hover:text-orange-600"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleModalAdd}
                                        className="flex-1 min-h-[44px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold py-2.5 px-3 rounded-xl shadow-xs transition"
                                    >
                                        Add to Order • ৳{" "}
                                        {(parseFloat(activeItem.price) * modalQty).toFixed(0)}
                                    </button>
                                </div>
                            ) : (
                                <div className="w-full py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold text-center">
                                    Fresh Batch Soon
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Centered Checkout Modal with Click-Outside-to-Close (UNCHANGED) */}
            {isCartOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                    onClick={() => setIsCartOpen(false)}
                >
                    <div
                        className="bg-white w-full max-w-md rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="px-4 sm:px-5 py-4 border-b border-stone-100 flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-lg font-bold text-stone-900">Your Order</h3>
                                <p className="text-xs text-stone-500">
                                    Serving to Table {table.table_number}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCartOpen(false)}
                                aria-label="Close order modal"
                                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 transition"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Cart Items, Voucher & Payment */}
                        <form onSubmit={handlePlaceOrder} className="overflow-y-auto p-4 sm:p-5 space-y-5 flex-1">
                            <div className="space-y-3.5">
                                {cartItems.map(({ item, quantity, special_note }) => (
                                    <div
                                        key={item.id}
                                        className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 space-y-2.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-sm text-stone-900 break-words">
                                                    {item.name}
                                                </p>
                                                <p className="text-xs text-stone-500">
                                                    ৳ {parseFloat(item.price).toFixed(0)} × {quantity} ={" "}
                                                    <span className="font-semibold text-stone-800">
                                                        ৳ {(parseFloat(item.price) * quantity).toFixed(0)}
                                                    </span>
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-xl px-1.5 py-0.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(item, -1)}
                                                    aria-label="Decrease quantity"
                                                    className="p-1.5 min-w-[30px] min-h-[30px] flex items-center justify-center text-stone-600 hover:text-orange-600"
                                                >
                                                    <Minus className="w-3.5 h-3.5" />
                                                </button>
                                                <span className="text-xs font-bold w-4 text-center">
                                                    {quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(item, 1)}
                                                    aria-label="Increase quantity"
                                                    className="p-1.5 min-w-[30px] min-h-[30px] flex items-center justify-center text-stone-600 hover:text-orange-600"
                                                >
                                                    <Plus className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Kitchen Note Input */}
                                        <div className="relative">
                                            <MessageSquare className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                placeholder="Add kitchen note (e.g., less spicy, no onion)"
                                                value={special_note}
                                                onChange={(e) => updateSpecialNote(item.id, e.target.value)}
                                                className="w-full bg-white text-base sm:text-xs text-stone-800 placeholder:text-stone-400 pl-8 pr-3 py-2 rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Promo / Voucher Code */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                    Have a Voucher Code?
                                </label>
                                {appliedVoucher ? (
                                    <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                                        <div className="flex items-center gap-2 text-emerald-800 min-w-0">
                                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                                            <span className="text-xs font-bold truncate">
                                                {appliedVoucher.code}
                                            </span>
                                            <span className="text-xs text-emerald-700 shrink-0">
                                                (-৳ {discountAmount.toFixed(0)})
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleRemoveVoucher}
                                            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 py-1 px-2 shrink-0"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <div className="relative flex-1 min-w-0">
                                            <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                placeholder="Enter code (e.g. SAVE50)"
                                                value={voucherInput}
                                                onChange={(e) =>
                                                    setVoucherInput(e.target.value.toUpperCase())
                                                }
                                                className="w-full bg-white text-base sm:text-xs text-stone-900 placeholder:text-stone-400 pl-8 pr-3 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleApplyVoucher}
                                            disabled={applyingVoucher || !voucherInput.trim()}
                                            className="px-4 py-2.5 min-h-[42px] shrink-0 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-semibold transition"
                                        >
                                            {applyingVoucher ? "..." : "Apply"}
                                        </button>
                                    </div>
                                )}
                                {voucherError && (
                                    <p className="text-xs text-rose-600 font-medium">
                                        {voucherError}
                                    </p>
                                )}
                            </div>

                            {/* Price Breakdown */}
                            <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between text-stone-600">
                                    <span>Subtotal</span>
                                    <span className="font-semibold text-stone-800">
                                        ৳ {subtotalAmount.toFixed(0)}
                                    </span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex items-center justify-between text-emerald-700">
                                        <span>Discount ({appliedVoucher.code})</span>
                                        <span className="font-semibold">
                                            -৳ {discountAmount.toFixed(0)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between pt-1.5 border-t border-stone-200 text-sm font-bold text-stone-900">
                                    <span>Total Payable</span>
                                    <span>৳ {finalTotalAmount.toFixed(0)}</span>
                                </div>
                            </div>

                            {/* Payment Method Selection */}
                            <div className="space-y-2.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                                    How would you like to pay?
                                </label>
                                <div className={`grid gap-2.5 ${isBkashReady ? "grid-cols-1 min-[360px]:grid-cols-2" : "grid-cols-1"}`}>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentMethod("CASH")}
                                        className={`p-3 rounded-2xl border text-left transition-all ${
                                            paymentMethod === "CASH"
                                                ? "border-orange-600 bg-orange-50/70 ring-1 ring-orange-600"
                                                : "border-stone-200 bg-white hover:border-stone-300"
                                        }`}
                                    >
                                        <Wallet
                                            className={`w-5 h-5 mb-1.5 ${
                                                paymentMethod === "CASH" ? "text-orange-600" : "text-stone-500"
                                            }`}
                                        />
                                        <p className="text-xs font-bold text-stone-900">Cash at Counter</p>
                                        <p className="text-[11px] text-stone-500 mt-0.5">
                                            Pay token at desk
                                        </p>
                                    </button>

                                    {isBkashReady && (
                                        <button
                                            type="button"
                                            onClick={() => setPaymentMethod("BKASH")}
                                            className={`p-3 rounded-2xl border text-left transition-all ${
                                                paymentMethod === "BKASH"
                                                    ? "border-pink-600 bg-pink-50/70 ring-1 ring-pink-600"
                                                    : "border-stone-200 bg-white hover:border-stone-300"
                                            }`}
                                        >
                                            <CreditCard
                                                className={`w-5 h-5 mb-1.5 ${
                                                    paymentMethod === "BKASH" ? "text-pink-600" : "text-stone-500"
                                                }`}
                                            />
                                            <p className="text-xs font-bold text-stone-900">bKash Payment</p>
                                            <p className="text-[11px] text-stone-500 mt-0.5">
                                                Instant kitchen start
                                            </p>
                                        </button>
                                    )}
                                </div>
                            </div>

                            {orderError && (
                                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                                    {orderError}
                                </div>
                            )}

                            {/* Submit Order Button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className={`w-full min-h-[48px] disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition ${
                                    paymentMethod === "BKASH" && isBkashReady
                                        ? "bg-pink-600 hover:bg-pink-700 shadow-pink-600/20"
                                        : "bg-orange-600 hover:bg-orange-700 shadow-orange-600/20"
                                }`}
                            >
                                <Sparkles className="w-4 h-4" />
                                {submitting
                                    ? paymentMethod === "BKASH" && isBkashReady
                                        ? "Redirecting to bKash..."
                                        : "Sending to Kitchen..."
                                    : paymentMethod === "BKASH" && isBkashReady
                                    ? `Pay with bKash • ৳ ${finalTotalAmount.toFixed(0)}`
                                    : `Place Order • ৳ ${finalTotalAmount.toFixed(0)}`}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}