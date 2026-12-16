"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  Mic,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  ExamPaper,
  ExamQuestion,
  McqQuestion,
  ShortQuestion,
  SrijonshilQuestion,
  StimulusType,
  WrittenCategory,
  WrittenQuestion,
} from "@/types/exam";
import {
  getDirection,
  getMcqOptionLabels,
  getRomanNumerals,
  localizeNumber,
} from "@/lib/i18n";
import type { UiDictionary } from "@/lib/uiDictionary";

interface QuestionListEditorProps {
  paper: ExamPaper;
  dict: UiDictionary;
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string) => void;
  onUpdateQuestion: (id: string, updated: ExamQuestion) => void;
  onDeleteQuestion: (id: string) => void;
  onDuplicateQuestion: (id: string) => void;
  onMoveQuestion: (fromIndex: number, toIndex: number) => void;
  onAddSrijonshil: (stimulusType: StimulusType) => void;
  onAddShortQuestion: () => void;
  onAddMcq: (mcqType: "standard" | "roman") => void;
  onAddWritten: () => void;
  onOpenVoiceForQuestion: (questionId: string) => void;
}

const inputCls =
  "w-full rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 py-2 text-sm text-[#1a1917] placeholder:text-[#76726a] transition-colors duration-150 focus:border-[#0e5a38] focus:outline-none";

const addBtnCls =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-2.5 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#f0eee8]";

export function QuestionListEditor({
  paper,
  dict,
  selectedQuestionId,
  onSelectQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onDuplicateQuestion,
  onMoveQuestion,
  onAddSrijonshil,
  onAddShortQuestion,
  onAddMcq,
  onAddWritten,
  onOpenVoiceForQuestion,
}: QuestionListEditorProps) {
  const dir = getDirection(paper.language);
  const optLabels = getMcqOptionLabels(paper.language);
  const romans = getRomanNumerals(paper.language);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [newSubItemText, setNewSubItemText] = useState<Record<string, string>>({});

  const indexedQuestions = paper.questions.reduce<
    Array<{ q: ExamQuestion; index: number; badgeLabel: string }>
  >((acc, q, index) => {
    const count =
      acc.filter((item) =>
        q.kind === "short" ? item.q.kind === "short" : item.q.kind !== "short"
      ).length + 1;
    const localized = localizeNumber(count, paper.language);
    const badgeLabel =
      q.kind === "short"
        ? `Short ${localized}`
        : q.kind === "srijonshil"
        ? `CQ ${localized}`
        : q.kind === "mcq"
        ? `MCQ ${localized}`
        : `Q ${localized}`;
    acc.push({ q, index, badgeLabel });
    return acc;
  }, []);

  return (
    <div className="space-y-3 pb-8">
      {/* Quiet Add Row */}
      <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-1 flex flex-wrap items-center gap-2 border-b border-[rgba(26,25,23,0.09)] bg-[#f5f4f0]/95 px-4 py-3 backdrop-blur-xs">
        {paper.format === "srijonshil" && (
          <>
            <button
              type="button"
              onClick={() => onAddSrijonshil("passage")}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.passageCq}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddSrijonshil("poem")}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.poemCq}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddSrijonshil("table")}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.tableCq}</span>
            </button>
            <button
              type="button"
              onClick={onAddShortQuestion}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.shortQuestion}</span>
            </button>
          </>
        )}

        {paper.format === "mcq" && (
          <>
            <button
              type="button"
              onClick={() => onAddMcq("standard")}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.standardMcq}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddMcq("roman")}
              className={addBtnCls}
            >
              <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
              <span>{dict.multiStatementMcq}</span>
            </button>
          </>
        )}

        {paper.format === "written" && (
          <button
            type="button"
            onClick={onAddWritten}
            className={addBtnCls}
          >
            <Plus className="h-3.5 w-3.5 text-[#76726a]" strokeWidth={1.5} />
            <span>{dict.addQuestion}</span>
          </button>
        )}
      </div>

      {paper.questions.length === 0 && (
        <div className="rounded-xl border border-dashed border-[rgba(26,25,23,0.18)] bg-white p-8 text-center text-sm text-[#54514b]">
          {dict.emptyQuestions}
        </div>
      )}

      {/* Question Cards */}
      {indexedQuestions.map(({ q, index, badgeLabel }) => {
        const isSelected = selectedQuestionId === q.id;

        return (
          <div
            key={q.id}
            id={`editor-q-${q.id}`}
            draggable
            onDragStart={() => setDragIndex(index)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverIndex !== index) setDragOverIndex(index);
            }}
            onDragLeave={() => setDragOverIndex(null)}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null && dragIndex !== index) {
                onMoveQuestion(dragIndex, index);
              }
              setDragIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setDragOverIndex(null);
            }}
            onClick={() => onSelectQuestion(q.id)}
            className={`rounded-xl border bg-white transition-colors duration-150 ${
              dragOverIndex === index
                ? "border-[#0e5a38] ring-2 ring-[#0e5a38]/20"
                : isSelected
                ? "border-[rgba(14,90,56,0.45)] shadow-[0_1px_3px_rgba(26,25,23,0.06)]"
                : "border-[rgba(26,25,23,0.09)] hover:border-[rgba(26,25,23,0.18)]"
            }`}
          >
            {/* Card Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[rgba(26,25,23,0.07)] px-3 py-2">
              <div className="flex items-center gap-2">
                <span
                  title="Drag to reorder"
                  className="cursor-grab text-[#76726a] hover:text-[#1a1917] active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" strokeWidth={1.5} />
                </span>
                <span
                  className={`font-mono text-xs font-medium tabular-nums ${
                    isSelected ? "text-[#0e5a38]" : "text-[#1a1917]"
                  }`}
                >
                  {badgeLabel}
                </span>
                {q.kind === "srijonshil" && (
                  <span className="text-xs text-[#76726a] capitalize">
                    · {q.stimulusType}
                  </span>
                )}
                {q.kind === "mcq" && q.mcqType === "roman" && (
                  <span className="font-mono text-xs text-[#76726a]">
                    · i, ii, iii
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenVoiceForQuestion(q.id);
                  }}
                  title="Dictate into this question"
                  aria-label="Dictate into this question"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#76726a] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
                >
                  <Mic className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveQuestion(index, index - 1);
                  }}
                  aria-label="Move up"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#76726a] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917] disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  disabled={index === paper.questions.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveQuestion(index, index + 1);
                  }}
                  aria-label="Move down"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#76726a] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917] disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateQuestion(q.id);
                  }}
                  aria-label="Duplicate"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#76726a] transition-colors duration-150 hover:bg-[#f0eee8] hover:text-[#1a1917]"
                >
                  <Copy className="h-4 w-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteQuestion(q.id);
                  }}
                  aria-label="Delete"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#76726a] transition-colors duration-150 hover:bg-red-50 hover:text-[#b91c1c]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Card Body */}
            <div className="space-y-3 p-4">
              {/* SRIJONSHIL EDITOR */}
              {q.kind === "srijonshil" && (() => {
                const cq = q as SrijonshilQuestion;
                return (
                  <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        dir={dir}
                        value={cq.sectionTitle ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion(cq.id, {
                            ...cq,
                            sectionTitle: e.target.value || undefined,
                          })
                        }
                        placeholder={dict.sectionHeadingOpt}
                        className={inputCls}
                      />
                      <div className="inline-flex h-9 items-center rounded-lg bg-[#f0eee8] p-0.5">
                        {(["passage", "poem", "table"] as StimulusType[]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                onUpdateQuestion(cq.id, {
                                  ...cq,
                                  stimulusType: st,
                                  stimulusTable:
                                    st === "table" && !cq.stimulusTable
                                      ? {
                                          headers: ["কলাম ১", "কলাম ২", "কলাম ৩"],
                                          rows: [
                                            ["", "", ""],
                                            ["", "", ""],
                                          ],
                                        }
                                      : cq.stimulusTable,
                                })
                              }
                              className={`h-8 flex-1 rounded-[6px] text-xs font-medium capitalize transition-colors duration-150 ${
                                cq.stimulusType === st
                                  ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                                  : "text-[#54514b] hover:text-[#1a1917]"
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {cq.stimulusType === "table" && cq.stimulusTable ? (
                      <div className="space-y-2 rounded-lg border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#54514b]">
                            {dict.tableStimulus}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const t = cq.stimulusTable!;
                                onUpdateQuestion(cq.id, {
                                  ...cq,
                                  stimulusTable: {
                                    headers: [...t.headers, `Col ${t.headers.length + 1}`],
                                    rows: t.rows.map((r) => [...r, ""]),
                                  },
                                });
                              }}
                              className="h-7 rounded-md border border-[rgba(26,25,23,0.12)] bg-white px-2 text-xs font-medium text-[#1a1917] hover:bg-[#eae8e1]"
                            >
                              + Col
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const t = cq.stimulusTable!;
                                onUpdateQuestion(cq.id, {
                                  ...cq,
                                  stimulusTable: {
                                    ...t,
                                    rows: [...t.rows, t.headers.map(() => "")],
                                  },
                                });
                              }}
                              className="h-7 rounded-md border border-[rgba(26,25,23,0.12)] bg-white px-2 text-xs font-medium text-[#1a1917] hover:bg-[#eae8e1]"
                            >
                              + Row
                            </button>
                          </div>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-xs">
                            <thead>
                              <tr>
                                {cq.stimulusTable.headers.map((h, colIdx) => (
                                  <th key={colIdx} className="p-0.5">
                                    <input
                                      type="text"
                                      dir={dir}
                                      value={h}
                                      onChange={(e) => {
                                        const headers = [...cq.stimulusTable!.headers];
                                        headers[colIdx] = e.target.value;
                                        onUpdateQuestion(cq.id, {
                                          ...cq,
                                          stimulusTable: {
                                            ...cq.stimulusTable!,
                                            headers,
                                          },
                                        });
                                      }}
                                      className="w-full rounded-md border border-[rgba(26,25,23,0.16)] bg-white px-2 py-1.5 font-medium"
                                    />
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {cq.stimulusTable.rows.map((row, rowIdx) => (
                                <tr key={rowIdx}>
                                  {row.map((cell, colIdx) => (
                                    <td key={colIdx} className="p-0.5">
                                      <input
                                        type="text"
                                        dir={dir}
                                        value={cell}
                                        onChange={(e) => {
                                          const rows = cq.stimulusTable!.rows.map((r) => [...r]);
                                          rows[rowIdx][colIdx] = e.target.value;
                                          onUpdateQuestion(cq.id, {
                                            ...cq,
                                            stimulusTable: {
                                              ...cq.stimulusTable!,
                                              rows,
                                            },
                                          });
                                        }}
                                        className="w-full rounded-md border border-[rgba(26,25,23,0.1)] bg-white px-2 py-1.5"
                                      />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#54514b]">
                          {cq.stimulusType === "poem"
                            ? dict.poemStanza
                            : dict.passageStimulus}
                        </label>
                        <textarea
                          rows={cq.stimulusType === "poem" ? 4 : 3}
                          dir={dir}
                          value={cq.stimulusText}
                          onChange={(e) =>
                            onUpdateQuestion(cq.id, {
                              ...cq,
                              stimulusText: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    )}

                    {/* Sub-questions ক খ গ ঘ */}
                    <div className="space-y-2">
                      {cq.subQuestions.map((sq, sIdx) => (
                        <div key={sq.id} className="flex items-start gap-2">
                          <span className="mt-2 w-7 shrink-0 text-center text-xs font-medium text-[#54514b]">
                            ({sq.label})
                          </span>
                          <textarea
                            rows={
                              sq.text.length > 95
                                ? 3
                                : sq.text.length > 48
                                ? 2
                                : 1
                            }
                            dir={dir}
                            value={sq.text}
                            onChange={(e) => {
                              const nextSubs = [...cq.subQuestions] as SrijonshilQuestion["subQuestions"];
                              nextSubs[sIdx] = { ...sq, text: e.target.value };
                              onUpdateQuestion(cq.id, { ...cq, subQuestions: nextSubs });
                            }}
                            placeholder={`Sub-question (${sq.label})`}
                            className={`${inputCls} resize-none`}
                          />
                          <input
                            type="number"
                            min={1}
                            max={20}
                            aria-label={`Marks for ${sq.label}`}
                            value={sq.marks}
                            onChange={(e) => {
                              const nextSubs = [...cq.subQuestions] as SrijonshilQuestion["subQuestions"];
                              nextSubs[sIdx] = {
                                ...sq,
                                marks: Number(e.target.value) || 1,
                              };
                              onUpdateQuestion(cq.id, { ...cq, subQuestions: nextSubs });
                            }}
                            className="h-9 w-12 shrink-0 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-1.5 text-center font-mono text-xs font-medium tabular-nums text-[#1a1917] focus:border-[#0e5a38] focus:bg-white focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}

              {/* SHORT QUESTION EDITOR */}
              {q.kind === "short" && (() => {
                const sh = q as ShortQuestion;
                return (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        dir={dir}
                        value={sh.sectionTitle ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion(sh.id, {
                            ...sh,
                            sectionTitle: e.target.value || undefined,
                          })
                        }
                        placeholder="Section title (optional)"
                        className={inputCls}
                      />
                      <input
                        type="text"
                        dir={dir}
                        value={sh.sectionInstruction ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion(sh.id, {
                            ...sh,
                            sectionInstruction: e.target.value || undefined,
                          })
                        }
                        placeholder="Section instruction (optional)"
                        className={inputCls}
                      />
                    </div>
                    <div className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        dir={dir}
                        value={sh.text}
                        onChange={(e) =>
                          onUpdateQuestion(sh.id, { ...sh, text: e.target.value })
                        }
                        className={inputCls}
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        aria-label="Question marks"
                        value={sh.marks}
                        onChange={(e) =>
                          onUpdateQuestion(sh.id, {
                            ...sh,
                            marks: Number(e.target.value) || 1,
                          })
                        }
                        className="h-9 w-12 shrink-0 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-1.5 text-center font-mono text-xs font-medium tabular-nums text-[#1a1917] focus:border-[#0e5a38] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })()}

              {/* MCQ EDITOR */}
              {q.kind === "mcq" && (() => {
                const mcq = q as McqQuestion;
                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex h-8 items-center rounded-lg bg-[#f0eee8] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuestion(mcq.id, { ...mcq, mcqType: "standard" })
                          }
                          className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                            mcq.mcqType === "standard"
                              ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                              : "text-[#54514b]"
                          }`}
                        >
                          {dict.standard}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuestion(mcq.id, {
                              ...mcq,
                              mcqType: "roman",
                              romanStatements: mcq.romanStatements ?? ["", "", ""],
                              romanPrompt: mcq.romanPrompt ?? "নিচের কোনটি সঠিক?",
                            })
                          }
                          className={`h-7 rounded-[6px] px-2.5 text-xs font-medium transition-colors duration-150 ${
                            mcq.mcqType === "roman"
                              ? "bg-white text-[#1a1917] shadow-[0_1px_2px_rgba(26,25,23,0.08)]"
                              : "text-[#54514b]"
                          }`}
                        >
                          {dict.multiStatement}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQuestion(mcq.id, {
                            ...mcq,
                            stimulusBox:
                              mcq.stimulusBox !== undefined ? undefined : "",
                            stimulusHeading:
                              mcq.stimulusBox !== undefined
                                ? undefined
                                : paper.language === "bn"
                                ? "নিচের উদ্দীপকটি পড়ে প্রশ্নগুলোর উত্তর দাও:"
                                : "Read the passage below and answer:",
                          })
                        }
                        className="text-xs font-medium text-[#54514b] hover:text-[#1a1917]"
                      >
                        {mcq.stimulusBox !== undefined
                          ? dict.removeStimulusBox
                          : dict.addStimulusBox}
                      </button>
                    </div>

                    {mcq.stimulusBox !== undefined && (
                      <div className="space-y-2 rounded-lg border border-[rgba(26,25,23,0.1)] bg-[#f5f4f0] p-3">
                        <input
                          type="text"
                          dir={dir}
                          value={mcq.stimulusHeading ?? ""}
                          onChange={(e) =>
                            onUpdateQuestion(mcq.id, {
                              ...mcq,
                              stimulusHeading: e.target.value,
                            })
                          }
                          placeholder="Stimulus heading"
                          className={inputCls}
                        />
                        <textarea
                          rows={2}
                          dir={dir}
                          value={mcq.stimulusBox}
                          onChange={(e) =>
                            onUpdateQuestion(mcq.id, {
                              ...mcq,
                              stimulusBox: e.target.value,
                            })
                          }
                          placeholder="Stimulus passage"
                          className={inputCls}
                        />
                      </div>
                    )}

                    <textarea
                      rows={2}
                      dir={dir}
                      value={mcq.stem}
                      onChange={(e) =>
                        onUpdateQuestion(mcq.id, { ...mcq, stem: e.target.value })
                      }
                      placeholder={dict.questionStem}
                      className={inputCls}
                    />

                    {mcq.mcqType === "roman" && mcq.romanStatements && (
                      <div className="space-y-2 rounded-lg border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-3">
                        {mcq.romanStatements.map((st, rIdx) => (
                          <div key={rIdx} className="flex items-center gap-2">
                            <span className="w-6 font-mono text-xs text-[#54514b]">
                              {romans[rIdx]}
                            </span>
                            <input
                              type="text"
                              dir={dir}
                              value={st}
                              onChange={(e) => {
                                const next = [...mcq.romanStatements!] as [
                                  string,
                                  string,
                                  string,
                                ];
                                next[rIdx] = e.target.value;
                                onUpdateQuestion(mcq.id, {
                                  ...mcq,
                                  romanStatements: next,
                                });
                              }}
                              placeholder={`Statement ${romans[rIdx]}`}
                              className={inputCls}
                            />
                          </div>
                        ))}
                        <input
                          type="text"
                          dir={dir}
                          value={mcq.romanPrompt ?? ""}
                          onChange={(e) =>
                            onUpdateQuestion(mcq.id, {
                              ...mcq,
                              romanPrompt: e.target.value,
                            })
                          }
                          placeholder="Prompt line"
                          className={inputCls}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {mcq.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`ans-${mcq.id}`}
                            checked={mcq.correctIndex === oIdx}
                            onChange={() =>
                              onUpdateQuestion(mcq.id, {
                                ...mcq,
                                correctIndex: oIdx,
                              })
                            }
                            title="Correct answer for teacher key"
                            className="h-3.5 w-3.5 accent-[#0e5a38]"
                          />
                          <span className="w-5 shrink-0 text-center text-xs font-medium text-[#54514b]">
                            ({optLabels[oIdx]})
                          </span>
                          <input
                            type="text"
                            dir={dir}
                            value={opt}
                            onChange={(e) => {
                              const next = [...mcq.options] as [
                                string,
                                string,
                                string,
                                string,
                              ];
                              next[oIdx] = e.target.value;
                              onUpdateQuestion(mcq.id, { ...mcq, options: next });
                            }}
                            placeholder={`Option ${optLabels[oIdx]}`}
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* WRITTEN EDITOR */}
              {q.kind === "written" && (() => {
                const wr = q as WrittenQuestion;
                const draftSub = newSubItemText[wr.id] ?? "";
                const addSubPoint = () => {
                  const trimmed = draftSub.trim();
                  if (!trimmed) return;
                  onUpdateQuestion(wr.id, {
                    ...wr,
                    subItems: [...(wr.subItems ?? []), trimmed],
                  });
                  setNewSubItemText((prev) => ({ ...prev, [wr.id]: "" }));
                };

                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <select
                        value={wr.category}
                        onChange={(e) =>
                          onUpdateQuestion(wr.id, {
                            ...wr,
                            category: e.target.value as WrittenCategory,
                          })
                        }
                        className={inputCls}
                      >
                        <option value="essay">Essay / প্রবন্ধ</option>
                        <option value="letter">Letter / পত্র</option>
                        <option value="summary">Summary / সারাংশ</option>
                        <option value="report">Report / প্রতিবেদন</option>
                        <option value="grammar">Grammar / ব্যাকরণ</option>
                        <option value="custom">Custom</option>
                      </select>
                      <input
                        type="text"
                        dir={dir}
                        value={wr.sectionTitle ?? ""}
                        onChange={(e) =>
                          onUpdateQuestion(wr.id, {
                            ...wr,
                            sectionTitle: e.target.value || undefined,
                          })
                        }
                        placeholder="Section heading"
                        className={inputCls}
                      />
                      <input
                        type="number"
                        min={1}
                        max={50}
                        aria-label="Question marks"
                        value={wr.marks}
                        onChange={(e) =>
                          onUpdateQuestion(wr.id, {
                            ...wr,
                            marks: Number(e.target.value) || 5,
                          })
                        }
                        className="h-9 w-14 rounded-lg border border-[rgba(26,25,23,0.12)] bg-[#f5f4f0] px-2 text-center font-mono text-xs font-medium tabular-nums text-[#1a1917] focus:border-[#0e5a38] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <textarea
                      rows={3}
                      dir={dir}
                      value={wr.prompt}
                      onChange={(e) =>
                        onUpdateQuestion(wr.id, { ...wr, prompt: e.target.value })
                      }
                      placeholder={dict.questionPrompt}
                      className={inputCls}
                    />

                    <div className="space-y-2 rounded-lg border border-[rgba(26,25,23,0.09)] bg-[#f5f4f0] p-3">
                      <span className="block text-xs font-medium text-[#54514b]">
                        {dict.outlineHints}
                      </span>
                      {(wr.subItems ?? []).map((sub, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <span className="font-mono text-xs tabular-nums text-[#76726a]">
                            ({localizeNumber(sIdx + 1, paper.language)})
                          </span>
                          <input
                            type="text"
                            dir={dir}
                            value={sub}
                            onChange={(e) => {
                              const next = [...(wr.subItems ?? [])];
                              next[sIdx] = e.target.value;
                              onUpdateQuestion(wr.id, { ...wr, subItems: next });
                            }}
                            className={inputCls}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = (wr.subItems ?? []).filter(
                                (_, i) => i !== sIdx
                              );
                              onUpdateQuestion(wr.id, { ...wr, subItems: next });
                            }}
                            aria-label="Remove hint"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#76726a] hover:bg-red-50 hover:text-[#b91c1c]"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          dir={dir}
                          value={draftSub}
                          onChange={(e) =>
                            setNewSubItemText((prev) => ({
                              ...prev,
                              [wr.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              if (e.nativeEvent.isComposing || e.keyCode === 229) {
                                return;
                              }
                              e.preventDefault();
                              addSubPoint();
                            }
                          }}
                          placeholder={dict.addHint}
                          className={inputCls}
                        />
                        <button
                          type="button"
                          onClick={addSubPoint}
                          className="h-9 shrink-0 rounded-lg border border-[rgba(26,25,23,0.12)] bg-white px-3 text-xs font-medium text-[#1a1917] transition-colors duration-150 hover:bg-[#eae8e1]"
                        >
                          {dict.add}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1a1917]">
                        <input
                          type="checkbox"
                          checked={wr.hasOrOption}
                          onChange={(e) =>
                            onUpdateQuestion(wr.id, {
                              ...wr,
                              hasOrOption: e.target.checked,
                            })
                          }
                          className="h-3.5 w-3.5 accent-[#0e5a38]"
                        />
                        {dict.includeOrOption}
                      </label>
                      {wr.hasOrOption && (
                        <textarea
                          rows={2}
                          dir={dir}
                          value={wr.orPrompt ?? ""}
                          onChange={(e) =>
                            onUpdateQuestion(wr.id, {
                              ...wr,
                              orPrompt: e.target.value,
                            })
                          }
                          placeholder={dict.alternativePrompt}
                          className={`${inputCls} mt-2`}
                        />
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
