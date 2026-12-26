"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Palette, RotateCcw, Save, UtensilsCrossed } from "lucide-react";
import {
  apiFetch,
  getAuthToken,
  getStaffUser,
  resolveMediaUrl,
  setStaffSession,
} from "@/lib/api";
import { compressImageToWebP } from "@/lib/imageCompressor";

const THEME_PRESETS = [
  { label: "Default", color: "" },
  { label: "Red", color: "#FEE2E2" },
  { label: "Warm Cream", color: "#FEF3C7" },
  { label: "Mint", color: "#DCFCE7" },
  { label: "Sky", color: "#E0F2FE" },
  { label: "Lavender", color: "#EDE9FE" },
  { label: "Rose", color: "#FFE4E6" },
  { label: "Deep Red", color: "#7F1D1D" },
  { label: "Charcoal", color: "#1C1917" },
];

export default function ManageBrandingPage() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [themeColor, setThemeColor] = useState("");
  const [logoPreview, setLogoPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [logoFile, setLogoFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadBranding() {
      try {
        setLoading(true);
        const data = await apiFetch("/manage/branding/", { auth: true });
        setName(data.name || "");
        setAddress(data.address || "");
        setThemeColor(data.theme_color || "");
        setLogoPreview(resolveMediaUrl(data.logo) || "");
        setBannerPreview(resolveMediaUrl(data.banner) || "");
      } catch (err) {
        setError(err.message || "Failed to load restaurant branding.");
      } finally {
        setLoading(false);
      }
    }
    loadBranding();
  }, []);

  useEffect(() => {
    return () => {
      if (logoPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  useEffect(() => {
    return () => {
      if (bannerPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(bannerPreview);
      }
    };
  }, [bannerPreview]);

  async function handleFileSelect(e, type) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    try {
      const compressed = await compressImageToWebP(file);
      const localUrl = URL.createObjectURL(compressed);
      if (type === "logo") {
        setLogoFile(compressed);
        setLogoPreview(localUrl);
      } else {
        setBannerFile(compressed);
        setBannerPreview(localUrl);
      }
    } catch (err) {
      input.value = "";
      setError(err.message || "Could not process the selected image.");
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("address", address.trim());
      formData.append("theme_color", themeColor || "");
      if (logoFile) formData.append("logo", logoFile);
      if (bannerFile) formData.append("banner", bannerFile);

      const updated = await apiFetch("/manage/branding/", {
        method: "PATCH",
        body: formData,
        auth: true,
      });

      setLogoFile(null);
      setBannerFile(null);
      setThemeColor(updated.theme_color || "");
      setLogoPreview(resolveMediaUrl(updated.logo) || "");
      setBannerPreview(resolveMediaUrl(updated.banner) || "");

      // Sync updated branding into sidebar session
      const token = getAuthToken();
      const storedUser = getStaffUser();
      if (token && storedUser) {
        setStaffSession(token, {
          ...storedUser,
          restaurant: {
            ...storedUser.restaurant,
            ...updated,
          },
        });
      }

      setSuccess("Branding updated successfully!");
    } catch (err) {
      setError(err.message || "Could not update branding.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-8 text-xs text-slate-400">Loading branding settings...</div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Branding & Settings
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Update your restaurant name, address, logo, cover banner, and menu background theme shown to guests.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-6"
      >
        {/* Banner Preview */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">
            Cover Banner
          </label>
          <div className="relative h-36 sm:h-40 w-full rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
            {bannerPreview ? (
              <img
                src={bannerPreview}
                alt="Banner preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-slate-400 space-y-1">
                <ImageIcon className="w-7 h-7 mx-auto" />
                <p className="text-xs">No cover banner uploaded</p>
              </div>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFileSelect(e, "banner")}
            className="w-full max-w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
          />
        </div>

        {/* Logo Preview */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <UtensilsCrossed className="w-7 h-7 text-slate-400" />
            )}
          </div>
          <div className="space-y-1.5 min-w-0 flex-1">
            <label className="block text-xs font-bold text-slate-700">
              Restaurant Logo
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileSelect(e, "logo")}
              className="w-full max-w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-orange-600 file:text-white hover:file:bg-orange-700"
            />
          </div>
        </div>

        {/* Name & Address */}
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Restaurant Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Dhanmondi 27, Dhaka"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base sm:text-xs focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Menu Background Theme Color Picker */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-orange-600" />
                Menu Background Theme
              </label>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Changes only the background color behind menu cards. Cards stay white and clean.
              </p>
            </div>
            {themeColor && (
              <button
                type="button"
                onClick={() => setThemeColor("")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-600 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Default
              </button>
            )}
          </div>

          {/* Preset Swatches */}
          <div className="flex flex-wrap gap-2">
            {THEME_PRESETS.map((preset) => {
              const isSelected =
                themeColor.toUpperCase() === preset.color.toUpperCase();
              const swatchBg = preset.color || "#FAF9F6";
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setThemeColor(preset.color)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "border-slate-900 bg-white ring-1 ring-slate-900 text-slate-900"
                      : "border-slate-200 bg-white hover:border-slate-400 text-slate-600"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                    style={{ backgroundColor: swatchBg }}
                  />
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker + Hex Input */}
          <div className="flex items-center gap-3 pt-1">
            <input
              type="color"
              value={themeColor || "#FAF9F6"}
              onChange={(e) => setThemeColor(e.target.value.toUpperCase())}
              aria-label="Pick custom menu background color"
              className="w-11 h-10 rounded-lg border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
            />
            <input
              type="text"
              placeholder="Default (#FAF9F6)"
              value={themeColor}
              onChange={(e) => setThemeColor(e.target.value.toUpperCase())}
              maxLength={7}
              className="w-44 px-3 py-2 rounded-xl border border-slate-200 bg-white text-base sm:text-xs font-mono text-slate-800 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Branding"}
        </button>
      </form>
    </div>
  );
}