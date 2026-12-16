"use client";

import React, { useState } from "react";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import type { PublicUser } from "@/types/user";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  dict: UiDictionary;
  onAuthenticated: (user: PublicUser) => void;
}

const inputCls =
  "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";

export function AuthModal({
  open,
  onClose,
  dict,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [institutionAddress, setInstitutionAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
              institutionName,
              institutionAddress,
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

      onAuthenticated(data.user);
      setPassword("");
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
      onClose={onClose}
      title={mode === "login" ? dict.authLoginTitle : dict.authRegisterTitle}
      subtitle={dict.authSubtitle}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Mode Switcher */}
        <div className="inline-flex h-9 w-full items-center rounded-lg bg-[#f0eee8] p-0.5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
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
              setMode("register");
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

          <div>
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

          <div>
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
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={inputCls}
            />
          </div>

          {mode === "register" && (
            <div className="space-y-3 rounded-xl border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-3.5">
              <div className="text-xs font-medium text-[#54514b]">
                {dict.institutionHeaderHeading}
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
                  value={institutionName}
                  onChange={(e) => setInstitutionName(e.target.value)}
                  placeholder="School or Madrasah name"
                  className={inputCls}
                />
              </div>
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
                  placeholder="Dhaka, Bangladesh"
                  className={inputCls}
                />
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
