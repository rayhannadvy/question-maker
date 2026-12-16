"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Loader2,
  Mic,
  MicOff,
  Square,
  X,
} from "lucide-react";
import type { ExamLanguage, ExamQuestion } from "@/types/exam";
import {
  getMcqOptionLabels,
  getPaperStrings,
  getRomanNumerals,
} from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";

export interface VoiceStep {
  key: string;
  label: string;
  filled: boolean;
}

export function getVoiceStepsForQuestion(
  q: ExamQuestion,
  language: ExamLanguage
): VoiceStep[] {
  const strings = getPaperStrings(language);
  const optLabels = getMcqOptionLabels(language);
  const romans = getRomanNumerals(language);

  if (q.kind === "srijonshil") {
    const steps: VoiceStep[] = [];
    if (q.stimulusType !== "table") {
      steps.push({
        key: "stimulus",
        label:
          q.stimulusType === "poem"
            ? language === "bn"
              ? "কবিতা"
              : language === "ar"
              ? "الأبيات"
              : "Poem"
            : language === "bn"
            ? "উদ্দীপক"
            : language === "ar"
            ? "النص"
            : "Passage",
        filled: q.stimulusText.trim().length > 0,
      });
    }
    q.subQuestions.forEach((sq, idx) => {
      steps.push({
        key: `sub-${idx}`,
        label: `(${sq.label})`,
        filled: sq.text.trim().length > 0,
      });
    });
    return steps;
  }

  if (q.kind === "mcq") {
    const steps: VoiceStep[] = [];
    if (q.stimulusBox !== undefined) {
      steps.push({
        key: "stimulusBox",
        label:
          language === "bn"
            ? "উদ্দীপক"
            : language === "ar"
            ? "النص"
            : "Stem box",
        filled: q.stimulusBox.trim().length > 0,
      });
    }
    steps.push({
      key: "stem",
      label:
        language === "bn"
          ? "প্রশ্ন"
          : language === "ar"
          ? "السؤال"
          : "Question",
      filled: q.stem.trim().length > 0,
    });
    if (q.mcqType === "roman" && q.romanStatements) {
      q.romanStatements.forEach((st, idx) => {
        steps.push({
          key: `roman-${idx}`,
          label: romans[idx],
          filled: st.trim().length > 0,
        });
      });
    }
    q.options.forEach((opt, idx) => {
      steps.push({
        key: `opt-${idx}`,
        label: `(${optLabels[idx]})`,
        filled: opt.trim().length > 0,
      });
    });
    return steps;
  }

  if (q.kind === "short") {
    return [
      {
        key: "text",
        label:
          language === "bn"
            ? "প্রশ্ন"
            : language === "ar"
            ? "السؤال"
            : "Question",
        filled: q.text.trim().length > 0,
      },
    ];
  }

  const writtenSteps: VoiceStep[] = [
    {
      key: "prompt",
      label:
        language === "bn"
          ? "প্রশ্ন"
          : language === "ar"
          ? "السؤال"
          : "Question",
      filled: q.prompt.trim().length > 0,
    },
  ];
  if (q.hasOrOption) {
    writtenSteps.push({
      key: "orPrompt",
      label: strings.orWord,
      filled: (q.orPrompt ?? "").trim().length > 0,
    });
  }
  return writtenSteps;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface InlineQuestionVoiceBarProps {
  question: ExamQuestion;
  language: ExamLanguage;
  dict: UiDictionary;
  geminiApiKey: string;
  activeFieldKey: string;
  onChangeFieldKey: (fieldKey: string) => void;
  onInterimTextChange: (text: string) => void;
  onAppendTextToField: (fieldKey: string, text: string) => void;
  onClose: () => void;
}

export function InlineQuestionVoiceBar({
  question,
  language,
  dict,
  geminiApiKey,
  activeFieldKey,
  onChangeFieldKey,
  onInterimTextChange,
  onAppendTextToField,
  onClose,
}: InlineQuestionVoiceBarProps) {
  const steps = useMemo(
    () => getVoiceStepsForQuestion(question, language),
    [question, language]
  );

  const speechLang = getPaperStrings(language).speechLangCode;
  const [engine, setEngine] = useState<"web-speech" | "ai-audio">("web-speech");
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wantListeningRef = useRef(true);
  const mountedRef = useRef(true);
  const activeFieldKeyRef = useRef(activeFieldKey);
  const interimRef = useRef("");
  const onAppendRef = useRef(onAppendTextToField);
  const onInterimRef = useRef(onInterimTextChange);
  const launchRecognitionRef = useRef<((fieldKey: string) => void) | null>(
    null
  );

  useEffect(() => {
    activeFieldKeyRef.current = activeFieldKey;
  }, [activeFieldKey]);

  useEffect(() => {
    onAppendRef.current = onAppendTextToField;
  }, [onAppendTextToField]);

  useEffect(() => {
    onInterimRef.current = onInterimTextChange;
  }, [onInterimTextChange]);

  const flushPendingInterim = useCallback((fieldKey: string) => {
    const pending = interimRef.current.trim();
    if (pending) {
      onAppendRef.current(fieldKey, pending);
      interimRef.current = "";
      onInterimRef.current("");
    }
  }, []);

  const stopWebSpeechInternal = useCallback((abort = false) => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    if (rec) {
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        if (abort) {
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
  }, []);

  const launchRecognitionForField = useCallback(
    (targetFieldKey: string) => {
      if (!mountedRef.current) return;
      const win = window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!SpeechRec) {
        wantListeningRef.current = false;
        setEngine("ai-audio");
        setErrorMsg(
          "Live browser speech is unavailable here — switched to AI Audio Clip."
        );
        return;
      }

      stopWebSpeechInternal(true);

      try {
        const rec = new SpeechRec();
        rec.lang = speechLang;
        rec.continuous = true;
        rec.interimResults = true;
        const boundField = targetFieldKey;

        rec.onstart = () => {
          if (!mountedRef.current) return;
          setErrorMsg(null);
          setIsListening(true);
        };

        rec.onresult = (event) => {
          if (!mountedRef.current) return;
          let finalChunk = "";
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i][0]?.transcript ?? "";
            if (event.results[i].isFinal) {
              finalChunk += piece + " ";
            } else {
              interim += piece;
            }
          }
          if (finalChunk.trim()) {
            onAppendRef.current(boundField, finalChunk.trim());
          }
          interimRef.current = interim;
          onInterimRef.current(interim);
        };

        rec.onerror = (event) => {
          if (!mountedRef.current) return;
          if (event.error === "aborted") return;
          if (event.error === "no-speech") {
            // Normal silence pause; onend will silently restart if still listening
            return;
          }
          wantListeningRef.current = false;
          setIsListening(false);
          interimRef.current = "";
          onInterimRef.current("");
          if (
            event.error === "not-allowed" ||
            event.error === "service-not-allowed"
          ) {
            setErrorMsg("Microphone permission blocked. Allow mic access in browser.");
          } else {
            setErrorMsg(`Mic error (${event.error}). Try again or switch to AI Clip.`);
          }
        };

        rec.onend = () => {
          if (!mountedRef.current) return;
          if (recognitionRef.current !== rec) return;
          recognitionRef.current = null;
          if (wantListeningRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (mountedRef.current && wantListeningRef.current) {
                launchRecognitionRef.current?.(activeFieldKeyRef.current);
              }
            }, 140);
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch (err) {
        wantListeningRef.current = false;
        setIsListening(false);
        setErrorMsg(
          err instanceof Error ? err.message : "Could not start voice dictation"
        );
      }
    },
    [speechLang, stopWebSpeechInternal]
  );

  useEffect(() => {
    launchRecognitionRef.current = launchRecognitionForField;
  }, [launchRecognitionForField]);

  // Auto-start live Web Speech immediately when Voice mode opens on this question
  useEffect(() => {
    mountedRef.current = true;
    wantListeningRef.current = true;
    const frame = requestAnimationFrame(() => {
      if (mountedRef.current && engine === "web-speech") {
        launchRecognitionForField(activeFieldKeyRef.current);
      }
    });

    return () => {
      mountedRef.current = false;
      wantListeningRef.current = false;
      cancelAnimationFrame(frame);
      stopWebSpeechInternal(true);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      if (timerRef.current) clearInterval(timerRef.current);
      interimRef.current = "";
      onInterimRef.current("");
    };
  }, [engine, launchRecognitionForField, stopWebSpeechInternal]);

  // If the user switches activeFieldKey externally (e.g., clicking a different textarea inside this question), rebind the live mic seamlessly
  const prevFieldRef = useRef(activeFieldKey);
  useEffect(() => {
    if (prevFieldRef.current !== activeFieldKey) {
      const prevField = prevFieldRef.current;
      prevFieldRef.current = activeFieldKey;
      flushPendingInterim(prevField);
      if (engine === "web-speech" && wantListeningRef.current) {
        stopWebSpeechInternal(true);
        restartTimerRef.current = setTimeout(() => {
          if (mountedRef.current && wantListeningRef.current) {
            launchRecognitionForField(activeFieldKey);
          }
        }, 70);
      }
    }
  }, [
    activeFieldKey,
    engine,
    flushPendingInterim,
    launchRecognitionForField,
    stopWebSpeechInternal,
  ]);

  const toggleLiveMic = () => {
    setErrorMsg(null);
    if (wantListeningRef.current || isListening) {
      flushPendingInterim(activeFieldKey);
      wantListeningRef.current = false;
      stopWebSpeechInternal(false);
      setIsListening(false);
    } else {
      wantListeningRef.current = true;
      launchRecognitionForField(activeFieldKey);
    }
  };

  const startAudioRecording = async () => {
    setErrorMsg(null);
    const boundField = activeFieldKey;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      setRecordSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        setIsRecording(false);

        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400 || !mountedRef.current) return;

        setIsTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ""));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(geminiApiKey ? { "x-gemini-api-key": geminiApiKey } : {}),
            },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              language,
            }),
          });

          const rawText = await res.text();
          let data: { transcript?: string; error?: string } = {};
          try {
            data = JSON.parse(rawText);
          } catch {
            data = {
              error: `Server returned status ${res.status}: ${rawText.slice(0, 120)}`,
            };
          }

          if (!mountedRef.current) return;
          if (!res.ok) {
            setErrorMsg(data.error || "Audio transcription failed");
          } else if (data.transcript?.trim()) {
            onAppendRef.current(boundField, data.transcript.trim());
          }
        } catch (err) {
          if (mountedRef.current) {
            setErrorMsg(
              err instanceof Error ? err.message : "Audio transcription failed"
            );
          }
        } finally {
          if (mountedRef.current) setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg("Microphone permission denied or no mic found.");
    }
  };

  const stopAudioRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === activeFieldKey)
  );
  const currentStep = steps[currentIdx] ?? steps[0];
  const nextStep = steps[currentIdx + 1] ?? null;

  const handleSelectStep = (key: string) => {
    if (key === activeFieldKey) return;
    onChangeFieldKey(key);
  };

  const handleNextOrDone = () => {
    flushPendingInterim(activeFieldKey);
    if (nextStep) {
      onChangeFieldKey(nextStep.key);
    } else {
      wantListeningRef.current = false;
      stopWebSpeechInternal(true);
      onClose();
    }
  };

  const handleCloseClick = () => {
    flushPendingInterim(activeFieldKey);
    wantListeningRef.current = false;
    stopWebSpeechInternal(true);
    stopAudioRecording();
    onClose();
  };

  return (
    <div
      dir="ltr"
      onClick={(e) => e.stopPropagation()}
      className="no-print mb-2 rounded-lg border border-[#0e5a38]/35 bg-[#f5f4f0] p-2 font-sans text-xs shadow-[0_2px_8px_rgba(14,90,56,0.08)]"
    >
      {/* Top row: Mic status + engine toggle + Done */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          {engine === "web-speech" ? (
            <button
              type="button"
              onClick={toggleLiveMic}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors duration-150 ${
                isListening
                  ? "bg-[#b91c1c] text-white hover:bg-red-800"
                  : "bg-[#1a1917] text-white hover:bg-black"
              }`}
            >
              {isListening ? (
                <>
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  <MicOff className="h-3 w-3" strokeWidth={1.75} />
                  <span>
                    {dict.voiceListeningTo}: {currentStep?.label}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-3 w-3" strokeWidth={1.75} />
                  <span>
                    {dict.voicePaused}: {currentStep?.label}
                  </span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={isTranscribing}
              onClick={isRecording ? stopAudioRecording : startAudioRecording}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors duration-150 disabled:opacity-50 ${
                isRecording
                  ? "bg-[#b91c1c] text-white hover:bg-red-800"
                  : "bg-[#1a1917] text-white hover:bg-black"
              }`}
            >
              {isTranscribing ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.75} />
                  <span>Transcribing…</span>
                </>
              ) : isRecording ? (
                <>
                  <Square className="h-2.5 w-2.5 fill-current" strokeWidth={1.75} />
                  <span className="font-mono tabular-nums">
                    {recordSeconds}s · {currentStep?.label}
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-3 w-3" strokeWidth={1.75} />
                  <span>Record: {currentStep?.label}</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <div className="inline-flex h-6 items-center rounded-md bg-[#e8e6df] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                stopAudioRecording();
                setErrorMsg(null);
                setEngine("web-speech");
                wantListeningRef.current = true;
              }}
              className={`h-5 rounded px-1.5 font-medium transition-colors ${
                engine === "web-speech"
                  ? "bg-white text-[#1a1917]"
                  : "text-[#54514b]"
              }`}
            >
              Live
            </button>
            <button
              type="button"
              onClick={() => {
                wantListeningRef.current = false;
                stopWebSpeechInternal(true);
                setIsListening(false);
                setErrorMsg(null);
                setEngine("ai-audio");
              }}
              className={`h-5 rounded px-1.5 font-medium transition-colors ${
                engine === "ai-audio"
                  ? "bg-white text-[#1a1917]"
                  : "text-[#54514b]"
              }`}
            >
              AI Clip
            </button>
          </div>

          <button
            type="button"
            onClick={handleCloseClick}
            aria-label="Close voice dictation"
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#76726a] hover:bg-[#e8e6df] hover:text-[#1a1917]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Step-by-step field pills + Next -> button */}
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {steps.map((step) => {
            const isActive = step.key === currentStep?.key;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => handleSelectStep(step.key)}
                className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[11px] transition-colors duration-150 ${
                  isActive
                    ? "bg-[#0e5a38] font-semibold text-white"
                    : step.filled
                    ? "border border-[#0e5a38]/30 bg-white font-medium text-[#0e5a38] hover:bg-[#0e5a38]/[0.06]"
                    : "border border-[rgba(26,25,23,0.12)] bg-white text-[#54514b] hover:border-[#0e5a38]/40 hover:text-[#1a1917]"
                }`}
              >
                {step.filled && !isActive && (
                  <Check className="h-2.5 w-2.5" strokeWidth={2.2} />
                )}
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleNextOrDone}
          className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-white transition-colors duration-150 ${
            nextStep
              ? "bg-[#1a1917] hover:bg-black"
              : "bg-[#0e5a38] hover:bg-[#0a462b]"
          }`}
        >
          {nextStep ? (
            <>
              <span>
                {dict.nextField}: {nextStep.label}
              </span>
              <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
            </>
          ) : (
            <>
              <Check className="h-3 w-3" strokeWidth={2} />
              <span>{dict.finishVoice}</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="mt-1.5 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-[#b91c1c]">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
