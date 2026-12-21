"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Save, UtensilsCrossed } from "lucide-react";
import {
  apiFetch,
  getAuthToken,
  getStaffUser,
  resolveMediaUrl,
  setStaffSession,
} from "@/lib/api";

export default function ManageBrandingPage() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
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

  function handleFileSelect(e, type) {
    const file = e.target.files?.[0];
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    if (type === "logo") {
      setLogoFile(file);
      setLogoPreview(localUrl);
    } else {
      setBannerFile(file);
      setBannerPreview(localUrl);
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
      if (logoFile) formData.append("logo", logoFile);
      if (bannerFile) formData.append("banner", bannerFile);

      const updated = await apiFetch("/manage/branding/", {
        method: "PATCH",
        body: formData,
        auth: true,
      });

      setLogoFile(null);
      setBannerFile(null);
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
          Update your restaurant name, address, logo, and cover banner shown to guests.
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

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold transition"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Branding"}
        </button>
      </form>
    </div>
  );
}