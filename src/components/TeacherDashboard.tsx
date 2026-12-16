"use client";

import React from "react";
import {
  ArrowRight,
  Building2,
  FileText,
  FolderOpen,
  Globe,
  LayoutTemplate,
  LogOut,
  Plus,
  Settings2,
  Trash2,
  User,
} from "lucide-react";
import type { ExamPaper } from "@/types/exam";
import type { ProfileTemplate, PublicUser } from "@/types/user";
import type { UiDictionary, UiLocale } from "@/lib/uiDictionary";

interface TeacherDashboardProps {
  user: PublicUser | null;
  activePaper: ExamPaper;
  dict: UiDictionary;
  uiLocale: UiLocale;
  onToggleUiLocale: (next: UiLocale) => void;
  onOpenAuth: (mode: "login" | "register") => void;
  onOpenAccount: () => void;
  onLogout: () => void;
  onStartCreateWizard: (preselectedProfileTemplateId?: string) => void;
  onResumeEditor: () => void;
  onOpenSavedPaper: (paper: ExamPaper) => void;
  onDeleteSavedPaper: (id: string) => void;
}

export function TeacherDashboard({
  user,
  activePaper,
  dict,
  uiLocale,
  onToggleUiLocale,
  onOpenAuth,
  onOpenAccount,
  onLogout,
  onStartCreateWizard,
  onResumeEditor,
  onOpenSavedPaper,
  onDeleteSavedPaper,
}: TeacherDashboardProps) {
  const savedPapers = user?.savedPapers ?? [];
  const profileTemplates: ProfileTemplate[] = user?.profileTemplates ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-[#f5f4f0] text-[#1a1917]">
      {/* Single-Row 56px Top Navigation */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[rgba(26,25,23,0.09)] bg-white px-6">
        <div className="flex items-center gap-2.5">
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[#1a1917]"
          >
            <rect
              x="2.5"
              y="2"
              width="15"
              height="16"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <line
              x1="5.5"
              y1="6.5"
              x2="14.5"
              y2="6.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1="5.5"
              y1="10"
              x2="11.5"
              y2="10"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <rect
              x="12"
              y="12.5"
              width="2.5"
              height="2.5"
              rx="0.5"
              fill="#0e5a38"
            />
          </svg>
          <span className="text-[15px] font-medium text-[#1a1917]">
            {dict.appName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onToggleUiLocale(uiLocale === "en" ? "bn" : "en")
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
          >
            <Globe className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
            <span>{uiLocale === "en" ? "বাংলা" : "EN"}</span>
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1a1917] font-mono text-[10px] font-medium text-white">
                  {user.profile.fullName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-32 truncate sm:inline">
                  {user.profile.fullName}
                </span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title={dict.signOut}
                aria-label={dict.signOut}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#76726a] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="h-8 rounded-lg px-3 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
              >
                {dict.signIn}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0e5a38] px-3.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b]"
              >
                <span>{dict.registerTab}</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Fluid Content Container */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-8">
        {/* Top Desk Banner: School Identity + Primary CTA */}
        {user ? (
          <section className="flex flex-col justify-between gap-6 border-b border-[rgba(26,25,23,0.09)] pb-8 md:flex-row md:items-end">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#76726a]">
                <Building2 className="h-4 w-4" strokeWidth={1.5} />
                <span className="capitalize">
                  {user.profile.institutionType} · {user.profile.designation}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-medium tracking-tight text-[#1a1917] sm:text-[28px]">
                <bdi>{user.profile.institutionName}</bdi>
              </h1>
              <p className="mt-1 text-sm text-[#54514b]">
                <bdi>
                  {user.profile.institutionAddress || user.email}
                </bdi>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onResumeEditor}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-4 text-sm font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
              >
                <FileText className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                <span>{dict.resumeDraft}</span>
              </button>
              <button
                type="button"
                onClick={() => onStartCreateWizard()}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0e5a38] px-5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-150 hover:bg-[#0a462b] active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                <span>{dict.createNewQuestion}</span>
              </button>
            </div>
          </section>
        ) : (
          /* Guest Welcome State — Quiet Split */
          <section className="grid grid-cols-1 items-center gap-8 border-b border-[rgba(26,25,23,0.09)] pb-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h1 className="text-3xl font-medium leading-[1.15] tracking-[-0.02em] text-[#1a1917] sm:text-4xl">
                {dict.welcomeHeadline}
              </h1>
              <p className="mt-3 max-w-xl text-base text-[#54514b]">
                {dict.welcomeSubhead}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenAuth("register")}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0e5a38] px-5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-150 hover:bg-[#0a462b]"
                >
                  <User className="h-4 w-4" strokeWidth={1.5} />
                  <span>{dict.startFreeAccount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartCreateWizard()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-4 text-sm font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
                >
                  <Plus className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                  <span>{dict.createNewQuestion}</span>
                </button>
              </div>
            </div>

            {/* Quiet Real Miniature A4 Pressroom Card */}
            <div className="rounded-2xl border border-[rgba(26,25,23,0.1)] bg-[#eceae4] p-6">
              <div className="relative mx-auto max-w-xs rounded-sm border border-[rgba(26,25,23,0.12)] bg-white p-5 shadow-[0_8px_24px_rgba(26,25,23,0.08)]">
                <div className="border-b border-[#1a1917] pb-2.5 text-center">
                  <div className="text-sm font-semibold text-[#1a1917]">
                    ঢাকা রেসিডেনসিয়াল মডেল স্কুল অ্যান্ড কলেজ
                  </div>
                  <div className="mt-0.5 text-xs text-[#54514b]">
                    অর্ধবার্ষিক পরীক্ষা - ২০২৬ · দশম শ্রেণি
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#54514b]">
                    <span>সময়: ২ ঘণ্টা ৩০ মি.</span>
                    <span className="inline-flex border border-[#1a1917]">
                      <span className="border-r border-[#1a1917] px-1">১</span>
                      <span className="border-r border-[#1a1917] px-1">০</span>
                      <span className="px-1">১</span>
                    </span>
                    <span>পূর্ণমান: ৭০</span>
                  </div>
                </div>
                <div className="mt-3 space-y-2 text-[11px] text-[#54514b]">
                  <div className="flex justify-between">
                    <span>(ক) জ্ঞানমূলক প্রশ্ন</span>
                    <span className="font-mono font-medium text-[#1a1917]">১</span>
                  </div>
                  <div className="flex justify-between">
                    <span>(খ) অনুধাবনমূলক প্রশ্ন</span>
                    <span className="font-mono font-medium text-[#1a1917]">২</span>
                  </div>
                  <div className="flex justify-between">
                    <span>(গ) প্রয়োগমূলক প্রশ্ন</span>
                    <span className="font-mono font-medium text-[#1a1917]">৩</span>
                  </div>
                  <div className="flex justify-between">
                    <span>(ঘ) উচ্চতর দক্ষতা</span>
                    <span className="font-mono font-medium text-[#1a1917]">৪</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Compact Numeric Stat Cards (Signed-In Dashboard) */}
        {user && (
          <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[rgba(26,25,23,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#76726a]">
                {dict.savedPapersStat}
              </div>
              <div className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#1a1917]">
                {savedPapers.length}
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(26,25,23,0.09)] bg-white p-5">
              <div className="text-xs font-medium text-[#76726a]">
                {dict.profileTemplatesStat}
              </div>
              <div className="mt-2 font-mono text-3xl font-medium tabular-nums text-[#1a1917]">
                {profileTemplates.length}
              </div>
            </div>

            <div className="flex items-end justify-between rounded-xl border border-[rgba(26,25,23,0.09)] bg-white p-5">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#76726a]">
                  {dict.activeDraftStat}
                </div>
                <div className="mt-2 truncate text-base font-medium text-[#1a1917]">
                  <bdi>
                    {activePaper.header.subject || "Draft"} · {dict.classShort}{" "}
                    {activePaper.header.classLevel}
                  </bdi>
                </div>
                <div className="mt-0.5 font-mono text-xs tabular-nums text-[#76726a]">
                  {activePaper.questions.length} {dict.itemsUnit} ·{" "}
                  {activePaper.format}
                </div>
              </div>
              <button
                type="button"
                onClick={onResumeEditor}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#0e5a38] transition-colors duration-150 hover:bg-[#0e5a38]/[0.08]"
              >
                <span>{dict.openPaper}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </section>
        )}

        {/* Asymmetric Two-Column Workspace: Saved Papers (2fr) + School Profile Templates (1fr) */}
        <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
          {/* Saved Question Papers */}
          <div className="rounded-xl border border-[rgba(26,25,23,0.09)] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[rgba(26,25,23,0.08)] px-5 py-4">
              <h2 className="text-sm font-medium text-[#1a1917]">
                {dict.recentSavedPapers}
              </h2>
              <button
                type="button"
                onClick={() => onStartCreateWizard()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
              >
                <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
                <span>{dict.createNewQuestion}</span>
              </button>
            </div>

            {savedPapers.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] text-[#76726a]">
                  <FileText className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <p className="text-sm font-medium text-[#1a1917]">
                  {dict.savedPapersEmpty}
                </p>
                <p className="mt-1 max-w-sm text-xs text-[#76726a]">
                  {user
                    ? "Start a new question paper with your saved school header, or open your active draft in the editor."
                    : "Register your school account to store question papers and header templates permanently."}
                </p>
                <button
                  type="button"
                  onClick={() => onStartCreateWizard()}
                  className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b]"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                  <span>{dict.createNewQuestion}</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[rgba(26,25,23,0.07)]">
                {savedPapers.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-[#faf9f6]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#1a1917]">
                        <bdi>{item.title}</bdi>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums text-[#76726a]">
                        <span>
                          {dict.classShort} {item.paper.header.classLevel}
                        </span>
                        <span>·</span>
                        <span className="capitalize">{item.paper.format}</span>
                        <span>·</span>
                        <span>
                          {item.paper.questions.length} {dict.itemsUnit}
                        </span>
                        <span>·</span>
                        <span>
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSavedPaper(item.paper)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                      >
                        <FolderOpen
                          className="h-3.5 w-3.5 text-[#76726a]"
                          strokeWidth={1.5}
                        />
                        <span>{dict.openPaper}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSavedPaper(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#76726a] hover:bg-red-50 hover:text-[#b91c1c]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: School Profile Templates */}
          <div className="rounded-xl border border-[rgba(26,25,23,0.09)] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[rgba(26,25,23,0.08)] px-5 py-4">
              <h2 className="text-sm font-medium text-[#1a1917]">
                {dict.quickHeaderTemplates}
              </h2>
              {user && (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#54514b] hover:bg-[#f0eee8] hover:text-[#1a1917]"
                >
                  <Settings2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{dict.editSchoolProfile}</span>
                </button>
              )}
            </div>

            <div className="space-y-3 p-4">
              {profileTemplates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[rgba(26,25,23,0.15)] bg-[#f5f4f0] p-4 text-center text-xs text-[#76726a]">
                  {user ? dict.noProfileTemplates : "Sign in or register to store school header templates"}
                </div>
              ) : (
                profileTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-lg border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="truncate text-xs font-medium text-[#1a1917]">
                        <bdi>{tpl.name}</bdi>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-[#76726a]">
                        {tpl.language}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-xs text-[#54514b]">
                      <bdi>{tpl.header.institutionName}</bdi>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartCreateWizard(tpl.id)}
                      className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-md border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
                    >
                      <LayoutTemplate
                        className="h-3.5 w-3.5 text-[#76726a]"
                        strokeWidth={1.5}
                      />
                      <span>{dict.createNewQuestion}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
