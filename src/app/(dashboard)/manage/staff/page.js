"use client";

import { useEffect, useState } from "react";
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    GripVertical,
    Plus,
    Shield,
    Trash2,
    X,
    XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

const ALL_PERMISSIONS = [
    { key: "can_handle_counter", label: "Counter POS & Cash Confirm" },
    { key: "can_refund_cash", label: "Cash Refund & Order Adjustment" },
    { key: "can_toggle_stock", label: "Kitchen Queue & Stock Toggle" },
    { key: "can_manage_menu", label: "Manage Menu & Categories" },
    { key: "can_manage_tables", label: "Manage Tables & QR Codes" },
    { key: "can_view_analytics", label: "View Sales Analytics" },
    { key: "can_manage_staff", label: "Manage Staff & Roles" },
];

export default function ManageStaffPage() {
    const [staff, setStaff] = useState([]);
    const [loadError, setLoadError] = useState("");
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        role: "CASHIER",
    });

    // Dual-listbox permission modal state
    const [selectedMember, setSelectedMember] = useState(null);
    const [availableKeys, setAvailableKeys] = useState([]);
    const [assignedKeys, setAssignedKeys] = useState([]);
    const [selectedAvailable, setSelectedAvailable] = useState([]);
    const [selectedAssigned, setSelectedAssigned] = useState([]);
    const [draggedItem, setDraggedItem] = useState(null); // { key, from: "available" | "assigned" }
    const [savingPerms, setSavingPerms] = useState(false);

    // Custom Centered Popup Modals (Replaces browser confirm/alert)
    const [confirmModal, setConfirmModal] = useState(null);
    const [popupNotice, setPopupNotice] = useState(null);

    function showPopupError(message, title = "Action Failed") {
        setPopupNotice({ title, message: message || "Something went wrong." });
    }

    useEffect(() => {
        loadStaff();
    }, []);

    async function loadStaff() {
        setLoadError("");
        try {
            const res = await apiFetch("/manage/staff/", { auth: true });
            setStaff(Array.isArray(res) ? res : []);
        } catch (err) {
            console.error(err);
            setLoadError(err?.message || "Failed to load staff list.");
        }
    }

    async function handleAddStaff(e) {
        e.preventDefault();
        try {
            await apiFetch("/manage/staff/", {
                method: "POST",
                auth: true,
                body: form,
            });
            setForm({ username: "", email: "", password: "", role: "CASHIER" });
            await loadStaff();
        } catch (err) {
            showPopupError(err?.message || "Failed to add staff member.");
        }
    }

    function handleDeleteStaff(member) {
        setConfirmModal({
            title: `Remove "${member.username}"?`,
            message:
                "This will permanently remove this staff member's access to the dashboard.",
            confirmLabel: "Yes, Remove",
            onConfirm: async () => {
                setConfirmModal(null);
                try {
                    await apiFetch(`/manage/staff/${member.id}/`, {
                        method: "DELETE",
                        auth: true,
                    });
                    setStaff((prev) => prev.filter((s) => s.id !== member.id));
                } catch (err) {
                    showPopupError(err?.message || "Failed to remove staff member.");
                }
            },
        });
    }

    function openPermissionModal(member) {
        const currentPerms = member.permissions || {};
        const assigned = ALL_PERMISSIONS.filter((p) => currentPerms[p.key]).map(
            (p) => p.key
        );
        const available = ALL_PERMISSIONS.filter((p) => !currentPerms[p.key]).map(
            (p) => p.key
        );

        setSelectedMember(member);
        setAssignedKeys(assigned);
        setAvailableKeys(available);
        setSelectedAvailable([]);
        setSelectedAssigned([]);
    }

    function toggleSelectAvailable(key) {
        setSelectedAvailable((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
        );
    }

    function toggleSelectAssigned(key) {
        setSelectedAssigned((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
        );
    }

    function moveToAssigned(keysToMove = selectedAvailable) {
        if (keysToMove.length === 0) return;
        setAvailableKeys((prev) => prev.filter((k) => !keysToMove.includes(k)));
        setAssignedKeys((prev) => [
            ...prev,
            ...keysToMove.filter((k) => !prev.includes(k)),
        ]);
        setSelectedAvailable([]);
    }

    function moveToAvailable(keysToMove = selectedAssigned) {
        if (keysToMove.length === 0) return;
        setAssignedKeys((prev) => prev.filter((k) => !keysToMove.includes(k)));
        setAvailableKeys((prev) => [
            ...prev,
            ...keysToMove.filter((k) => !prev.includes(k)),
        ]);
        setSelectedAssigned([]);
    }

    // Drag & Drop handlers
    function handleDragStart(key, from) {
        setDraggedItem({ key, from });
    }

    function handleDrop(target) {
        if (!draggedItem || draggedItem.from === target) {
            setDraggedItem(null);
            return;
        }
        if (target === "assigned") {
            moveToAssigned([draggedItem.key]);
        } else {
            moveToAvailable([draggedItem.key]);
        }
        setDraggedItem(null);
    }

    async function savePermissions() {
        if (!selectedMember) return;
        setSavingPerms(true);
        try {
            const payload = {};
            ALL_PERMISSIONS.forEach((p) => {
                payload[p.key] = assignedKeys.includes(p.key);
            });

            const updated = await apiFetch(`/manage/staff/${selectedMember.id}/`, {
                method: "PATCH",
                auth: true,
                body: { permissions: payload },
            });
            setStaff((prev) =>
                prev.map((m) => (m.id === selectedMember.id ? updated : m))
            );
            setSelectedMember(null);
        } catch (err) {
            showPopupError(err?.message || "Failed to save permissions.");
        } finally {
            setSavingPerms(false);
        }
    }

    function getLabel(key) {
        return ALL_PERMISSIONS.find((p) => p.key === key)?.label || key;
    }

    return (
        <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5 sm:space-y-6">
            <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Staff & Dynamic Role Access
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                    Add staff members and assign permissions using arrows or drag & drop
                </p>
            </div>

            {loadError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-rose-700 font-medium">{loadError}</p>
                    <button
                        type="button"
                        onClick={loadStaff}
                        className="px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Add Staff Form */}
            <form
                onSubmit={handleAddStaff}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
                <input
                    type="text"
                    required
                    placeholder="Username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="text-base sm:text-xs px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <input
                    type="email"
                    placeholder="Email (optional)"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="text-base sm:text-xs px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <input
                    type="password"
                    required
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="text-base sm:text-xs px-3 py-2.5 rounded-xl border border-slate-200"
                />
                <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="text-base sm:text-xs px-3 py-2.5 rounded-xl border border-slate-200 bg-white"
                >
                    <option value="MANAGER">Manager</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="WAITER">Waiter / Kitchen Helper</option>
                    <option value="RESTAURANT_ADMIN">Restaurant Admin</option>
                </select>
                <button
                    type="submit"
                    className="sm:col-span-2 lg:col-span-1 min-h-[42px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Add Staff
                </button>
            </form>

            {/* Staff List */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                            <th className="p-3 sm:p-4">Username</th>
                            <th className="p-3 sm:p-4">Role</th>
                            <th className="p-3 sm:p-4">Status</th>
                            <th className="p-3 sm:p-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {staff.map((member) => (
                            <tr key={member.id} className="hover:bg-slate-50/70">
                                <td className="p-3 sm:p-4 font-bold text-slate-900">
                                    {member.username}
                                    {member.email && (
                                        <span className="block font-normal text-slate-400">
                                            {member.email}
                                        </span>
                                    )}
                                </td>
                                <td className="p-3 sm:p-4 whitespace-nowrap">
                                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-semibold text-[11px]">
                                        {member.role}
                                    </span>
                                </td>
                                <td className="p-3 sm:p-4 whitespace-nowrap">
                                    <span
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                            member.is_active
                                                ? "bg-emerald-100 text-emerald-700"
                                                : "bg-rose-100 text-rose-700"
                                        }`}
                                    >
                                        {member.is_active ? "Active" : "Inactive"}
                                    </span>
                                </td>
                                <td className="p-3 sm:p-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-2">
                                        {member.role !== "RESTAURANT_ADMIN" && (
                                            <button
                                                type="button"
                                                onClick={() => openPermissionModal(member)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                                            >
                                                <Shield className="w-3.5 h-3.5" />
                                                Permissions
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteStaff(member)}
                                            aria-label={`Remove ${member.username}`}
                                            className="inline-flex items-center justify-center p-2 min-w-[36px] min-h-[36px] text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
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

            {/* Dual-Listbox Permission Transfer Modal */}
            {selectedMember && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-white p-4 sm:p-6 shadow-xl space-y-4 sm:space-y-5">
                        <div className="flex items-start justify-between gap-3 shrink-0">
                            <div className="min-w-0">
                                <h3 className="text-base font-bold text-slate-900 break-words">
                                    Assign Permissions: {selectedMember.username}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Role: {selectedMember.role} • Click items and use arrows,
                                    double-click, or drag & drop between boxes
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedMember(null)}
                                aria-label="Close permissions modal"
                                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Two Boxes + Center Arrows */}
                        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4 items-center overflow-y-auto flex-1 pr-0.5">
                            {/* Left Box: Available Permissions */}
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => handleDrop("available")}
                                className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden flex flex-col h-52 md:h-72"
                            >
                                <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-700">
                                        Available Permissions
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-500">
                                        {availableKeys.length}
                                    </span>
                                </div>
                                <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
                                    {availableKeys.length === 0 ? (
                                        <p className="text-[11px] text-slate-400 text-center py-8">
                                            All permissions assigned
                                        </p>
                                    ) : (
                                        availableKeys.map((key) => {
                                            const active = selectedAvailable.includes(key);
                                            return (
                                                <div
                                                    key={key}
                                                    draggable
                                                    onDragStart={() =>
                                                        handleDragStart(key, "available")
                                                    }
                                                    onClick={() => toggleSelectAvailable(key)}
                                                    onDoubleClick={() => moveToAssigned([key])}
                                                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer select-none border transition ${
                                                        active
                                                            ? "bg-orange-600 text-white border-orange-600 shadow-xs"
                                                            : "bg-white text-slate-800 border-slate-200 hover:border-orange-300"
                                                    }`}
                                                >
                                                    <GripVertical
                                                        className={`w-3.5 h-3.5 shrink-0 ${
                                                            active
                                                                ? "text-orange-200"
                                                                : "text-slate-300"
                                                        }`}
                                                    />
                                                    <span>{getLabel(key)}</span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                            {/* Center Arrow Buttons */}
                            <div className="flex md:flex-col items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => moveToAssigned()}
                                    disabled={selectedAvailable.length === 0}
                                    title="Assign selected"
                                    aria-label="Assign selected permissions"
                                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-orange-600 disabled:opacity-30 disabled:hover:bg-slate-900 transition shadow-xs cursor-pointer"
                                >
                                    <ArrowRight className="w-4 h-4 rotate-90 md:rotate-0" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => moveToAvailable()}
                                    disabled={selectedAssigned.length === 0}
                                    title="Remove selected"
                                    aria-label="Remove selected permissions"
                                    className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-900 text-white hover:bg-orange-600 disabled:opacity-30 disabled:hover:bg-slate-900 transition shadow-xs cursor-pointer"
                                >
                                    <ArrowLeft className="w-4 h-4 rotate-90 md:rotate-0" />
                                </button>
                            </div>

                            {/* Right Box: Assigned Permissions */}
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => handleDrop("assigned")}
                                className="rounded-xl border border-emerald-200 bg-emerald-50/30 overflow-hidden flex flex-col h-52 md:h-72"
                            >
                                <div className="px-3.5 py-2.5 bg-emerald-100/70 border-b border-emerald-200 flex items-center justify-between">
                                    <span className="text-xs font-bold text-emerald-900">
                                        Assigned Permissions
                                    </span>
                                    <span className="text-[10px] font-bold text-emerald-700">
                                        {assignedKeys.length}
                                    </span>
                                </div>
                                <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
                                    {assignedKeys.length === 0 ? (
                                        <p className="text-[11px] text-slate-400 text-center py-8">
                                            No permissions assigned yet
                                        </p>
                                    ) : (
                                        assignedKeys.map((key) => {
                                            const active = selectedAssigned.includes(key);
                                            return (
                                                <div
                                                    key={key}
                                                    draggable
                                                    onDragStart={() =>
                                                        handleDragStart(key, "assigned")
                                                    }
                                                    onClick={() => toggleSelectAssigned(key)}
                                                    onDoubleClick={() => moveToAvailable([key])}
                                                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer select-none border transition ${
                                                        active
                                                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                                            : "bg-white text-slate-800 border-emerald-200 hover:border-emerald-400"
                                                    }`}
                                                >
                                                    <GripVertical
                                                        className={`w-3.5 h-3.5 shrink-0 ${
                                                            active
                                                                ? "text-slate-400"
                                                                : "text-emerald-300"
                                                        }`}
                                                    />
                                                    <span>{getLabel(key)}</span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="flex flex-wrap justify-end gap-2 pt-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setSelectedMember(null)}
                                className="px-4 py-2 min-h-[42px] rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={savePermissions}
                                disabled={savingPerms}
                                className="px-5 py-2 min-h-[42px] rounded-xl text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white disabled:opacity-50 cursor-pointer"
                            >
                                {savingPerms ? "Saving..." : "Save Permissions"}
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