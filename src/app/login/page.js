"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, User, UtensilsCrossed } from "lucide-react";
import { apiFetch, getDefaultRouteForUser, setStaffSession } from "@/lib/api";

export default function StaffLoginPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleLogin(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await apiFetch("/auth/login/", {
                method: "POST",
                body: { username: username.trim(), password },
            });

            if (!res?.token || !res?.user) {
                throw new Error("Invalid response from server. Please try again.");
            }

            setStaffSession(res.token, res.user);
            router.push(getDefaultRouteForUser(res.user));
        } catch (err) {
            setError(err.message || "Invalid credentials. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center items-center p-4 sm:p-5">
            <div className="w-full max-w-sm bg-white rounded-3xl p-5 sm:p-7 border border-stone-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6">
                {/* Brand Header */}
                <div className="text-center space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-md shadow-orange-600/20">
                        <UtensilsCrossed className="w-6 h-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-stone-900">Staff Workspace</h1>
                    <p className="text-xs text-stone-500">
                        Sign in to access your kitchen, counter, or management view
                    </p>
                </div>

                {/* Login Form */}
                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700">
                            Username
                        </label>
                        <div className="relative">
                            <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                required
                                autoComplete="username"
                                placeholder="Enter your staff username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full text-base sm:text-sm pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-orange-600 transition"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-stone-700">
                            Password
                        </label>
                        <div className="relative">
                            <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type={showPassword ? "text" : "password"}
                                required
                                autoComplete="current-password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full text-base sm:text-sm pl-10 pr-11 py-2.5 rounded-xl border border-stone-200 bg-stone-50/50 focus:bg-white focus:outline-none focus:border-orange-600 transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700 rounded-lg transition cursor-pointer"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full min-h-[44px] bg-stone-900 hover:bg-stone-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm py-3 rounded-xl shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                        {loading ? "Signing in..." : "Continue to Workspace"}
                        {!loading && <ArrowRight className="w-4 h-4" />}
                    </button>
                </form>
            </div>
        </div>
    );
}