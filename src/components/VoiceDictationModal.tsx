"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Loader2, Mic, MicOff, RotateCcw, Square } from "lucide-react";
import type { ExamFormat, ExamLanguage, ExamQuestion } from "@/types/exam";
import { getDirection, getPaperStrings } from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface VoiceDictationModalProps {
  open: boolean;
  onClose: () => void;
  dict: UiDictionary;
  language: ExamLanguage;
  format: ExamFormat;
  targetQuestion: ExamQuestion | null;
  geminiApiKey: string;
  onInsertText: (payload: {
    text: string;
    destination: "new-question" | "target-main" | "sub-0" | "sub-1" | "sub-2" | "sub-3";
  }) => void;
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
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceDictationModal({
  open,
  onClose,
  dict,
  language,
  format,
  targetQuestion,
  geminiApiKey,
  onInsertText,
}: VoiceDictationModalProps) {
  const defaultSpeechLang = getPaperStrings(language).speechLangCode;
  const [speechLangOverride, setSpeechLangOverride] = useState<string | null>(null);
  const speechLang = speechLangOverride ?? defaultSpeechLang;

  const [mode, setMode] = useState<"web-speech" | "ai-audio">("web-speech");
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [destinationOverride, setDestinationOverride] = useState<
    "new-question" | "target-main" | "sub-0" | "sub-1" | "sub-2" | "sub-3" | null
  >(null);
  const destination =
    destinationOverride ?? (targetQuestion ? "target-main" : "new-question");

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAllCapture = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText("");
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleClose = () => {
    stopAllCapture();
    setDestinationOverride(null);
    setSpeechLangOverride(null);
    onClose();
  };

  const startWebSpeech = () => {
    setErrorMsg(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(
        "Web Speech API is unavailable in this browser. Switch to Audio recording mode or use Chrome or Edge."
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = speechLang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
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
        if (finalChunk) {
          setTranscript((prev) =>
            prev ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()
          );
        }
        setInterimText(interim);
      };

      rec.onerror = (event) => {
        if (event.error !== "aborted") {
          setErrorMsg(`Microphone error (${event.error}). Check browser permissions.`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimText("");
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not start voice dictation"
      );
    }
  };

  const stopWebSpeech = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText("");
  };

  const startAudioRecording = async () => {
    setErrorMsg(null);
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
        if (blob.size < 500) return;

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

          const data = (await res.json()) as {
            transcript?: string;
            error?: string;
          };
          if (!res.ok) {
            setErrorMsg(data.error || "Transcription failed");
          } else if (data.transcript) {
            setTranscript((prev) =>
              prev
                ? `${prev.trim()} ${data.transcript!.trim()}`
                : data.transcript!.trim()
            );
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Audio transcription failed"
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg("Microphone permission denied or no microphone available");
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

  const handleInsert = () => {
    const clean = `${transcript} ${interimText}`.trim();
    if (!clean) return;
    onInsertText({ text: clean, destination });
    setTranscript("");
    setInterimText("");
    handleClose();
  };

  const dir = getDirection(language);

  return (
    <ModalDialog
      open={open}
      onClose={handleClose}
      title={dict.voiceTitle}
      subtitle={dict.voiceSubtitle}
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              setTranscript("");
              setInterimText("");
              setErrorMsg(null);
            }}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#54514b] transition-colors duration-150 hover:bg-[#eae8e1] hover:text-[#1a1917]"
          >
            <RotateCcw className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span>{dict.clear}</span>
          </button>
          <button
            type="button"
            onClick={handleInsert}
            disabled={!transcript.trim() && !interimText.trim()}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
          >
            <Check className="h-4 w-4" strokeWidth={1.5} />
            <span>{dict.insertIntoPaper}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#54514b]">
              {dict.dictationEngine}
            </span>
            <div className="inline-flex h-9 w-full items-center rounded-lg bg-[#f0eee8] p-0.5">
              <button
                type="button"
                onClick={() => setMode("web-speech")}
                className={`h-8 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
                  mode === "web-speech"
                    ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                    : "text-[#54514b]"
                }`}
              >
                {dict.liveWebSpeech}
              </button>
              <button
                type="button"
                onClick={() => setMode("ai-audio")}
                className={`h-8 flex-1 rounded-[6px] text-xs font-medium transition-colors duration-150 ${
                  mode === "ai-audio"
                    ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                    : "text-[#54514b]"
                }`}
              >
                {dict.audioClipAi}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="voice-lang-select"
              className="mb-1.5 block text-xs font-medium text-[#54514b]"
            >
              {dict.spokenLanguage}
            </label>
            <select
              id="voice-lang-select"
              value={speechLang}
              onChange={(e) => setSpeechLangOverride(e.target.value)}
              className="h-9 w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-sm text-[#1a1917] focus:border-[#0e5a38] focus:outline-none"
            >
              <option value="bn-BD">Bangla (bn-BD)</option>
              <option value="en-US">English US (en-US)</option>
              <option value="en-GB">English UK (en-GB)</option>
              <option value="ar-SA">Arabic (ar-SA)</option>
            </select>
          </div>
        </div>

        {/* Mic Capture Box */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-6 text-center">
          {mode === "web-speech" ? (
            <>
              <button
                type="button"
                onClick={isListening ? stopWebSpeech : startWebSpeech}
                className={`inline-flex h-14 w-14 items-center justify-center rounded-full transition-colors duration-150 ${
                  isListening
                    ? "bg-[#b91c1c] text-white hover:bg-red-800"
                    : "bg-[#1a1917] text-white hover:bg-black"
                }`}
                aria-label={isListening ? "Stop dictation" : "Start dictation"}
              >
                {isListening ? (
                  <MicOff className="h-5 w-5" strokeWidth={1.5} />
                ) : (
                  <Mic className="h-5 w-5" strokeWidth={1.5} />
                )}
              </button>
              <div className="mt-3 flex items-center gap-2 text-sm font-medium text-[#1a1917]">
                {isListening ? (
                  <>
                    <span className="h-2 w-2 rounded-full bg-[#b91c1c]" />
                    <span>{dict.listening} ({speechLang})</span>
                  </>
                ) : (
                  <span>{dict.startDictation}</span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#76726a]">
                Uses browser Web Speech recognition with zero API setup
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={isTranscribing}
                onClick={isRecording ? stopAudioRecording : startAudioRecording}
                className={`inline-flex h-14 w-14 items-center justify-center rounded-full transition-colors duration-150 ${
                  isRecording
                    ? "bg-[#b91c1c] text-white hover:bg-red-800"
                    : "bg-[#1a1917] text-white hover:bg-black"
                } disabled:opacity-40`}
                aria-label={isRecording ? "Stop recording" : "Record audio"}
              >
                {isTranscribing ? (
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={1.5} />
                ) : isRecording ? (
                  <Square className="h-5 w-5" strokeWidth={1.5} />
                ) : (
                  <Mic className="h-5 w-5" strokeWidth={1.5} />
                )}
              </button>
              <div className="mt-3 font-mono text-sm font-medium tabular-nums text-[#1a1917]">
                {isTranscribing
                  ? "Transcribing audio clip"
                  : isRecording
                  ? `Recording · ${recordSeconds}s`
                  : "Record audio clip"}
              </div>
              <p className="mt-1 text-xs text-[#76726a]">
                Transcribes longer Bangla passages or Arabic via Gemini audio API
              </p>
            </>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#b91c1c]">
            {errorMsg}
          </div>
        )}

        <div>
          <label
            htmlFor="voice-transcript"
            className="mb-1.5 block text-xs font-medium text-[#54514b]"
          >
            {dict.transcriptLabel}
          </label>
          <textarea
            id="voice-transcript"
            rows={4}
            dir={dir}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={dict.transcriptPlaceholder}
            className="w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white p-3 text-sm text-[#1a1917] placeholder:text-[#76726a] focus:border-[#0e5a38] focus:outline-none"
          />
          {interimText && (
            <p
              dir={dir}
              className="mt-1.5 rounded-lg bg-[#f5f4f0] px-3 py-1.5 text-xs text-[#54514b]"
            >
              {interimText}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="voice-dest"
            className="mb-1.5 block text-xs font-medium text-[#54514b]"
          >
            {dict.insertDestination}
          </label>
          <select
            id="voice-dest"
            value={destination}
            onChange={(e) =>
              setDestinationOverride(e.target.value as typeof destination)
            }
            className="h-9 w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-sm text-[#1a1917] focus:border-[#0e5a38] focus:outline-none"
          >
            <option value="new-question">
              New {format} question
            </option>
            {targetQuestion && (
              <option value="target-main">
                Append to selected question
              </option>
            )}
            {targetQuestion?.kind === "srijonshil" && (
              <>
                <option value="sub-0">
                  Selected sub-question ({targetQuestion.subQuestions[0].label})
                </option>
                <option value="sub-1">
                  Selected sub-question ({targetQuestion.subQuestions[1].label})
                </option>
                <option value="sub-2">
                  Selected sub-question ({targetQuestion.subQuestions[2].label})
                </option>
                <option value="sub-3">
                  Selected sub-question ({targetQuestion.subQuestions[3].label})
                </option>
              </>
            )}
          </select>
        </div>
      </div>
    </ModalDialog>
  );
}
