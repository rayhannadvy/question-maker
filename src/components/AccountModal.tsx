"use client";

import React, { useState } from "react";
import {
  BookmarkPlus,
  Check,
  FolderOpen,
  LayoutTemplate,
  Loader2,
  LogOut,
  Save,
  Trash2,
  User,
} from "lucide-react";
import type { ExamPaper } from "@/types/exam";
import type { ProfileTemplate, PublicUser, UserProfile } from "@/types/user";
import type { UiDictionary } from "@/lib/uiDictionary";
import { createId } from "@/lib/presets";
import { ModalDialog } from "./ModalDialog";

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  user: PublicUser;
  currentPaper: ExamPaper;
  dict: UiDictionary;
  onUserUpdated: (user: PublicUser) => void;
  onLogout: () => void;
  onApplyProfileHeader: (profile: UserProfile) => void;
  onApplyProfileTemplate: (tpl: ProfileTemplate) => void;
  onOpenSavedPaper: (paper: ExamPaper) => void;
}

const inputCls =
  "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";

export function AccountModal({
  open,
  onClose,
  user,
  currentPaper,
  dict,
  onUserUpdated,
  onLogout,
  onApplyProfileHeader,
  onApplyProfileTemplate,
  onOpenSavedPaper,
}: AccountModalProps) {
  const [tab, setTab] = useState<"profile" | "profile-templates" | "papers">(
    "profile"
  );
  const [profileDraft, setProfileDraft] = useState<UserProfile>(user.profile);
  const [tplName, setTplName] = useState("");
  const [paperTitle, setPaperTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSaveProfile = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileDraft),
      });
      const data = (await res.json()) as { user?: PublicUser; error?: string };
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        setMessage("Profile saved");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProfileTemplate = async () => {
    const cleanName = tplName.trim();
    if (!cleanName) return;
    setBusy(true);
    setMessage(null);
    try {
      const tpl: ProfileTemplate = {
        id: createId("ptpl"),
        name: cleanName,
        language: currentPaper.language,
        header: {
          showBismillah: currentPaper.header.showBismillah,
          bismillahText: currentPaper.header.bismillahText,
          institutionName: currentPaper.header.institutionName,
          institutionAddress: currentPaper.header.institutionAddress,
          examName: currentPaper.header.examName,
          classLevel: currentPaper.header.classLevel,
          classLabel: currentPaper.header.classLabel,
          showWatermark: currentPaper.header.showWatermark,
          watermarkText: currentPaper.header.watermarkText,
        },
        style: { ...currentPaper.style },
        createdAt: new Date().toISOString(),
      };

      const res = await fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "save-profile-template", template: tpl }),
      });
      const data = (await res.json()) as { user?: PublicUser };
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        setTplName("");
        setMessage(`Saved profile template "${cleanName}"`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSavePaperToAccount = async () => {
    const title =
      paperTitle.trim() ||
      `${currentPaper.header.subject || "Exam"} — Class ${currentPaper.header.classLevel}`;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "save-paper",
          title,
          paper: currentPaper,
        }),
      });
      const data = (await res.json()) as { user?: PublicUser };
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        setPaperTitle("");
        setMessage(`Saved "${title}" to your account`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (
    kind: "paper" | "profile-template",
    id: string
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/user/data", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id }),
      });
      const data = (await res.json()) as { user?: PublicUser };
      if (res.ok && data.user) {
        onUserUpdated(data.user);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={dict.accountTitle}
      subtitle={`${user.profile.fullName} · ${user.email}`}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#b91c1c] transition-colors duration-150 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            <span>{dict.signOut}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg bg-[#1a1917] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-black"
          >
            {dict.done}
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Account Navigation Tabs */}
        <div className="inline-flex h-9 w-full items-center rounded-lg bg-[#f0eee8] p-0.5">
          <button
            type="button"
            onClick={() => {
              setTab("profile");
              setMessage(null);
            }}
            className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
              tab === "profile"
                ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                : "text-[#54514b]"
            }`}
          >
            <User className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
            <span>{dict.profileTab}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("profile-templates");
              setMessage(null);
            }}
            className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
              tab === "profile-templates"
                ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                : "text-[#54514b]"
            }`}
          >
            <LayoutTemplate
              className="h-3.5 w-3.5 text-[#76726a]"
              strokeWidth={1.5}
            />
            <span>
              {dict.profileTemplatesTab}{" "}
              <span className="font-mono text-[#76726a]">
                ({user.profileTemplates.length})
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("papers");
              setMessage(null);
            }}
            className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
              tab === "papers"
                ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                : "text-[#54514b]"
            }`}
          >
            <Save className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
            <span>
              {dict.savedPapersTab}{" "}
              <span className="font-mono text-[#76726a]">
                ({user.savedPapers.length})
              </span>
            </span>
          </button>
        </div>

        {message && (
          <div className="rounded-lg border border-[#0e5a38]/20 bg-[#0e5a38]/[0.06] px-3.5 py-2 text-xs text-[#0e5a38]">
            {message}
          </div>
        )}

        {/* TAB 1: PROFILE */}
        {tab === "profile" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.fullName}
                </label>
                <input
                  type="text"
                  value={profileDraft.fullName}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, fullName: e.target.value })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.designation}
                </label>
                <input
                  type="text"
                  value={profileDraft.designation}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      designation: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.institutionName}
                </label>
                <input
                  type="text"
                  value={profileDraft.institutionName}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      institutionName: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.addressOrEiin}
                </label>
                <input
                  type="text"
                  value={profileDraft.institutionAddress}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      institutionAddress: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.watermarkText}
                </label>
                <input
                  type="text"
                  value={profileDraft.watermarkText}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      watermarkText: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                  {dict.topInvocation}
                </label>
                <input
                  type="text"
                  value={profileDraft.bismillahText}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      bismillahText: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#1a1917]">
              <input
                type="checkbox"
                checked={profileDraft.showBismillah}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    showBismillah: e.target.checked,
                  })
                }
                className="h-3.5 w-3.5 accent-[#0e5a38]"
              />
              <span>{dict.bismillahLine}</span>
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveProfile}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                ) : (
                  <Check className="h-4 w-4" strokeWidth={1.5} />
                )}
                <span>{dict.saveProfile}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onApplyProfileHeader(profileDraft);
                  setMessage("Applied profile header to current paper");
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
              >
                <LayoutTemplate
                  className="h-4 w-4 text-[#76726a]"
                  strokeWidth={1.5}
                />
                <span>{dict.applyProfileHeader}</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PROFILE TEMPLATES */}
        {tab === "profile-templates" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-[#1a1917]">
                <BookmarkPlus
                  className="h-4 w-4 text-[#76726a]"
                  strokeWidth={1.5}
                />
                <span>{dict.newProfileTemplate}</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      e.preventDefault();
                      handleCreateProfileTemplate();
                    }
                  }}
                  placeholder={dict.profileTemplateName}
                  className={inputCls}
                />
                <button
                  type="button"
                  disabled={!tplName.trim() || busy}
                  onClick={handleCreateProfileTemplate}
                  className="h-9 shrink-0 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
                >
                  {dict.save}
                </button>
              </div>
            </div>

            {user.profileTemplates.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[rgba(26,25,23,0.16)] bg-[#f5f4f0] p-5 text-center text-xs text-[#76726a]">
                {dict.noProfileTemplates}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {user.profileTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-xl border border-[rgba(26,25,23,0.1)] bg-white p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-medium text-[#1a1917]">
                          <bdi>{tpl.name}</bdi>
                        </h3>
                        <span className="shrink-0 font-mono text-[11px] text-[#76726a]">
                          {tpl.language} · Class {tpl.header.classLevel}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#54514b]">
                        <bdi>{tpl.header.institutionName}</bdi>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#76726a]">
                        <bdi>{tpl.header.examName}</bdi>
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyProfileTemplate(tpl);
                          onClose();
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                      >
                        <LayoutTemplate
                          className="h-3.5 w-3.5 text-[#76726a]"
                          strokeWidth={1.5}
                        />
                        <span>{dict.applyHeader}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteItem("profile-template", tpl.id)}
                        aria-label={`Delete ${tpl.name}`}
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
        )}

        {/* TAB 3: SAVED PAPERS (DATA HOLD) */}
        {tab === "papers" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] p-4">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-[#1a1917]">
                <Save className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
                <span>{dict.saveCurrentPaperToAccount}</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={paperTitle}
                  onChange={(e) => setPaperTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                      e.preventDefault();
                      handleSavePaperToAccount();
                    }
                  }}
                  placeholder={dict.paperTitlePlaceholder}
                  className={inputCls}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSavePaperToAccount}
                  className="h-9 shrink-0 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
                >
                  {dict.save}
                </button>
              </div>
            </div>

            {user.savedPapers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[rgba(26,25,23,0.16)] bg-[#f5f4f0] p-5 text-center text-xs text-[#76726a]">
                {dict.savedPapersEmpty}
              </p>
            ) : (
              <div className="space-y-2">
                {user.savedPapers.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(26,25,23,0.1)] bg-white px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#1a1917]">
                        <bdi>{item.title}</bdi>
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-[#76726a]">
                        {item.paper.language} · {item.paper.format} ·{" "}
                        {item.paper.questions.length} {dict.itemsUnit} ·{" "}
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSavedPaper(item.paper);
                          onClose();
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                      >
                        <FolderOpen
                          className="h-3.5 w-3.5 text-[#76726a]"
                          strokeWidth={1.5}
                        />
                        <span>{dict.openPaper}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteItem("paper", item.id)}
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
        )}
      </div>
    </ModalDialog>
  );
}
