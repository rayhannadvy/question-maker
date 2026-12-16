"use client";

import React, { useRef, useState } from "react";
import {
  BookmarkPlus,
  Download,
  FolderOpen,
  Trash2,
  Upload,
} from "lucide-react";
import type { ExamPaper, SavedTemplate } from "@/types/exam";
import { BUILT_IN_TEMPLATES } from "@/lib/presets";
import type { UiDictionary } from "@/lib/uiDictionary";
import { ModalDialog } from "./ModalDialog";

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  dict: UiDictionary;
  currentPaper: ExamPaper;
  customTemplates: SavedTemplate[];
  onSaveTemplate: (name: string, description: string) => void;
  onLoadTemplate: (paper: ExamPaper) => void;
  onDeleteTemplate: (id: string) => void;
  onImportPaperJson: (paper: ExamPaper) => void;
}

export function TemplatesModal({
  open,
  onClose,
  dict,
  currentPaper,
  customTemplates,
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
  onImportPaperJson,
}: TemplatesModalProps) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [importErr, setImportErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveTemplate(
      trimmed,
      desc.trim() ||
        `${currentPaper.header.subject} · Class ${currentPaper.header.classLevel} (${currentPaper.format})`
    );
    setName("");
    setDesc("");
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(currentPaper, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(currentPaper.header.subject || "exam-paper").replace(/\s+/g, "_")}.bdexam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    setImportErr(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}")) as ExamPaper;
        if (!parsed.header || !Array.isArray(parsed.questions)) {
          throw new Error("Invalid exam paper JSON file");
        }
        onImportPaperJson(parsed);
        onClose();
      } catch (err) {
        setImportErr(
          err instanceof Error ? err.message : "Could not read JSON file"
        );
      }
    };
    reader.readAsText(file);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={dict.templatesTitle}
      subtitle={dict.templatesSubtitle}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportJson(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
            >
              <Upload className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.importJson}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
            >
              <Download className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.exportJson}</span>
            </button>
          </div>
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
      <div className="space-y-6">
        {importErr && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#b91c1c]">
            {importErr}
          </div>
        )}

        {/* Save Current */}
        <div className="rounded-xl border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[#1a1917]">
            <BookmarkPlus className="h-4 w-4 text-[#76726a]" strokeWidth={1.5} />
            <span>{dict.saveCurrentAsTemplate}</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  e.preventDefault();
                  handleSave();
                }
              }}
              placeholder={dict.templateNamePlaceholder}
              className="h-9 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-sm text-[#1a1917] placeholder:text-[#76726a] focus:border-[#0e5a38] focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    e.preventDefault();
                    handleSave();
                  }
                }}
                placeholder={dict.noteOptionalPlaceholder}
                className="h-9 flex-1 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-sm text-[#1a1917] placeholder:text-[#76726a] focus:border-[#0e5a38] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim()}
                className="h-9 shrink-0 rounded-lg bg-[#0e5a38] px-4 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#0a462b] disabled:opacity-40"
              >
                {dict.save}
              </button>
            </div>
          </div>
        </div>

        {/* Saved Templates */}
        <div>
          <h2 className="mb-2.5 text-xs font-medium text-[#54514b]">
            {dict.savedTemplatesHeading}{" "}
            <span className="font-mono tabular-nums text-[#76726a]">
              ({customTemplates.length})
            </span>
          </h2>
          {customTemplates.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[rgba(26,25,23,0.16)] bg-[#f5f4f0] p-4 text-center text-xs text-[#76726a]">
              {dict.noSavedTemplates}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {customTemplates.map((tpl) => (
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
                        {tpl.paper.language} · {tpl.paper.format}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#54514b]">
                      {tpl.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadTemplate(tpl.paper);
                        onClose();
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
                      <span>{dict.load}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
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

        {/* Built-in Presets */}
        <div>
          <h2 className="mb-2.5 text-xs font-medium text-[#54514b]">
            {dict.builtInPresetsHeading}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BUILT_IN_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium text-[#1a1917]">
                      {tpl.name}
                    </h3>
                    <span className="shrink-0 font-mono text-[11px] text-[#76726a]">
                      {tpl.paper.language} · {tpl.paper.format}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#54514b]">
                    {tpl.description}
                  </p>
                </div>
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      onLoadTemplate(tpl.paper);
                      onClose();
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.14)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
                    <span>{dict.usePreset}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
