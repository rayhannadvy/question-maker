"use client";

import React, { useState } from "react";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import type { InstitutionType, PublicUser } from "@/types/user";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "register";
  onClose: () => void;
  dict: UiDictionary;
  onAuthenticated: (user: PublicUser, isNewRegistration: boolean) => void;
}

const inputCls =
  "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";

export function AuthModal({
  open,
  initialMode = "login",
  onClose,
  dict,
  onAuthenticated,
}: AuthModalProps) {
  const [modeOverride, setModeOverride] = useState<"login" | "register" | null>(
    null
  );
  const mode = modeOverride ?? initialMode;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [institutionType, setInstitutionType] =
    useState<InstitutionType>("school");
  const [institutionName, setInstitutionName] = useState("");
  const [institutionAddress, setInstitutionAddress] = useState("");
  const [eiin, setEiin] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClose = () => {
    setModeOverride(null);
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              email,
              password,
              fullName,
              designation,
              institutionType,
              institutionName,
              institutionAddress,
              eiin,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || "Authentication failed");
        return;
      }

      onAuthenticated(data.user, mode === "register");
      setPassword("");
      setModeOverride(null);
      onClose();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={mode === "login" ? dict.authLoginTitle : dict.authRegisterTitle}
      subtitle={dict.authSubtitle}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="inline-flex h-9 w-full items-center rounded-lg bg-[#f0eee8] p-0.5">
          <button
            type="button"
            onClick={() => {
              setModeOverride("login");
              setErrorMsg(null);
            }}
            className={`h-8 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
              mode === "login"
                ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                : "text-[#54514b]"
            }`}
          >
            {dict.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setModeOverride("register");
              setErrorMsg(null);
            }}
            className={`h-8 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
              mode === "register"
                ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                : "text-[#54514b]"
            }`}
          >
            {dict.registerTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "register" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="mb-1.5 block text-xs font-medium text-[#54514b]"
                >
                  {dict.fullName}
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Md. Rayhan"
                  className={inputCls}
                />
              </div>
              <div>
                <label
                  htmlFor="auth-designation"
                  className="mb-1.5 block text-xs font-medium text-[#54514b]"
                >
                  {dict.designation}
                </label>
                <input
                  id="auth-designation"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Assistant Teacher"
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className={mode === "login" ? "sm:col-span-2" : ""}>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-medium text-[#54514b]"
              >
                {dict.email}
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.edu.bd"
                className={inputCls}
              />
            </div>

            <div className={mode === "login" ? "sm:col-span-2" : ""}>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium text-[#54514b]"
              >
                {dict.password}
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={inputCls}
              />
            </div>
          </div>

          {mode === "register" && (
            <div className="space-y-3 rounded-xl border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1a1917]">
                  {dict.schoolProfileLabel}
                </span>
                <span className="text-[11px] text-[#76726a]">
                  Auto-filled into every question paper
                </span>
              </div>

              {/* Institution Type */}
              <div>
                <span className="mb-1.5 block text-xs text-[#54514b]">
                  {dict.institutionTypeLabel}
                </span>
                <div className="inline-flex h-8 w-full items-center rounded-lg bg-[#e8e6df] p-0.5">
                  {(
                    [
                      { id: "school", label: dict.schoolType },
                      { id: "college", label: dict.collegeType },
                      { id: "madrasah", label: dict.madrasahType },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setInstitutionType(item.id)}
                      className={`h-7 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
                        institutionType === item.id
                          ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                          : "text-[#54514b]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-inst"
                  className="mb-1 block text-xs text-[#54514b]"
                >
                  {dict.institutionName}
                </label>
                <input
                  id="auth-inst"
                  type="text"
                  required
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="ঢাকা রেসিডেনসিয়াল মডেল স্কুল অ্যান্ড কলেজ"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px]">
                <div>
                  <label
                    htmlFor="auth-addr"
                    className="mb-1 block text-xs text-[#54514b]"
                  >
                    {dict.addressOrEiin}
                  </label>
                  <input
                    id="auth-addr"
                    type="text"
                    value={institutionAddress}
                    onChange={(e) => setInstitutionAddress(e.target.value)}
                    placeholder="মিরপুর রোড, ঢাকা-১২০৭"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label
                    htmlFor="auth-eiin"
                    className="mb-1 block text-xs text-[#54514b]"
                  >
                    {dict.eiinOptional}
                  </label>
                  <input
                    id="auth-eiin"
                    type="text"
                    value={eiin}
                    onChange={(e) => setEiin(e.target.value)}
                    placeholder="108258"
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#b91c1c]">
              {errorMsg}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
              ) : mode === "login" ? (
                <LogIn className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <UserPlus className="h-4 w-4" strokeWidth={1.5} />
              )}
              <span>
                {mode === "login"
                  ? dict.signInAction
                  : dict.createAccountAction}
              </span>
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
