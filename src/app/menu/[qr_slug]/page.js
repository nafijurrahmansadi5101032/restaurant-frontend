"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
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

function buildFoodDoodlePattern(strokeColor = "#000000", opacity = "0.10") {
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260" fill="none" stroke="${strokeColor}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}">
  <!-- Scattered food doodles with mixed sizes and no row/column sequence -->
  <g transform="translate(9, 14) rotate(-27) scale(1.08)">
    <path d="M4 12h20M6 12a8 8 0 0 1 16 0M5 16h18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/>
  </g>
  <g transform="translate(52, 4) rotate(41) scale(0.54)">
    <path d="M12 2L2 22h20L12 2z"/><circle cx="12" cy="14" r="1.4"/><circle cx="9" cy="18" r="1.1"/>
  </g>
  <g transform="translate(78, 29) rotate(-13) scale(0.92)">
    <path d="M5 8h12v10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/><path d="M8 4v2M12 3v3M15 4v2"/>
  </g>
  <g transform="translate(131, 9) rotate(22) scale(0.60)">
    <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.8"/>
  </g>
  <g transform="translate(164, 24) rotate(-38) scale(1.14)">
    <path d="M6 10l2 12h8l2-12z"/><path d="M8 10V5M11 10V3M14 10V4M16 10V6"/>
  </g>
  <g transform="translate(216, 11) rotate(17) scale(0.68)">
    <path d="M12 22L7 11h10l-5 11z"/><path d="M7 11a5 5 0 0 1 10 0"/><circle cx="12" cy="5" r="2"/>
  </g>
  <g transform="translate(238, 39) rotate(-29) scale(0.86)">
    <path d="M4 14h16a6 6 0 0 1-16 0z"/><path d="M8 6l4-2M9 9l6-1"/>
  </g>

  <g transform="translate(31, 56) rotate(33) scale(0.62)">
    <path d="M4 12a8 8 0 0 1 16 0v2H4v-2z"/><path d="M7 14l1 6h8l1-6"/>
  </g>
  <g transform="translate(112, 48) rotate(-21) scale(1.04)">
    <ellipse cx="12" cy="12" rx="9" ry="5"/><path d="M5 12h14"/>
  </g>
  <g transform="translate(148, 63) rotate(48) scale(0.50)">
    <path d="M7 8h10l-1.2 13H8.2L7 8z"/><path d="M6 8h12M12 8l2-5h3"/>
  </g>
  <g transform="translate(192, 54) rotate(-16) scale(0.96)">
    <path d="M3 12h18M4 12a8 8 0 0 0 16 0z"/><path d="M8 5l8-2M8 8l8-1"/>
  </g>
  <g transform="translate(6, 86) rotate(-42) scale(0.76)">
    <circle cx="12" cy="12" r="8"/><path d="M9 10h.01M15 11h.01M11 15h.01"/>
  </g>
  <g transform="translate(61, 79) rotate(19) scale(1.12)">
    <path d="M3 14c2-6 16-6 18 0l-2 3c-3-2-11-2-14 0l-2-3z"/><path d="M9 10v5M15 10v5"/>
  </g>
  <g transform="translate(97, 94) rotate(-31) scale(0.56)">
    <path d="M12 2L2 22h20L12 2z"/><circle cx="12" cy="14" r="1.4"/>
  </g>
  <g transform="translate(128, 86) rotate(26) scale(0.84)">
    <path d="M4 12h20M6 12a8 8 0 0 1 16 0M5 16h18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/>
  </g>
  <g transform="translate(174, 98) rotate(-11) scale(0.64)">
    <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.8"/>
  </g>
  <g transform="translate(221, 82) rotate(36) scale(1.02)">
    <path d="M5 8h12v10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/>
  </g>

  <g transform="translate(24, 129) rotate(14) scale(0.98)">
    <path d="M12 22L7 11h10l-5 11z"/><path d="M7 11a5 5 0 0 1 10 0"/>
  </g>
  <g transform="translate(57, 118) rotate(-35) scale(0.52)">
    <path d="M6 10l2 12h8l2-12z"/><path d="M8 10V5M11 10V3M14 10V4"/>
  </g>
  <g transform="translate(86, 134) rotate(29) scale(0.90)">
    <path d="M7 8h10l-1.2 13H8.2L7 8z"/><path d="M6 8h12M12 8l2-5h3"/>
  </g>
  <g transform="translate(152, 122) rotate(-24) scale(1.10)">
    <path d="M4 12a8 8 0 0 1 16 0v2H4v-2z"/><path d="M7 14l1 6h8l1-6"/>
  </g>
  <g transform="translate(199, 136) rotate(44) scale(0.58)">
    <ellipse cx="12" cy="12" rx="9" ry="5"/><path d="M5 12h14"/>
  </g>
  <g transform="translate(234, 119) rotate(-18) scale(0.78)">
    <circle cx="12" cy="12" r="8"/><path d="M9 10h.01M15 11h.01M11 15h.01"/>
  </g>

  <g transform="translate(7, 171) rotate(-19) scale(0.66)">
    <path d="M4 14h16a6 6 0 0 1-16 0z"/>
  </g>
  <g transform="translate(46, 164) rotate(31) scale(1.06)">
    <path d="M12 2L2 22h20L12 2z"/><circle cx="12" cy="14" r="1.4"/><circle cx="9" cy="18" r="1.1"/>
  </g>
  <g transform="translate(114, 168) rotate(-41) scale(0.60)">
    <path d="M3 12h18M4 12a8 8 0 0 0 16 0z"/>
  </g>
  <g transform="translate(139, 176) rotate(12) scale(0.88)">
    <path d="M3 14c2-6 16-6 18 0l-2 3c-3-2-11-2-14 0l-2-3z"/>
  </g>
  <g transform="translate(182, 169) rotate(-26) scale(1.12)">
    <path d="M4 12h20M6 12a8 8 0 0 1 16 0M5 16h18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/>
  </g>
  <g transform="translate(226, 178) rotate(21) scale(0.55)">
    <path d="M12 22L7 11h10l-5 11z"/><path d="M7 11a5 5 0 0 1 10 0"/>
  </g>

  <g transform="translate(18, 214) rotate(27) scale(1.04)">
    <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.8"/><path d="M8 7l1 1M15 8l1-1"/>
  </g>
  <g transform="translate(69, 209) rotate(-17) scale(0.58)">
    <path d="M5 8h12v10a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/>
  </g>
  <g transform="translate(94, 224) rotate(39) scale(0.94)">
    <path d="M6 10l2 12h8l2-12z"/><path d="M8 10V5M11 10V3M14 10V4"/>
  </g>
  <g transform="translate(141, 216) rotate(-30) scale(0.62)">
    <path d="M7 8h10l-1.2 13H8.2L7 8z"/><path d="M6 8h12M12 8l2-5h3"/>
  </g>
  <g transform="translate(169, 228) rotate(15) scale(0.82)">
    <path d="M4 14h16a6 6 0 0 1-16 0z"/><path d="M8 6l4-2M9 9l6-1"/>
  </g>
  <g transform="translate(212, 218) rotate(-22) scale(1.06)">
    <path d="M12 2L2 22h20L12 2z"/><circle cx="12" cy="14" r="1.4"/>
  </g>
  <g transform="translate(240, 236) rotate(34) scale(0.54)">
    <circle cx="12" cy="12" r="8"/><path d="M9 10h.01M15 11h.01M11 15h.01"/>
  </g>
</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

function isDarkHexColor(hex) {
    if (!hex || typeof hex !== "string" || !hex.startsWith("#") || hex.length !== 7) {
        return false;
    }
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness < 140;
}

function getEffectivePrice(entry) {
    if (!entry) return 0;
    const regular = parseFloat(entry.price);
    const discount =
        entry.discount_price !== null && entry.discount_price !== undefined && entry.discount_price !== ""
            ? parseFloat(entry.discount_price)
            : null;
    if (discount !== null && !Number.isNaN(discount) && discount >= 0 && discount < regular) {
        return discount;
    }
    return regular;
}

function hasDiscount(entry) {
    if (!entry) return false;
    const regular = parseFloat(entry.price);
    const discount =
        entry.discount_price !== null && entry.discount_price !== undefined && entry.discount_price !== ""
            ? parseFloat(entry.discount_price)
            : null;
    return discount !== null && !Number.isNaN(discount) && discount >= 0 && discount < regular;
}

function buildCartKey(itemId, variantId = null, addonEntries = []) {
    const sortedAddons = [...addonEntries]
        .sort((a, b) => a.id - b.id)
        .map((a) => `${a.id}:${a.quantity}`)
        .join(",");
    return `${itemId}__${variantId ?? "base"}__${sortedAddons}`;
}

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
    const [selectedVariantId, setSelectedVariantId] = useState(null);
    // { [addonId]: quantity }
    const [selectedAddonQty, setSelectedAddonQty] = useState({});

    // Cart state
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
        const allItems = menuCategories
            .flatMap((cat) =>
                (cat.items || []).map((item) => ({
                    ...item,
                    category_name: cat.name,
                }))
            )
            .sort((a, b) => {
                const orderA = Number(a.display_order ?? 999999);
                const orderB = Number(b.display_order ?? 999999);
                if (orderA !== orderB) return orderA - orderB;
                return a.id - b.id;
            });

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
            ? [...(activeCategory.items || [])]
                  .sort((a, b) => {
                      const orderA = Number(a.display_order ?? 999999);
                      const orderB = Number(b.display_order ?? 999999);
                      if (orderA !== orderB) return orderA - orderB;
                      return a.id - b.id;
                  })
                  .map((item) => ({
                      ...item,
                      category_name: activeCategory.name,
                  }))
            : [];
    }, [menuCategories, activeCategoryId, searchQuery]);

    const totalPages = Math.max(
        1,
        Math.ceil(displayedItems.length / ITEMS_PER_PAGE)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedItems = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return displayedItems.slice(start, start + ITEMS_PER_PAGE);
    }, [displayedItems, safePage]);

    const cartItems = useMemo(() => Object.values(cart), [cart]);

    // Total quantity per menu item (used for badge/stepper on menu cards)
    const itemQtyMap = useMemo(() => {
        const map = {};
        for (const entry of cartItems) {
            map[entry.item.id] = (map[entry.item.id] || 0) + entry.quantity;
        }
        return map;
    }, [cartItems]);

    const totalCount = useMemo(
        () => cartItems.reduce((sum, entry) => sum + entry.quantity, 0),
        [cartItems]
    );

    const subtotalAmount = useMemo(
        () =>
            cartItems.reduce(
                (sum, entry) => sum + entry.unitPrice * entry.quantity,
                0
            ),
        [cartItems]
    );

    const discountAmount = appliedVoucher
        ? parseFloat(appliedVoucher.discount_amount || "0")
        : 0;

    const finalTotalAmount = Math.max(0, subtotalAmount - discountAmount);

    function invalidateVoucherOnCartChange() {
        if (appliedVoucher || voucherError) {
            setAppliedVoucher(null);
            setVoucherError("");
        }
    }

    const activeVariants = useMemo(
        () => (activeItem?.variants || []).filter((v) => v.is_available !== false),
        [activeItem]
    );
    const activeAddons = useMemo(
        () => (activeItem?.addons || []).filter((a) => a.is_available !== false),
        [activeItem]
    );

    const selectedVariantObj = useMemo(
        () => activeVariants.find((v) => v.id === selectedVariantId) || null,
        [activeVariants, selectedVariantId]
    );

    const modalUnitPrice = useMemo(() => {
        if (!activeItem) return 0;
        const basePrice = selectedVariantObj
            ? getEffectivePrice(selectedVariantObj)
            : getEffectivePrice(activeItem);
        const addonsTotal = activeAddons.reduce((sum, a) => {
            const qty = selectedAddonQty[a.id] || 0;
            return sum + parseFloat(a.price) * qty;
        }, 0);
        return basePrice + addonsTotal;
    }, [activeItem, selectedVariantObj, activeAddons, selectedAddonQty]);

    const modalRegularUnitPrice = useMemo(() => {
        if (!activeItem) return 0;
        const basePrice = selectedVariantObj
            ? parseFloat(selectedVariantObj.price)
            : parseFloat(activeItem.price);
        const addonsTotal = activeAddons.reduce((sum, a) => {
            const qty = selectedAddonQty[a.id] || 0;
            return sum + parseFloat(a.price) * qty;
        }, 0);
        return basePrice + addonsTotal;
    }, [activeItem, selectedVariantObj, activeAddons, selectedAddonQty]);

    function hasCustomization(item) {
        const hasVariants = (item?.variants || []).some((v) => v.is_available !== false);
        const hasAddons = (item?.addons || []).some((a) => a.is_available !== false);
        return hasVariants || hasAddons;
    }

    function updateCartEntryQuantity(cartKey, delta) {
        invalidateVoucherOnCartChange();
        setCart((prev) => {
            const existing = prev[cartKey];
            if (!existing) return prev;
            const nextQty = existing.quantity + delta;
            if (nextQty <= 0) {
                const copy = { ...prev };
                delete copy[cartKey];
                return copy;
            }
            return {
                ...prev,
                [cartKey]: {
                    ...existing,
                    quantity: nextQty,
                },
            };
        });
    }

    function updateSimpleQuantity(item, delta) {
        invalidateVoucherOnCartChange();
        const cartKey = buildCartKey(item.id, null, []);
        setCart((prev) => {
            const existing = prev[cartKey];
            const nextQty = (existing ? existing.quantity : 0) + delta;
            if (nextQty <= 0) {
                const copy = { ...prev };
                delete copy[cartKey];
                return copy;
            }
            return {
                ...prev,
                [cartKey]: {
                    cartKey,
                    item,
                    variant: null,
                    addons: [],
                    unitPrice: getEffectivePrice(item),
                    regularUnitPrice: parseFloat(item.price),
                    quantity: nextQty,
                    special_note: existing?.special_note || "",
                },
            };
        });
    }

    function openItemDetails(item) {
        setActiveItem(item);
        const availVariants = (item.variants || []).filter((v) => v.is_available !== false);
        setSelectedVariantId(availVariants.length > 0 ? availVariants[0].id : null);
        setSelectedAddonQty({});
        setModalQty(1);
    }

    function updateAddonQty(addonId, delta) {
        setSelectedAddonQty((prev) => {
            const nextQty = (prev[addonId] || 0) + delta;
            if (nextQty <= 0) {
                const copy = { ...prev };
                delete copy[addonId];
                return copy;
            }
            return { ...prev, [addonId]: nextQty };
        });
    }

    function handleModalAdd() {
        if (!activeItem) return;

        const chosenVariant = activeVariants.find((v) => v.id === selectedVariantId) || null;
        if (activeVariants.length > 0 && !chosenVariant) return;

        const chosenAddons = activeAddons
            .filter((a) => (selectedAddonQty[a.id] || 0) > 0)
            .map((a) => ({
                ...a,
                quantity: selectedAddonQty[a.id],
            }));

        const cartKey = buildCartKey(activeItem.id, chosenVariant?.id ?? null, chosenAddons);

        invalidateVoucherOnCartChange();
        setCart((prev) => {
            const existing = prev[cartKey];
            return {
                ...prev,
                [cartKey]: {
                    cartKey,
                    item: activeItem,
                    variant: chosenVariant,
                    addons: chosenAddons,
                    unitPrice: modalUnitPrice,
                    regularUnitPrice: modalRegularUnitPrice,
                    quantity: (existing ? existing.quantity : 0) + modalQty,
                    special_note: existing?.special_note || "",
                },
            };
        });
        setActiveItem(null);
    }

    function updateSpecialNote(cartKey, note) {
        setCart((prev) => {
            if (!prev[cartKey]) return prev;
            return {
                ...prev,
                [cartKey]: {
                    ...prev[cartKey],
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
        if (nextPage < 1 || nextPage > totalPages || nextPage === safePage) return;
        setFlipDirection(nextPage > safePage ? "next" : "prev");
        setCurrentPage(nextPage);
        setPageAnimKey((k) => k + 1);
    }

    function buildItemsPayload() {
        return cartItems.map((entry) => {
            const expandedAddonIds = entry.addons.flatMap((a) =>
                Array(a.quantity || 1).fill(a.id)
            );
            return {
                menu_item_id: entry.item.id,
                variant_id: entry.variant ? entry.variant.id : null,
                addon_ids: expandedAddonIds,
                addons: entry.addons.map((a) => ({
                    id: a.id,
                    quantity: a.quantity || 1,
                })),
                quantity: entry.quantity,
                special_note: entry.special_note.trim(),
            };
        });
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
                    items: buildItemsPayload(),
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

        const itemsPayload = buildItemsPayload();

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
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md mx-auto min-h-screen flex flex-col items-center justify-center p-6 text-center"
            >
                <div className="w-14 h-14 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                    <Utensils className="w-7 h-7" />
                </div>
                <h1 className="text-xl font-bold text-stone-900">Table QR Unavailable</h1>
                <p className="text-sm text-stone-500 mt-1.5 max-w-xs">
                    {error || "Please scan a valid QR code on your restaurant table."}
                </p>
            </motion.div>
        );
    }

    const { restaurant, table, menu } = data;
    const bannerUrl = resolveMediaUrl(restaurant.banner);
    const logoUrl = resolveMediaUrl(restaurant.logo);

    // Random scattered food doodle background starting from the top of the themed area
    const menuBgColor = restaurant.theme_color?.trim() || "#FAF9F6";
    const isDarkBg = isDarkHexColor(menuBgColor);
    const doodlePatternUrl = buildFoodDoodlePattern(
        isDarkBg ? "#FFFFFF" : "#000000",
        isDarkBg ? "0.10" : "0.08"
    );

    return (
        <div
            style={{
                backgroundColor: menuBgColor,
                backgroundImage: doodlePatternUrl,
                backgroundRepeat: "repeat",
                backgroundSize: "180px 180px",
            }}
            className={`max-w-md mx-auto min-h-screen relative shadow-sm overflow-x-clip transition-colors duration-300 ${
                totalCount > 0 ? "pb-28" : "pb-6"
            }`}
        >
            {/* Restaurant Hero Banner */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
                className="relative h-44 w-full bg-gradient-to-br from-stone-900 via-stone-800 to-orange-950 overflow-hidden"
            >
                {bannerUrl && (
                    <motion.img
                        initial={{ scale: 1.08 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        src={bannerUrl}
                        alt={restaurant.name}
                        className="w-full h-full object-cover opacity-75"
                    />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                {/* Table Pill */}
                <motion.div
                    initial={{ opacity: 0, y: -12, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24, delay: 0.1 }}
                    className="absolute top-4 right-4 bg-white/95 backdrop-blur-md text-stone-900 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-md flex items-center gap-1.5"
                >
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Table {table.table_number}
                </motion.div>

                {/* Restaurant Identity */}
                <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: "easeOut", delay: 0.08 }}
                    className="absolute bottom-4 left-4 right-4 flex items-end gap-3.5"
                >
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
                </motion.div>
            </motion.div>

            {/* Sticky Search Bar & Category Navigation (Shares same doodle pattern) */}
            <div
                style={{
                    backgroundColor: menuBgColor,
                    backgroundImage: doodlePatternUrl,
                    backgroundRepeat: "repeat",
                    backgroundSize: "180px 180px",
                }}
                className="sticky top-0 z-20 px-4 py-3 space-y-3 transition-colors duration-300"
            >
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
                    <motion.button
                        whileTap={{ scale: 0.94 }}
                        onClick={() => handleCategorySelect("ALL")}
                        className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                            !searchQuery.trim() && activeCategoryId === "ALL"
                                ? "bg-stone-900 text-white shadow-sm"
                                : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
                        }`}
                    >
                        All
                    </motion.button>

                    {menu.map((category) => {
                        const isActive =
                            !searchQuery.trim() && activeCategoryId === category.id;
                        return (
                            <motion.button
                                whileTap={{ scale: 0.94 }}
                                key={category.id}
                                onClick={() => handleCategorySelect(category.id)}
                                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                                    isActive
                                        ? "bg-stone-900 text-white shadow-sm"
                                        : "bg-white text-stone-600 border border-stone-200 hover:border-stone-300"
                                }`}
                            >
                                {category.name}
                            </motion.button>
                        );
                    })}
                </div>
            </div>

            {/* Filtered Menu Items: 2 Columns x 5 Rows = 10 Items per Page */}
            <div className="px-4 pt-4 space-y-4">
                <AnimatePresence mode="wait">
                    {paginatedItems.length === 0 ? (
                        <motion.div
                            key="empty-menu"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.22 }}
                            className="bg-white rounded-2xl p-8 border border-stone-200/70 text-center space-y-1.5"
                        >
                            <Utensils className="w-7 h-7 text-stone-300 mx-auto" />
                            <p className="text-sm font-semibold text-stone-700">
                                No items found
                            </p>
                            <p className="text-xs text-stone-400">
                                {searchQuery.trim()
                                    ? `No food matches "${searchQuery.trim()}"`
                                    : "No items available in this category."}
                            </p>
                        </motion.div>
                    ) : (
                        <motion.div
                            key={`${pageAnimKey}-${safePage}-${activeCategoryId}`}
                            initial={{
                                opacity: 0,
                                x: flipDirection === "next" ? 28 : -28,
                            }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{
                                opacity: 0,
                                x: flipDirection === "next" ? -28 : 28,
                            }}
                            transition={{ duration: 0.26, ease: "easeOut" }}
                            className="grid grid-cols-2 gap-3"
                        >
                            {paginatedItems.map((item, idx) => {
                                const imgUrl = resolveMediaUrl(item.image);
                                const customizable = hasCustomization(item);
                                const inCartQty = itemQtyMap[item.id] || 0;
                                const available = item.is_available;

                                const availVariants = (item.variants || []).filter(
                                    (v) => v.is_available !== false
                                );

                                const lowestVariant =
                                    availVariants.length > 0
                                        ? availVariants.reduce((min, v) =>
                                              getEffectivePrice(v) < getEffectivePrice(min)
                                                  ? v
                                                  : min
                                          )
                                        : null;

                                const priceTarget = lowestVariant || item;
                                const regularPrice = parseFloat(priceTarget.price);
                                const displayPrice = getEffectivePrice(priceTarget);
                                const isOnSale = hasDiscount(priceTarget);

                                return (
                                    <motion.div
                                        key={item.id}
                                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        transition={{
                                            duration: 0.28,
                                            delay: Math.min(idx * 0.04, 0.32),
                                            ease: "easeOut",
                                        }}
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
                                                            Fresh Batch Soon
                                                        </span>
                                                    </div>
                                                )}

                                                {available && inCartQty > 0 && customizable && (
                                                    <span className="absolute top-2 right-2 bg-orange-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                                                        {inCartQty} in cart
                                                    </span>
                                                )}
                                            </div>

                                            <div className="p-2.5 pb-1.5 space-y-0.5">
                                                <h3 className="font-semibold text-stone-900 text-xs leading-snug line-clamp-1">
                                                    {item.name}
                                                </h3>
                                                <p className="font-bold text-orange-600 text-xs truncate">
                                                    {lowestVariant ? "From " : ""}
                                                    {isOnSale && (
                                                        <span className="text-stone-400 line-through font-normal mr-1">
                                                            ৳ {regularPrice.toFixed(0)}
                                                        </span>
                                                    )}
                                                    <span>৳ {displayPrice.toFixed(0)}</span>
                                                    {lowestVariant && (
                                                        <span className="font-semibold text-stone-500 ml-1">
                                                            ({lowestVariant.name})
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        </button>

                                        {/* Bottom Add Button / Stepper */}
                                        <div className="px-2.5 pb-2.5">
                                            {!available ? (
                                                <span className="block w-full text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 py-1.5 rounded-xl text-center">
                                                    Fresh Batch Soon
                                                </span>
                                            ) : customizable ? (
                                                <motion.button
                                                    whileTap={{ scale: 0.94 }}
                                                    type="button"
                                                    onClick={() => openItemDetails(item)}
                                                    className="w-full min-h-[40px] bg-white text-orange-600 border border-orange-200 hover:bg-orange-50 font-bold text-xs py-1.5 rounded-xl shadow-2xs transition-colors flex items-center justify-center gap-1"
                                                >
                                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                    {inCartQty > 0 ? "Add More" : "Customize"}
                                                </motion.button>
                                            ) : inCartQty === 0 ? (
                                                <motion.button
                                                    whileTap={{ scale: 0.94 }}
                                                    type="button"
                                                    onClick={() => updateSimpleQuantity(item, 1)}
                                                    className="w-full min-h-[40px] bg-white text-orange-600 border border-orange-200 hover:bg-orange-50 font-bold text-xs py-1.5 rounded-xl shadow-2xs transition-colors flex items-center justify-center gap-1"
                                                >
                                                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                    Add
                                                </motion.button>
                                            ) : (
                                                <motion.div
                                                    initial={{ scale: 0.92 }}
                                                    animate={{ scale: 1 }}
                                                    transition={{
                                                        type: "spring",
                                                        stiffness: 420,
                                                        damping: 22,
                                                    }}
                                                    className="w-full min-h-[40px] bg-orange-600 text-white rounded-xl shadow-sm flex items-center justify-between px-1 py-0.5"
                                                >
                                                    <motion.button
                                                        whileTap={{ scale: 0.86 }}
                                                        type="button"
                                                        onClick={() => updateSimpleQuantity(item, -1)}
                                                        aria-label="Decrease quantity"
                                                        className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-orange-700 rounded-lg transition"
                                                    >
                                                        <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                    </motion.button>
                                                    <span className="text-xs font-bold min-w-[14px] text-center">
                                                        {inCartQty}
                                                    </span>
                                                    <motion.button
                                                        whileTap={{ scale: 0.86 }}
                                                        type="button"
                                                        onClick={() => updateSimpleQuantity(item, 1)}
                                                        aria-label="Increase quantity"
                                                        className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center hover:bg-orange-700 rounded-lg transition"
                                                    >
                                                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                    </motion.button>
                                                </motion.div>
                                            )}
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Book Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 bg-white rounded-2xl px-3 sm:px-3.5 py-2.5 border border-stone-200/80 shadow-2xs">
                        <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            disabled={safePage === 1}
                            onClick={() => goToPage(safePage - 1)}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            Previous
                        </motion.button>

                        <span className="text-xs font-bold text-stone-700 text-center">
                            Page {safePage} of {totalPages}
                        </span>

                        <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            disabled={safePage === totalPages}
                            onClick={() => goToPage(safePage + 1)}
                            className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed transition shrink-0"
                        >
                            Next
                            <ChevronRight className="w-3.5 h-3.5" />
                        </motion.button>
                    </div>
                )}
            </div>

            {/* Floating Bottom Cart Bar */}
            <AnimatePresence>
                {totalCount > 0 && (
                    <motion.div
                        key="bottom-cart-bar"
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 100, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="fixed bottom-4 left-0 right-0 z-30 px-4 max-w-md mx-auto"
                    >
                        <motion.button
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setIsCartOpen(true)}
                            className="w-full bg-stone-900 hover:bg-stone-800 text-white rounded-2xl p-4 shadow-xl flex items-center justify-between gap-3 transition-colors"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <motion.div
                                    key={totalCount}
                                    initial={{ scale: 0.78 }}
                                    animate={{ scale: 1 }}
                                    transition={{
                                        type: "spring",
                                        stiffness: 450,
                                        damping: 20,
                                    }}
                                    className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-bold text-sm shrink-0"
                                >
                                    {totalCount}
                                </motion.div>
                                <div className="text-left min-w-0">
                                    <p className="text-xs text-stone-300 truncate">Your Table Order</p>
                                    <p className="text-sm font-bold truncate">
                                        ৳ {finalTotalAmount.toFixed(0)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold text-orange-400 shrink-0">
                                Review & Order
                                <ChevronRight className="w-4 h-4" />
                            </div>
                        </motion.button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Float-Up Item Details + Variants/Dynamic Add-ons Popup */}
            <AnimatePresence>
                {activeItem && (
                    <motion.div
                        key="item-modal-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                        onClick={() => setActiveItem(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 36, scale: 0.94 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 24, scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                            className="bg-white w-full max-w-sm max-h-[90vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-stone-200"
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

                            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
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
                                    <div className="text-right shrink-0">
                                        {modalUnitPrice < modalRegularUnitPrice && (
                                            <p className="text-xs text-stone-400 line-through">
                                                ৳ {modalRegularUnitPrice.toFixed(0)}
                                            </p>
                                        )}
                                        <p className="text-base font-extrabold text-stone-900">
                                            ৳ {modalUnitPrice.toFixed(0)}
                                        </p>
                                    </div>
                                </div>

                                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-lg">
                                    <Clock className="w-3.5 h-3.5 text-orange-600" />
                                    Prep time: {activeItem.prep_time_minutes} min
                                </div>

                                <p className="text-xs text-stone-600 leading-relaxed">
                                    {activeItem.description ||
                                        "Freshly prepared with authentic ingredients."}
                                </p>

                                {/* Variants (Required Single Choice) */}
                                {activeVariants.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                                                Select Size / Variant
                                            </span>
                                            <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                                                Required
                                            </span>
                                        </div>
                                        <div className="space-y-1.5">
                                            {activeVariants.map((variant) => {
                                                const isSelected = selectedVariantId === variant.id;
                                                const vReg = parseFloat(variant.price);
                                                const vEff = getEffectivePrice(variant);
                                                const vSale = hasDiscount(variant);
                                                return (
                                                    <button
                                                        key={variant.id}
                                                        type="button"
                                                        onClick={() => setSelectedVariantId(variant.id)}
                                                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition ${
                                                            isSelected
                                                                ? "border-orange-600 bg-orange-50/70 ring-1 ring-orange-600"
                                                                : "border-stone-200 hover:border-stone-300 bg-white"
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2.5">
                                                            <span
                                                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                                                    isSelected
                                                                        ? "border-orange-600"
                                                                        : "border-stone-300"
                                                                }`}
                                                            >
                                                                {isSelected && (
                                                                    <span className="w-2 h-2 rounded-full bg-orange-600" />
                                                                )}
                                                            </span>
                                                            <span className="text-xs font-semibold text-stone-800">
                                                                {variant.name}
                                                            </span>
                                                        </div>
                                                        <span className="text-xs font-bold text-stone-900">
                                                            {vSale && (
                                                                <span className="text-stone-400 line-through font-normal mr-1.5">
                                                                    ৳ {vReg.toFixed(0)}
                                                                </span>
                                                            )}
                                                            ৳ {vEff.toFixed(0)}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Dynamic Add-ons (Optional Multi-Quantity Stepper) */}
                                {activeAddons.length > 0 && (
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                                                Extra Add-ons
                                            </span>
                                            <span className="text-[10px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
                                                Optional
                                            </span>
                                        </div>
                                        <div className="space-y-1.5">
                                            {activeAddons.map((addon) => {
                                                const qty = selectedAddonQty[addon.id] || 0;
                                                const unitPrice = parseFloat(addon.price);
                                                return (
                                                    <div
                                                        key={addon.id}
                                                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition ${
                                                            qty > 0
                                                                ? "border-orange-600 bg-orange-50/70"
                                                                : "border-stone-200 bg-white"
                                                        }`}
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-semibold text-stone-800 truncate">
                                                                {addon.name}
                                                            </p>
                                                            <p className="text-[11px] font-bold text-stone-500">
                                                                +৳ {unitPrice.toFixed(0)}
                                                                {qty > 1 && (
                                                                    <span className="text-orange-600 ml-1">
                                                                        (৳ {(unitPrice * qty).toFixed(0)})
                                                                    </span>
                                                                )}
                                                            </p>
                                                        </div>

                                                        {qty === 0 ? (
                                                            <motion.button
                                                                whileTap={{ scale: 0.92 }}
                                                                type="button"
                                                                onClick={() => updateAddonQty(addon.id, 1)}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-orange-100 text-stone-700 hover:text-orange-700 text-xs font-bold transition shrink-0 cursor-pointer"
                                                            >
                                                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                                                Add
                                                            </motion.button>
                                                        ) : (
                                                            <div className="flex items-center gap-1 bg-orange-600 text-white rounded-lg px-1 py-0.5 shrink-0">
                                                                <motion.button
                                                                    whileTap={{ scale: 0.85 }}
                                                                    type="button"
                                                                    onClick={() => updateAddonQty(addon.id, -1)}
                                                                    aria-label={`Remove one ${addon.name}`}
                                                                    className="p-1 min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-orange-700 rounded-md transition cursor-pointer"
                                                                >
                                                                    <Minus className="w-3 h-3 stroke-[2.5]" />
                                                                </motion.button>
                                                                <span className="text-xs font-bold min-w-[16px] text-center">
                                                                    {qty}
                                                                </span>
                                                                <motion.button
                                                                    whileTap={{ scale: 0.85 }}
                                                                    type="button"
                                                                    onClick={() => updateAddonQty(addon.id, 1)}
                                                                    aria-label={`Add one more ${addon.name}`}
                                                                    className="p-1 min-w-[32px] min-h-[32px] flex items-center justify-center hover:bg-orange-700 rounded-md transition cursor-pointer"
                                                                >
                                                                    <Plus className="w-3 h-3 stroke-[2.5]" />
                                                                </motion.button>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {activeItem.is_available ? (
                                    <div className="flex items-center gap-2.5 pt-1">
                                        <div className="flex items-center gap-1.5 bg-stone-100 rounded-xl px-1.5 py-1">
                                            <motion.button
                                                whileTap={{ scale: 0.86 }}
                                                type="button"
                                                onClick={() =>
                                                    setModalQty((q) => Math.max(1, q - 1))
                                                }
                                                aria-label="Decrease quantity"
                                                className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-700 hover:text-orange-600"
                                            >
                                                <Minus className="w-3.5 h-3.5" />
                                            </motion.button>
                                            <span className="text-xs font-extrabold text-stone-900 w-5 text-center">
                                                {modalQty}
                                            </span>
                                            <motion.button
                                                whileTap={{ scale: 0.86 }}
                                                type="button"
                                                onClick={() => setModalQty((q) => q + 1)}
                                                aria-label="Increase quantity"
                                                className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-700 hover:text-orange-600"
                                            >
                                                <Plus className="w-3.5 h-3.5" />
                                            </motion.button>
                                        </div>

                                        <motion.button
                                            whileTap={{ scale: 0.96 }}
                                            type="button"
                                            onClick={handleModalAdd}
                                            className="flex-1 min-h-[44px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold py-2.5 px-3 rounded-xl shadow-xs transition"
                                        >
                                            Add to Order • ৳ {(modalUnitPrice * modalQty).toFixed(0)}
                                        </motion.button>
                                    </div>
                                ) : (
                                    <div className="w-full py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold text-center">
                                        Fresh Batch Soon
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Centered Checkout Modal with Click-Outside-to-Close */}
            <AnimatePresence>
                {isCartOpen && (
                    <motion.div
                        key="checkout-modal-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                        onClick={() => setIsCartOpen(false)}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 36, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 24, scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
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
                            <form
                                onSubmit={handlePlaceOrder}
                                className="overflow-y-auto p-4 sm:p-5 space-y-5 flex-1"
                            >
                                <div className="space-y-3.5">
                                    {cartItems.map((entry) => (
                                        <div
                                            key={entry.cartKey}
                                            className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 space-y-2.5"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-semibold text-sm text-stone-900 break-words">
                                                        {entry.item.name}
                                                        {entry.variant && (
                                                            <span className="text-xs font-medium text-orange-600 ml-1">
                                                                ({entry.variant.name})
                                                            </span>
                                                        )}
                                                    </p>
                                                    {entry.addons.length > 0 && (
                                                        <p className="text-[11px] text-stone-500 mt-0.5">
                                                            +{" "}
                                                            {entry.addons
                                                                .map((a) =>
                                                                    a.quantity > 1
                                                                        ? `${a.name} × ${a.quantity}`
                                                                        : a.name
                                                                )
                                                                .join(", ")}
                                                        </p>
                                                    )}
                                                    <p className="text-xs text-stone-500 mt-0.5">
                                                        {entry.regularUnitPrice && entry.unitPrice < entry.regularUnitPrice && (
                                                            <span className="line-through text-stone-400 mr-1">
                                                                ৳ {entry.regularUnitPrice.toFixed(0)}
                                                            </span>
                                                        )}
                                                        ৳ {entry.unitPrice.toFixed(0)} × {entry.quantity} ={" "}
                                                        <span className="font-semibold text-stone-800">
                                                            ৳ {(entry.unitPrice * entry.quantity).toFixed(0)}
                                                        </span>
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-xl px-1 py-0.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateCartEntryQuantity(entry.cartKey, -1)
                                                        }
                                                        aria-label="Decrease quantity"
                                                        className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-600 hover:text-orange-600"
                                                    >
                                                        <Minus className="w-3.5 h-3.5" />
                                                    </button>
                                                    <span className="text-xs font-bold w-4 text-center">
                                                        {entry.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateCartEntryQuantity(entry.cartKey, 1)
                                                        }
                                                        aria-label="Increase quantity"
                                                        className="p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center text-stone-600 hover:text-orange-600"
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
                                                    value={entry.special_note}
                                                    onChange={(e) =>
                                                        updateSpecialNote(entry.cartKey, e.target.value)
                                                    }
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
                                    <div
                                        className={`grid gap-2.5 ${
                                            isBkashReady
                                                ? "grid-cols-1 min-[360px]:grid-cols-2"
                                                : "grid-cols-1"
                                        }`}
                                    >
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
                                                    paymentMethod === "CASH"
                                                        ? "text-orange-600"
                                                        : "text-stone-500"
                                                }`}
                                            />
                                            <p className="text-xs font-bold text-stone-900">
                                                Cash at Counter
                                            </p>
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
                                                        paymentMethod === "BKASH"
                                                            ? "text-pink-600"
                                                            : "text-stone-500"
                                                    }`}
                                                />
                                                <p className="text-xs font-bold text-stone-900">
                                                    bKash Payment
                                                </p>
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
                                <motion.button
                                    whileTap={{ scale: 0.97 }}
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
                                </motion.button>
                            </form>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}