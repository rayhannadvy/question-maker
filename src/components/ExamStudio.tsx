"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  Download,
  Globe,
  User,
} from "lucide-react";
import type {
  ExamFormat,
  ExamHeader,
  ExamLanguage,
  ExamPaper,
  ExamQuestion,
  ImpositionMode,
  PaperStyle,
  SavedTemplate,
  SrijonshilQuestion,
  StimulusType,
} from "@/types/exam";
import type { ProfileTemplate, PublicUser, UserProfile } from "@/types/user";
import {
  PRESET_BANGLA_SRIJONSHIL,
  createEmptyMcq,
  createEmptyShortQuestion,
  createEmptySrijonshil,
  createEmptyWritten,
  createId,
} from "@/lib/presets";
import {
  getClassDisplay,
  getPaperStrings,
  getSubQuestionLabels,
} from "@/lib/i18n";
import { getUiDict, type UiLocale } from "@/lib/uiDictionary";
import { DirectPaperEditor } from "./DirectPaperEditor";
import { PageSetupModal } from "./PageSetupModal";
import { VoiceDictationModal } from "./VoiceDictationModal";
import { OcrModal } from "./OcrModal";
import { TemplatesModal } from "./TemplatesModal";
import { ExportModal } from "./ExportModal";
import { AuthModal } from "./AuthModal";
import { AccountModal } from "./AccountModal";
import { TeacherDashboard } from "./TeacherDashboard";
import { CreateQuestionWizard } from "./CreateQuestionWizard";

const STORAGE_DRAFT_KEY = "bd_exam_studio_draft_v1";
const STORAGE_TEMPLATES_KEY = "bd_exam_studio_templates_v1";
const STORAGE_GEMINI_KEY = "bd_exam_studio_gemini_key_v1";
const STORAGE_UI_LOCALE_KEY = "bd_exam_studio_ui_locale_v1";

function clonePaper(paper: ExamPaper): ExamPaper {
  return JSON.parse(JSON.stringify(paper)) as ExamPaper;
}

function createSkeletonQuestionsForFormat(
  format: ExamFormat,
  lang: ExamLanguage
): ExamQuestion[] {
  if (format === "mcq") {
    return [
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "standard"),
      createEmptyMcq(lang, "roman"),
      createEmptyMcq(lang, "standard"),
    ];
  }
  if (format === "written") {
    return [
      createEmptyWritten(lang),
      { ...createEmptyWritten(lang), hasOrOption: true },
    ];
  }
  return [
    createEmptySrijonshil(lang, "passage"),
    createEmptySrijonshil(lang, "poem"),
    createEmptyShortQuestion(lang),
  ];
}

export function ExamStudio() {
  const [paper, setPaper] = useState<ExamPaper>(() =>
    clonePaper(PRESET_BANGLA_SRIJONSHIL)
  );
  const [view, setView] = useState<"dashboard" | "wizard" | "editor">(
    "dashboard"
  );
  const [wizardProfileTplId, setWizardProfileTplId] = useState<
    string | undefined
  >(undefined);
  const [authInitialMode, setAuthInitialMode] = useState<"login" | "register">(
    "login"
  );
  const [uiLocale, setUiLocale] = useState<UiLocale>("en");
  const [hydrated, setHydrated] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    PRESET_BANGLA_SRIJONSHIL.questions[0]?.id ?? null
  );
  const [ocrTargetQuestionId, setOcrTargetQuestionId] = useState<string | null>(
    null
  );
  const [zoom, setZoom] = useState<number>(0.94);
  const [imposition, setImposition] = useState<ImpositionMode>("a4-portrait");

  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [customTemplates, setCustomTemplates] = useState<SavedTemplate[]>([]);
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dict = useMemo(() => getUiDict(uiLocale), [uiLocale]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Hydrate browser state + restore authenticated session
  useEffect(() => {
    let active = true;
    const frame = requestAnimationFrame(() => {
      try {
        const savedLocale = localStorage.getItem(STORAGE_UI_LOCALE_KEY);
        if (savedLocale === "bn" || savedLocale === "en") {
          setUiLocale(savedLocale);
        }
        const savedDraft = localStorage.getItem(STORAGE_DRAFT_KEY);
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft) as ExamPaper;
          if (parsed?.header && Array.isArray(parsed?.questions)) {
            setPaper(parsed);
            setSelectedQuestionId(parsed.questions[0]?.id ?? null);
          }
        }
        const savedTpls = localStorage.getItem(STORAGE_TEMPLATES_KEY);
        if (savedTpls) {
          setCustomTemplates(JSON.parse(savedTpls) as SavedTemplate[]);
        }
        const savedKey = localStorage.getItem(STORAGE_GEMINI_KEY);
        if (savedKey) {
          setGeminiApiKey(savedKey);
        }
      } catch {
        // Ignore corrupt localStorage
      } finally {
        setHydrated(true);
      }

      fetch("/api/auth/me")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { user?: PublicUser | null } | null) => {
          if (!active || !data?.user) return;
          const u = data.user;
          setUser(u);
          if (u.profile.uiLocale === "bn" || u.profile.uiLocale === "en") {
            setUiLocale(u.profile.uiLocale);
          }
          if (u.activeDraft) {
            setPaper(u.activeDraft);
            setSelectedQuestionId(u.activeDraft.questions[0]?.id ?? null);
          }
          if (u.customTemplates.length > 0) {
            setCustomTemplates(u.customTemplates);
          }
          setSyncState("saved");
        })
        .catch(() => undefined);
    });

    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  // Auto-save draft locally + debounced server sync when signed in
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(paper));
    } catch {
      // ignore
    }

    if (!user) return;
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      setSyncState("saving");
      fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "sync-draft", paper }),
      })
        .then((res) => {
          if (res.ok) setSyncState("saved");
        })
        .catch(() => setSyncState("idle"));
    }, 1100);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, [paper, hydrated, user]);

  const handleToggleUiLocale = (next: UiLocale) => {
    setUiLocale(next);
    try {
      localStorage.setItem(STORAGE_UI_LOCALE_KEY, next);
    } catch {
      // ignore
    }
    if (user) {
      fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uiLocale: next }),
      }).catch(() => undefined);
    }
  };

  const handleAuthenticated = (
    loggedInUser: PublicUser,
    isNewRegistration: boolean
  ) => {
    setUser(loggedInUser);
    if (loggedInUser.activeDraft) {
      setPaper(loggedInUser.activeDraft);
      setSelectedQuestionId(loggedInUser.activeDraft.questions[0]?.id ?? null);
    } else {
      const seeded: ExamPaper = {
        ...paper,
        header: {
          ...paper.header,
          institutionName:
            loggedInUser.profile.institutionName ||
            paper.header.institutionName,
          institutionAddress: loggedInUser.profile.institutionAddress,
          showBismillah: loggedInUser.profile.showBismillah,
          bismillahText: loggedInUser.profile.bismillahText,
          watermarkText: loggedInUser.profile.watermarkText,
        },
        updatedAt: new Date().toISOString(),
      };
      setPaper(seeded);
      fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "sync-draft", paper: seeded }),
      }).catch(() => undefined);
    }
    if (loggedInUser.customTemplates.length > 0) {
      setCustomTemplates(loggedInUser.customTemplates);
    }
    setSyncState("saved");
    setView("dashboard");
    showToast(
      isNewRegistration
        ? `Registered ${loggedInUser.profile.institutionName}`
        : `Signed in as ${loggedInUser.profile.fullName}`
    );
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setSyncState("idle");
    setAccountOpen(false);
    setView("dashboard");
    showToast("Signed out");
  };

  const handleWizardComplete = (createdPaper: ExamPaper) => {
    setPaper(createdPaper);
    setSelectedQuestionId(createdPaper.questions[0]?.id ?? null);
    setView("editor");

    if (user) {
      fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "save-paper",
          id: createdPaper.id,
          title: createdPaper.title,
          paper: createdPaper,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((d: { user?: PublicUser } | null) => {
          if (d?.user) setUser(d.user);
        })
        .catch(() => undefined);
    }
    showToast(`Created ${createdPaper.title}`);
  };

  const handleDeleteSavedPaperFromDashboard = (id: string) => {
    if (!user) return;
    fetch("/api/user/data", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "paper", id }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d: { user?: PublicUser } | null) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => undefined);
  };

  const handleApplyProfileHeader = (profile: UserProfile) => {
    setPaper((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        institutionName:
          profile.institutionName || prev.header.institutionName,
        institutionAddress: profile.institutionAddress,
        showBismillah: profile.showBismillah,
        bismillahText: profile.bismillahText || prev.header.bismillahText,
        watermarkText: profile.watermarkText,
      },
      updatedAt: new Date().toISOString(),
    }));
    showToast("Applied school profile header");
  };

  const handleApplyProfileTemplate = (tpl: ProfileTemplate) => {
    setPaper((prev) => ({
      ...prev,
      language: tpl.language,
      header: {
        ...prev.header,
        ...tpl.header,
      },
      style: { ...tpl.style },
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Applied profile template "${tpl.name}"`);
  };

  const handleSaveGeminiKey = (key: string) => {
    setGeminiApiKey(key);
    try {
      if (key.trim()) {
        localStorage.setItem(STORAGE_GEMINI_KEY, key.trim());
      } else {
        localStorage.removeItem(STORAGE_GEMINI_KEY);
      }
    } catch {
      // ignore
    }
  };

  const updateHeader = useCallback((patch: Partial<ExamHeader>) => {
    setPaper((prev) => ({
      ...prev,
      header: { ...prev.header, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const updateStyle = useCallback((patch: Partial<PaperStyle>) => {
    setPaper((prev) => ({
      ...prev,
      style: { ...prev.style, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const handleLanguageSwitch = (nextLang: ExamLanguage) => {
    if (nextLang === paper.language) return;
    setPaper((prev) => {
      const [l1, l2, l3, l4] = getSubQuestionLabels(nextLang);
      const nextQuestions = prev.questions.map((q) => {
        if (q.kind === "srijonshil") {
          const labels = [l1, l2, l3, l4];
          return {
            ...q,
            subQuestions: q.subQuestions.map((sq, idx) => ({
              ...sq,
              label: labels[idx] ?? sq.label,
            })) as SrijonshilQuestion["subQuestions"],
          };
        }
        return q;
      });
      return {
        ...prev,
        language: nextLang,
        header: {
          ...prev.header,
          showBismillah: nextLang === "ar" ? true : prev.header.showBismillah,
          bismillahText:
            nextLang === "ar"
              ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
              : prev.header.bismillahText,
          classLabel: getClassDisplay(prev.header.classLevel, nextLang),
        },
        questions: nextQuestions,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleFormatSwitch = (nextFormat: ExamFormat) => {
    if (nextFormat === paper.format) return;
    setPaper((prev) => {
      const hasMatching = prev.questions.some((q) =>
        nextFormat === "srijonshil"
          ? q.kind === "srijonshil" || q.kind === "short"
          : q.kind === nextFormat
      );
      if (hasMatching) {
        return {
          ...prev,
          format: nextFormat,
          updatedAt: new Date().toISOString(),
        };
      }
      const skeletonQs = createSkeletonQuestionsForFormat(
        nextFormat,
        prev.language
      );
      return {
        ...prev,
        format: nextFormat,
        questions: skeletonQs,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleUpdateQuestion = (id: string, updated: ExamQuestion) => {
    setPaper((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? updated : q)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleDeleteQuestion = (id: string) => {
    setPaper((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
      updatedAt: new Date().toISOString(),
    }));
    if (selectedQuestionId === id) {
      setSelectedQuestionId(null);
    }
  };

  const handleDuplicateQuestion = (id: string) => {
    setPaper((prev) => {
      const idx = prev.questions.findIndex((q) => q.id === id);
      if (idx === -1) return prev;
      const copy = JSON.parse(
        JSON.stringify(prev.questions[idx])
      ) as ExamQuestion;
      copy.id = createId("dup");
      const next = [...prev.questions];
      next.splice(idx + 1, 0, copy);
      setSelectedQuestionId(copy.id);
      return { ...prev, questions: next, updatedAt: new Date().toISOString() };
    });
  };

  const handleMoveQuestion = (fromIndex: number, toIndex: number) => {
    setPaper((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.questions.length ||
        toIndex >= prev.questions.length
      ) {
        return prev;
      }
      const next = [...prev.questions];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, questions: next, updatedAt: new Date().toISOString() };
    });
  };

  const addQuestion = (q: ExamQuestion) => {
    setPaper((prev) => ({
      ...prev,
      questions: [...prev.questions, q],
      updatedAt: new Date().toISOString(),
    }));
    setSelectedQuestionId(q.id);
    setTimeout(() => {
      document.getElementById(`q-input-${q.id}`)?.focus();
    }, 50);
  };

  const targetQuestion = useMemo(
    () => paper.questions.find((q) => q.id === selectedQuestionId) ?? null,
    [paper.questions, selectedQuestionId]
  );

  const handleVoiceInsert = ({
    text,
    destination,
  }: {
    text: string;
    destination:
      | "new-question"
      | "target-main"
      | "sub-0"
      | "sub-1"
      | "sub-2"
      | "sub-3";
  }) => {
    if (destination === "new-question" || !targetQuestion) {
      if (paper.format === "srijonshil") {
        const cq = createEmptySrijonshil(paper.language, "passage");
        cq.stimulusText = text;
        addQuestion(cq);
      } else if (paper.format === "mcq") {
        const mcq = createEmptyMcq(paper.language, "standard");
        mcq.stem = text;
        addQuestion(mcq);
      } else {
        const wr = createEmptyWritten(paper.language);
        wr.prompt = text;
        addQuestion(wr);
      }
      showToast("Added question from voice dictation");
      return;
    }

    const q = targetQuestion;
    if (q.kind === "srijonshil") {
      if (destination.startsWith("sub-")) {
        const subIdx = Number(destination.split("-")[1]);
        const nextSubs = [
          ...q.subQuestions,
        ] as SrijonshilQuestion["subQuestions"];
        nextSubs[subIdx] = {
          ...nextSubs[subIdx],
          text: nextSubs[subIdx].text
            ? `${nextSubs[subIdx].text} ${text}`
            : text,
        };
        handleUpdateQuestion(q.id, { ...q, subQuestions: nextSubs });
      } else {
        handleUpdateQuestion(q.id, {
          ...q,
          stimulusText: q.stimulusText ? `${q.stimulusText}\n${text}` : text,
        });
      }
    } else if (q.kind === "short") {
      handleUpdateQuestion(q.id, {
        ...q,
        text: q.text ? `${q.text} ${text}` : text,
      });
    } else if (q.kind === "mcq") {
      handleUpdateQuestion(q.id, {
        ...q,
        stem: q.stem ? `${q.stem} ${text}` : text,
      });
    } else {
      handleUpdateQuestion(q.id, {
        ...q,
        prompt: q.prompt ? `${q.prompt}\n${text}` : text,
      });
    }
    showToast("Inserted dictation into question");
  };

  const handleOcrInsert = (questions: ExamQuestion[]) => {
    setPaper((prev) => {
      if (ocrTargetQuestionId) {
        const idx = prev.questions.findIndex(
          (q) => q.id === ocrTargetQuestionId
        );
        if (idx >= 0) {
          const next = [...prev.questions];
          // Fill targeted question slot with first extracted question, insert any extras right after
          next.splice(idx, 1, ...questions);
          return {
            ...prev,
            questions: next,
            updatedAt: new Date().toISOString(),
          };
        }
      }
      const firstKind = questions[0]?.kind;
      const nextFormat: ExamFormat =
        firstKind === "mcq"
          ? "mcq"
          : firstKind === "written"
          ? "written"
          : firstKind === "srijonshil" || firstKind === "short"
          ? "srijonshil"
          : prev.format;
      return {
        ...prev,
        format: nextFormat,
        questions: [...prev.questions, ...questions],
        updatedAt: new Date().toISOString(),
      };
    });
    if (questions[0]) setSelectedQuestionId(questions[0].id);
    setOcrTargetQuestionId(null);
    showToast(
      `Inserted ${questions.length} question${questions.length === 1 ? "" : "s"} from OCR`
    );
  };

  const handleSaveTemplate = (name: string, description: string) => {
    const newTpl: SavedTemplate = {
      id: createId("tpl"),
      name,
      description,
      paper: clonePaper(paper),
      savedAt: new Date().toISOString(),
    };
    const next = [newTpl, ...customTemplates];
    setCustomTemplates(next);
    try {
      localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (user) {
      fetch("/api/user/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "save-custom-template",
          template: newTpl,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((d: { user?: PublicUser } | null) => {
          if (d?.user) setUser(d.user);
        })
        .catch(() => undefined);
    }
    showToast(`Saved template "${name}"`);
  };

  const handleDeleteTemplate = (id: string) => {
    const next = customTemplates.filter((t) => t.id !== id);
    setCustomTemplates(next);
    try {
      localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (user) {
      fetch("/api/user/data", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "custom-template", id }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((d: { user?: PublicUser } | null) => {
          if (d?.user) setUser(d.user);
        })
        .catch(() => undefined);
    }
  };

  const handleLoadTemplate = (tplPaper: ExamPaper) => {
    const cloned = clonePaper(tplPaper);
    setPaper(cloned);
    setSelectedQuestionId(cloned.questions[0]?.id ?? null);
    showToast(`Loaded ${cloned.header.subject || cloned.title}`);
  };

  const totalCalculatedMarks = useMemo(() => {
    return paper.questions.reduce((acc, q) => {
      if (q.kind === "srijonshil") {
        return acc + q.subQuestions.reduce((s, sq) => s + (sq.marks || 0), 0);
      }
      return acc + (q.marks || 0);
    }, 0);
  }, [paper.questions]);

  return (
    <>
      {view === "dashboard" && (
        <TeacherDashboard
          user={user}
          activePaper={paper}
          dict={dict}
          uiLocale={uiLocale}
          onToggleUiLocale={handleToggleUiLocale}
          onOpenAuth={(mode) => {
            setAuthInitialMode(mode);
            setAuthOpen(true);
          }}
          onOpenAccount={() => setAccountOpen(true)}
          onLogout={handleLogout}
          onStartCreateWizard={(profileTplId) => {
            setWizardProfileTplId(profileTplId);
            setView("wizard");
          }}
          onResumeEditor={() => setView("editor")}
          onOpenSavedPaper={(savedPaper) => {
            const cloned = clonePaper(savedPaper);
            setPaper(cloned);
            setSelectedQuestionId(cloned.questions[0]?.id ?? null);
            setView("editor");
          }}
          onDeleteSavedPaper={handleDeleteSavedPaperFromDashboard}
        />
      )}

      {view === "wizard" && (
        <CreateQuestionWizard
          user={user}
          initialProfileTemplateId={wizardProfileTplId}
          dict={dict}
          onCancel={() => setView("dashboard")}
          onComplete={handleWizardComplete}
        />
      )}

      {view === "editor" && (
        <div className="flex h-dvh flex-col overflow-hidden bg-[#eceae4] text-[#1a1917]">
          {/* Single-Row 56px Top Bar — Clean, Quiet, Zero Sidebar Clutter */}
          <header className="no-print flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-[rgba(26,25,23,0.09)] bg-white px-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setView("dashboard")}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">{dict.backToDashboard}</span>
              </button>

              <span
                aria-hidden="true"
                className="h-4 w-px bg-[rgba(26,25,23,0.12)]"
              />

              <span className="truncate text-sm font-medium text-[#1a1917]">
                <bdi>{paper.header.subject || dict.appName}</bdi>
              </span>

              <div className="hidden items-center gap-2 font-mono text-xs tabular-nums text-[#76726a] xl:flex">
                <span>
                  {dict.classShort} {paper.header.classLevel}
                </span>
                <span>·</span>
                <span>
                  {paper.questions.length} {dict.itemsUnit}
                </span>
                <span>·</span>
                <span>
                  {totalCalculatedMarks} {dict.marksUnit}
                </span>
                {user && (
                  <>
                    <span>·</span>
                    <span>
                      {syncState === "saving"
                        ? "Saving..."
                        : dict.syncedToAccount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Center: Paper Language & Format Switchers */}
            <div className="hidden items-center gap-2 lg:flex">
              <div
                className="inline-flex h-8 items-center rounded-lg bg-[#f0eee8] p-0.5"
                role="group"
                aria-label="Exam paper language"
              >
                {(
                  [
                    { code: "bn", label: "বাংলা" },
                    { code: "en", label: "English" },
                    { code: "ar", label: "العربية" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleLanguageSwitch(item.code)}
                    className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                      paper.language === item.code
                        ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                        : "text-[#54514b] hover:text-[#1a1917]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex h-8 items-center rounded-lg bg-[#f0eee8] p-0.5"
                role="group"
                aria-label="Exam format"
              >
                {(
                  [
                    { id: "srijonshil", label: dict.formatSrijonshil },
                    { id: "mcq", label: dict.formatMcq },
                    { id: "written", label: dict.formatWritten },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleFormatSwitch(fmt.id)}
                    className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                      paper.format === fmt.id
                        ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                        : "text-[#54514b] hover:text-[#1a1917]"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Templates, UI Locale, Account, Export */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTemplatesOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
              >
                <BookMarked
                  className="h-4 w-4 text-[#76726a]"
                  strokeWidth={1.5}
                />
                <span className="hidden sm:inline">{dict.templates}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleUiLocale(uiLocale === "en" ? "bn" : "en")
                }
                title="Switch interface language (English / বাংলা)"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] px-2 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
              >
                <Globe
                  className="h-3.5 w-3.5 text-[#76726a]"
                  strokeWidth={1.5}
                />
                <span>{uiLocale === "en" ? "বাংলা" : "EN"}</span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                >
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1a1917] font-mono text-[10px] font-medium text-white">
                    {user.profile.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden max-w-24 truncate md:inline">
                    {user.profile.fullName}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode("login");
                    setAuthOpen(true);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                >
                  <User
                    className="h-3.5 w-3.5 text-[#76726a]"
                    strokeWidth={1.5}
                  />
                  <span>{dict.signIn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0e5a38] px-3.5 text-xs font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-150 hover:bg-[#0a462b] active:scale-[0.98]"
              >
                <Download
                  className="h-4 w-4 text-white/90"
                  strokeWidth={1.5}
                />
                <span>{dict.export}</span>
              </button>
            </div>
          </header>

          {/* FULL-CANVAS DIRECT A4 PAPER EDITOR (NO SEPARATE SIDEBAR) */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <DirectPaperEditor
              paper={paper}
              dict={dict}
              zoom={zoom}
              onZoomChange={setZoom}
              previewImposition={imposition}
              onPreviewImpositionChange={setImposition}
              selectedQuestionId={selectedQuestionId}
              onSelectQuestion={setSelectedQuestionId}
              onUpdateHeader={updateHeader}
              onUpdateQuestion={handleUpdateQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onDuplicateQuestion={handleDuplicateQuestion}
              onMoveQuestion={handleMoveQuestion}
              onAddSrijonshil={(st: StimulusType) =>
                addQuestion(createEmptySrijonshil(paper.language, st))
              }
              onAddShortQuestion={() => {
                const sh = createEmptyShortQuestion(paper.language);
                const hasShort = paper.questions.some(
                  (q) => q.kind === "short"
                );
                if (!hasShort) {
                  sh.sectionTitle = getPaperStrings(
                    paper.language
                  ).shortSectionDefault;
                }
                addQuestion(sh);
              }}
              onAddMcq={(type) =>
                addQuestion(createEmptyMcq(paper.language, type))
              }
              onAddWritten={() =>
                addQuestion(createEmptyWritten(paper.language))
              }
              onOpenVoiceForQuestion={(qId) => {
                setSelectedQuestionId(qId);
                setVoiceOpen(true);
              }}
              onOpenOcrForQuestion={(qId) => {
                setSelectedQuestionId(qId);
                setOcrTargetQuestionId(qId);
                setOcrOpen(true);
              }}
              onToggleAnswerKey={() =>
                updateStyle({ showAnswerKey: !paper.style.showAnswerKey })
              }
              onOpenPageSetup={() => setPageSetupOpen(true)}
            />
          </div>

          <PageSetupModal
            open={pageSetupOpen}
            onClose={() => setPageSetupOpen(false)}
            paper={paper}
            dict={dict}
            onUpdateHeader={updateHeader}
            onUpdateStyle={updateStyle}
          />

          <VoiceDictationModal
            open={voiceOpen}
            onClose={() => setVoiceOpen(false)}
            dict={dict}
            language={paper.language}
            format={paper.format}
            targetQuestion={targetQuestion}
            geminiApiKey={geminiApiKey}
            onInsertText={handleVoiceInsert}
          />

          <OcrModal
            open={ocrOpen}
            onClose={() => {
              setOcrOpen(false);
              setOcrTargetQuestionId(null);
            }}
            dict={dict}
            language={paper.language}
            format={paper.format}
            geminiApiKey={geminiApiKey}
            onSaveGeminiApiKey={handleSaveGeminiKey}
            onInsertQuestions={handleOcrInsert}
          />

          <TemplatesModal
            open={templatesOpen}
            onClose={() => setTemplatesOpen(false)}
            dict={dict}
            currentPaper={paper}
            customTemplates={customTemplates}
            onSaveTemplate={handleSaveTemplate}
            onLoadTemplate={handleLoadTemplate}
            onDeleteTemplate={handleDeleteTemplate}
            onImportPaperJson={(imported) => {
              setPaper(imported);
              setSelectedQuestionId(imported.questions[0]?.id ?? null);
              showToast("Imported exam paper JSON");
            }}
          />

          <ExportModal
            open={exportOpen}
            onClose={() => setExportOpen(false)}
            dict={dict}
            paper={paper}
            imposition={imposition}
            onImpositionChange={setImposition}
          />
        </div>
      )}

      <AuthModal
        open={authOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthOpen(false)}
        dict={dict}
        onAuthenticated={handleAuthenticated}
      />

      {user && (
        <AccountModal
          open={accountOpen}
          onClose={() => setAccountOpen(false)}
          user={user}
          currentPaper={paper}
          dict={dict}
          onUserUpdated={setUser}
          onLogout={handleLogout}
          onApplyProfileHeader={handleApplyProfileHeader}
          onApplyProfileTemplate={handleApplyProfileTemplate}
          onOpenSavedPaper={(loadedPaper) => {
            const cloned = clonePaper(loadedPaper);
            setPaper(cloned);
            setSelectedQuestionId(cloned.questions[0]?.id ?? null);
            setView("editor");
            showToast(`Opened ${cloned.header.subject || cloned.title}`);
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          dir="ltr"
          className="no-print fixed bottom-4 end-4 z-50 rounded-lg border border-[rgba(255,255,255,0.1)] bg-[#1a1917] px-3.5 py-2 text-xs font-medium text-[#f5f4f0] shadow-[0_8px_24px_rgba(26,25,23,0.18)]"
        >
          <bdi>{toast}</bdi>
        </div>
      )}
    </>
  );
}
