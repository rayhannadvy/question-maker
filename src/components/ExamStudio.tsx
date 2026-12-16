"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  Camera,
  Download,
  Globe,
  Mic,
  RotateCcw,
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
  PRESET_ARABIC_MADRASAH,
  PRESET_BANGLA_MCQ,
  PRESET_BANGLA_SRIJONSHIL,
  PRESET_BANGLA_WRITTEN,
  PRESET_ENGLISH_WRITTEN,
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
import { HeaderEditor } from "./HeaderEditor";
import { QuestionListEditor } from "./QuestionListEditor";
import { PaperPreview } from "./PaperPreview";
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

export function ExamStudio() {
  const [paper, setPaper] = useState<ExamPaper>(() =>
    clonePaper(PRESET_BANGLA_SRIJONSHIL)
  );
  const [view, setView] = useState<"dashboard" | "wizard" | "editor">("dashboard");
  const [wizardProfileTplId, setWizardProfileTplId] = useState<
    string | undefined
  >(undefined);
  const [authInitialMode, setAuthInitialMode] = useState<"login" | "register">(
    "login"
  );
  const [uiLocale, setUiLocale] = useState<UiLocale>("en");
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<"questions" | "header">("questions");
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    PRESET_BANGLA_SRIJONSHIL.questions[0]?.id ?? null
  );
  const [zoom, setZoom] = useState<number>(0.78);
  const [imposition, setImposition] = useState<ImpositionMode>("a4-portrait");

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved">("idle");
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

  // Hydrate browser state + check active server session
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

      // Restore authenticated session & server-held data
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

  // Auto-save draft locally + debounced server sync when signed in (Data Hold)
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(paper));
    } catch {
      // Ignore storage quota errors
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
      // Seed draft header with the registered school's data immediately
      const seeded: ExamPaper = {
        ...paper,
        header: {
          ...paper.header,
          institutionName:
            loggedInUser.profile.institutionName || paper.header.institutionName,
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

  const handleWizardComplete = (createdPaper: ExamPaper) => {
    setPaper(createdPaper);
    setSelectedQuestionId(createdPaper.questions[0]?.id ?? null);
    setActiveTab("questions");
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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    setSyncState("idle");
    setAccountOpen(false);
    showToast("Signed out");
  };

  const handleApplyProfileHeader = (profile: UserProfile) => {
    setPaper((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        institutionName: profile.institutionName || prev.header.institutionName,
        institutionAddress: profile.institutionAddress,
        showBismillah: profile.showBismillah,
        bismillahText: profile.bismillahText || prev.header.bismillahText,
        watermarkText: profile.watermarkText,
      },
      updatedAt: new Date().toISOString(),
    }));
    showToast("Applied teacher profile header");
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
    showToast(
      nextLang === "ar"
        ? "Arabic RTL layout enabled"
        : nextLang === "bn"
        ? "Bangla paper active"
        : "English paper active"
    );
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
        return { ...prev, format: nextFormat, updatedAt: new Date().toISOString() };
      }

      const presetSource =
        nextFormat === "mcq"
          ? PRESET_BANGLA_MCQ
          : nextFormat === "written"
          ? prev.language === "en"
            ? PRESET_ENGLISH_WRITTEN
            : PRESET_BANGLA_WRITTEN
          : prev.language === "ar"
          ? PRESET_ARABIC_MADRASAH
          : PRESET_BANGLA_SRIJONSHIL;

      const freshQuestions = clonePaper(presetSource).questions.map((q) => ({
        ...q,
        id: createId("q"),
      }));

      return {
        ...prev,
        format: nextFormat,
        questions: freshQuestions,
        updatedAt: new Date().toISOString(),
      };
    });
    showToast(`Switched to ${nextFormat} format`);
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
      const copy = JSON.parse(JSON.stringify(prev.questions[idx])) as ExamQuestion;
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

  const handleSelectQuestionFromPreview = (id: string) => {
    setSelectedQuestionId(id);
    setActiveTab("questions");
    setTimeout(() => {
      document
        .getElementById(`editor-q-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  const addQuestion = (q: ExamQuestion) => {
    setPaper((prev) => ({
      ...prev,
      questions: [...prev.questions, q],
      updatedAt: new Date().toISOString(),
    }));
    setSelectedQuestionId(q.id);
    setActiveTab("questions");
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
    destination: "new-question" | "target-main" | "sub-0" | "sub-1" | "sub-2" | "sub-3";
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
        const nextSubs = [...q.subQuestions] as SrijonshilQuestion["subQuestions"];
        nextSubs[subIdx] = {
          ...nextSubs[subIdx],
          text: nextSubs[subIdx].text ? `${nextSubs[subIdx].text} ${text}` : text,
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
    showToast("Inserted dictation into selected question");
  };

  const handleOcrInsert = (questions: ExamQuestion[]) => {
    setPaper((prev) => {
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
    setActiveTab("questions");
    showToast(
      `Added ${questions.length} question${questions.length === 1 ? "" : "s"} from OCR`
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
        body: JSON.stringify({ type: "save-custom-template", template: newTpl }),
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
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f5f4f0] text-[#1a1917]">
      {/* Single-Row 56px Pressroom Header */}
      <header className="no-print flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-[rgba(26,25,23,0.09)] bg-white px-4">
        {/* Left: Back to Dashboard + Wordmark + Meta */}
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

          <div className="flex items-center gap-2">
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
            <span className="truncate text-[15px] font-medium text-[#1a1917]">
              {dict.appName}
            </span>
          </div>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-[rgba(26,25,23,0.12)] 2xl:block"
          />

          <div className="hidden items-center gap-2 font-mono text-xs tabular-nums text-[#76726a] 2xl:flex">
            <span>
              {dict.classShort} {paper.header.classLevel}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {paper.questions.length} {dict.itemsUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalCalculatedMarks} {dict.marksUnit}
            </span>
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

        {/* Right: Tools, UI Locale Switcher (EN/বাংলা), Account, Primary Export */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
          >
            <Mic className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span className="hidden xl:inline">{dict.voice}</span>
          </button>

          <button
            type="button"
            onClick={() => setOcrOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
          >
            <Camera className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span className="hidden xl:inline">{dict.scanOcr}</span>
          </button>

          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
          >
            <BookMarked className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span className="hidden xl:inline">{dict.templates}</span>
          </button>

          {/* Website Interface Language Toggle (EN / বাংলা) */}
          <button
            type="button"
            onClick={() =>
              handleToggleUiLocale(uiLocale === "en" ? "bn" : "en")
            }
            title="Switch interface language (English / বাংলা)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] px-2 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
          >
            <Globe className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
            <span>{uiLocale === "en" ? "বাংলা" : "EN"}</span>
          </button>

          {/* User Account / Auth Button */}
          {user ? (
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1a1917] font-mono text-[10px] font-medium text-white">
                {user.profile.fullName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-24 truncate sm:inline">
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
              <User className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.signIn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="ms-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0e5a38] px-3 text-xs font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-colors duration-150 hover:bg-[#0a462b] active:scale-[0.98]"
          >
            <Download className="h-4 w-4 text-white/90" strokeWidth={1.5} />
            <span>{dict.export}</span>
          </button>
        </div>
      </header>

      {/* Mobile Language & Format Bar */}
      <div className="no-print flex items-center justify-between gap-2 border-b border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] px-4 py-2 lg:hidden">
        <div className="inline-flex h-8 items-center rounded-lg bg-[#e8e6df] p-0.5">
          {(
            [
              { code: "bn", label: "বাংলা" },
              { code: "en", label: "EN" },
              { code: "ar", label: "العربية" },
            ] as const
          ).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => handleLanguageSwitch(item.code)}
              className={`h-7 rounded-[6px] px-2 text-xs font-medium transition-colors duration-150 ${
                paper.language === item.code
                  ? "bg-white text-[#1a1917]"
                  : "text-[#54514b]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="inline-flex h-8 items-center rounded-lg bg-[#e8e6df] p-0.5">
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
              className={`h-7 rounded-[6px] px-2 text-xs font-medium transition-colors duration-150 ${
                paper.format === fmt.id
                  ? "bg-white text-[#1a1917]"
                  : "text-[#54514b]"
              }`}
            >
              {fmt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split-Pane Desk */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[440px_1fr] xl:grid-cols-[480px_1fr]">
        {/* Left Pane: Calm Typesetting Inspector */}
        <aside className="no-print flex min-h-0 flex-col border-e border-[rgba(26,25,23,0.09)] bg-[#f5f4f0]">
          {/* Sub-navigation tabs */}
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] px-4">
            <div className="flex h-full items-center gap-5" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "questions"}
                onClick={() => setActiveTab("questions")}
                className={`relative flex h-full items-center gap-2 text-sm font-medium transition-colors duration-150 ${
                  activeTab === "questions"
                    ? "text-[#1a1917]"
                    : "text-[#76726a] hover:text-[#1a1917]"
                }`}
              >
                <span>{dict.questionsTab}</span>
                <span className="font-mono text-xs tabular-nums text-[#76726a]">
                  {paper.questions.length}
                </span>
                {activeTab === "questions" && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0e5a38]" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "header"}
                onClick={() => setActiveTab("header")}
                className={`relative flex h-full items-center text-sm font-medium transition-colors duration-150 ${
                  activeTab === "header"
                    ? "text-[#1a1917]"
                    : "text-[#76726a] hover:text-[#1a1917]"
                }`}
              >
                <span>{dict.headerStyleTab}</span>
                {activeTab === "header" && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0e5a38]" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {user && (
                <span className="hidden font-mono text-[11px] text-[#76726a] sm:inline">
                  {syncState === "saving" ? "Saving..." : dict.syncedToAccount}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  const fresh = clonePaper(PRESET_BANGLA_SRIJONSHIL);
                  setPaper(fresh);
                  setSelectedQuestionId(fresh.questions[0]?.id ?? null);
                  showToast("Reset to default Bangla Srijonshil paper");
                }}
                className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#76726a] transition-colors duration-150 hover:bg-[#e8e6df] hover:text-[#1a1917]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{dict.reset}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "header" ? (
              <HeaderEditor
                paper={paper}
                dict={dict}
                onUpdateHeader={updateHeader}
                onUpdateStyle={updateStyle}
              />
            ) : (
              <QuestionListEditor
                paper={paper}
                dict={dict}
                selectedQuestionId={selectedQuestionId}
                onSelectQuestion={setSelectedQuestionId}
                onUpdateQuestion={handleUpdateQuestion}
                onDeleteQuestion={handleDeleteQuestion}
                onDuplicateQuestion={handleDuplicateQuestion}
                onMoveQuestion={handleMoveQuestion}
                onAddSrijonshil={(st: StimulusType) =>
                  addQuestion(createEmptySrijonshil(paper.language, st))
                }
                onAddShortQuestion={() => {
                  const sh = createEmptyShortQuestion(paper.language);
                  const hasShort = paper.questions.some((q) => q.kind === "short");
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
                onAddWritten={() => addQuestion(createEmptyWritten(paper.language))}
                onOpenVoiceForQuestion={(qId) => {
                  setSelectedQuestionId(qId);
                  setVoiceOpen(true);
                }}
              />
            )}
          </div>
        </aside>

        {/* Right Pane: Drafting Pasteboard & Live A4 Sheet */}
        <div className="min-h-0 overflow-hidden">
          <PaperPreview
            paper={paper}
            dict={dict}
            zoom={zoom}
            onZoomChange={setZoom}
            previewImposition={imposition}
            onPreviewImpositionChange={setImposition}
            selectedQuestionId={selectedQuestionId}
            onSelectQuestion={handleSelectQuestionFromPreview}
            onUpdateHeader={updateHeader}
            onToggleAnswerKey={() =>
              updateStyle({ showAnswerKey: !paper.style.showAnswerKey })
            }
          />
        </div>
      </div>

      {/* Modals */}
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
        onClose={() => setOcrOpen(false)}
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
