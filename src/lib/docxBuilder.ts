import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertMillimetersToTwip,
} from "docx";
import type {
  ExamPaper,
  McqQuestion,
  ShortQuestion,
  SrijonshilQuestion,
  WrittenQuestion,
} from "@/types/exam";
import {
  getFormatBadge,
  getMcqOptionLabels,
  getNumberPunctuation,
  getPaperStrings,
  getRomanNumerals,
  localizeNumber,
} from "./i18n";

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
} as const;

const THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "222222" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "222222" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "222222" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "222222" },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "333333" },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "333333" },
} as const;

function getDocxFont(paper: ExamPaper): string {
  if (paper.language === "ar") {
    return paper.style.fontFamilyAr === "noto-naskh-arabic"
      ? "Noto Naskh Arabic"
      : "Amiri";
  }
  if (paper.language === "bn") {
    if (paper.style.fontFamilyBn === "hind-siliguri") return "Hind Siliguri";
    if (paper.style.fontFamilyBn === "noto-serif-bengali") {
      return "Noto Serif Bengali";
    }
    return "Kalpurush";
  }
  return "Times New Roman";
}

function makeRun(
  text: string,
  paper: ExamPaper,
  opts?: { bold?: boolean; italics?: boolean; sizePt?: number; underline?: boolean }
): TextRun {
  const font = getDocxFont(paper);
  const isRtl = paper.language === "ar";
  const basePt = (opts?.sizePt ?? 11.5) * paper.style.fontScale;
  return new TextRun({
    text,
    bold: opts?.bold,
    italics: opts?.italics,
    underline: opts?.underline ? {} : undefined,
    rightToLeft: isRtl,
    size: Math.round(basePt * 2), // half-points
    font: {
      name: font,
      cs: font,
      ascii: font,
      hAnsi: font,
    },
  });
}

function makeMarkRow(
  leftChildren: Paragraph[],
  markText: string,
  paper: ExamPaper
): Table {
  const isRtl = paper.language === "ar";
  const textCell = new TableCell({
    width: { size: 90, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    margins: { top: 20, bottom: 20, left: 0, right: 80 },
    children: leftChildren,
  });
  const markCell = new TableCell({
    width: { size: 10, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    margins: { top: 20, bottom: 20, left: 40, right: 0 },
    children: [
      new Paragraph({
        bidirectional: isRtl,
        alignment: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
        children: [makeRun(markText, paper, { bold: true })],
      }),
    ],
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    visuallyRightToLeft: isRtl,
    rows: [
      new TableRow({
        children: [textCell, markCell],
      }),
    ],
  });
}

function buildHeaderElements(paper: ExamPaper): Array<Paragraph | Table> {
  const isRtl = paper.language === "ar";
  const strings = getPaperStrings(paper.language);
  const formatBadge = getFormatBadge(paper.format, paper.language);
  const items: Array<Paragraph | Table> = [];

  if (paper.header.showBismillah && paper.header.bismillahText) {
    items.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [makeRun(paper.header.bismillahText, paper, { bold: true, sizePt: 12 })],
      })
    );
  }

  // Institution Name
  items.push(
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [makeRun(paper.header.institutionName, paper, { bold: true, sizePt: 16 })],
    })
  );

  if (paper.header.institutionAddress) {
    items.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [makeRun(paper.header.institutionAddress, paper, { sizePt: 10 })],
      })
    );
  }

  // Exam Name
  items.push(
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [makeRun(paper.header.examName, paper, { bold: true, sizePt: 13 })],
    })
  );

  // Class & Subject
  items.push(
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        makeRun(
          `${strings.classPrefix} ${paper.header.classLabel}   |   ${strings.subjectPrefix} ${paper.header.subject}${
            paper.header.paper ? ` (${paper.header.paper})` : ""
          }`,
          paper,
          { bold: true, sizePt: 11.5 }
        ),
      ],
    })
  );

  // Format Badge
  items.push(
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [makeRun(`[ ${formatBadge} ]`, paper, { bold: true, sizePt: 10.5 })],
    })
  );

  // Subject Code (3 boxes) + Optional Set Code row
  const codeBoxesTable = new Table({
    borders: THIN_BORDER,
    rows: [
      new TableRow({
        children: paper.header.subjectCode.map(
          (digit) =>
            new TableCell({
              width: { size: 360, type: WidthType.DXA },
              margins: { top: 40, bottom: 40, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [makeRun(digit.trim() || " ", paper, { bold: true, sizePt: 10.5 })],
                }),
              ],
            })
        ),
      }),
    ],
  });

  // Time, Subject Code & Full Marks bar
  items.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        ...NO_BORDER,
        bottom: { style: BorderStyle.SINGLE, size: 12, color: "111111" },
      },
      visuallyRightToLeft: isRtl,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { bottom: 80 },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                  children: [
                    makeRun(`${strings.timeLabel} ${paper.header.time}`, paper, {
                      bold: true,
                      sizePt: 11,
                    }),
                  ],
                }),
                ...(paper.header.setCode
                  ? [
                      new Paragraph({
                        bidirectional: isRtl,
                        alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
                        children: [
                          makeRun(`${strings.setLabel} ${paper.header.setCode}`, paper, {
                            bold: true,
                            sizePt: 10,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 32, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { bottom: 80 },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: AlignmentType.CENTER,
                  children: [
                    makeRun(strings.subjectCodeLabel, paper, {
                      bold: true,
                      sizePt: 9.5,
                    }),
                  ],
                }),
                codeBoxesTable,
              ],
            }),
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { bottom: 80 },
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  alignment: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
                  children: [
                    makeRun(`${strings.fullMarksLabel} ${paper.header.totalMarks}`, paper, {
                      bold: true,
                      sizePt: 11,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  if (paper.header.generalInstruction) {
    items.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { before: 100, after: 140 },
        children: [
          makeRun(paper.header.generalInstruction, paper, {
            italics: true,
            sizePt: 10,
          }),
        ],
      })
    );
  }

  return items;
}

function buildSectionBanner(
  title: string | undefined,
  instruction: string | undefined,
  paper: ExamPaper
): Paragraph[] {
  if (!title) return [];
  const isRtl = paper.language === "ar";
  const out: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl,
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 40 },
      children: [makeRun(title, paper, { bold: true, underline: true, sizePt: 12.5 })],
    }),
  ];
  if (instruction) {
    out.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [makeRun(instruction, paper, { italics: true, sizePt: 10 })],
      })
    );
  }
  return out;
}

function buildSrijonshilElements(
  q: SrijonshilQuestion,
  numIndex: number,
  paper: ExamPaper
): Array<Paragraph | Table> {
  const isRtl = paper.language === "ar";
  const num = localizeNumber(numIndex, paper.language);
  const punct = getNumberPunctuation(paper.language);
  const out: Array<Paragraph | Table> = [
    ...buildSectionBanner(q.sectionTitle, q.sectionInstruction, paper),
  ];

  if (q.stimulusType === "table" && q.stimulusTable) {
    out.push(
      new Paragraph({
        bidirectional: isRtl,
        spacing: { before: 80, after: 40 },
        children: [makeRun(`${num}${punct}`, paper, { bold: true })],
      })
    );
    out.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: THIN_BORDER,
        visuallyRightToLeft: isRtl,
        rows: [
          new TableRow({
            children: q.stimulusTable.headers.map(
              (h) =>
                new TableCell({
                  shading: { type: ShadingType.SOLID, color: "F3F3F3", fill: "F3F3F3" },
                  margins: { top: 60, bottom: 60, left: 80, right: 80 },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl,
                      alignment: AlignmentType.CENTER,
                      children: [makeRun(h, paper, { bold: true, sizePt: 10.5 })],
                    }),
                  ],
                })
            ),
          }),
          ...q.stimulusTable.rows.map(
            (row) =>
              new TableRow({
                children: row.map(
                  (cell) =>
                    new TableCell({
                      margins: { top: 50, bottom: 50, left: 80, right: 80 },
                      children: [
                        new Paragraph({
                          bidirectional: isRtl,
                          alignment: AlignmentType.CENTER,
                          children: [makeRun(cell, paper, { sizePt: 10.5 })],
                        }),
                      ],
                    })
                ),
              })
          ),
        ],
      })
    );
  } else if (q.stimulusType === "poem") {
    out.push(
      new Paragraph({
        bidirectional: isRtl,
        spacing: { before: 100, after: 40 },
        children: [makeRun(`${num}${punct}`, paper, { bold: true })],
      })
    );
    for (const line of q.stimulusText.split("\n")) {
      out.push(
        new Paragraph({
          bidirectional: isRtl,
          alignment: AlignmentType.CENTER,
          spacing: { after: 30 },
          children: [makeRun(line, paper, { italics: true })],
        })
      );
    }
  } else {
    const lines = q.stimulusText.split("\n");
    lines.forEach((line, idx) => {
      out.push(
        new Paragraph({
          bidirectional: isRtl,
          spacing: { before: idx === 0 ? 100 : 20, after: 40 },
          children:
            idx === 0
              ? [makeRun(`${num}${punct} `, paper, { bold: true }), makeRun(line, paper)]
              : [makeRun(line, paper)],
        })
      );
    });
  }

  for (const sq of q.subQuestions) {
    out.push(
      makeMarkRow(
        [
          new Paragraph({
            bidirectional: isRtl,
            indent: { left: convertMillimetersToTwip(6) },
            children: [
              makeRun(`(${sq.label}) `, paper, { bold: true }),
              makeRun(sq.text, paper),
            ],
          }),
        ],
        localizeNumber(sq.marks, paper.language),
        paper
      )
    );
  }

  out.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
  return out;
}

function buildShortElements(
  q: ShortQuestion,
  numIndex: number,
  paper: ExamPaper
): Array<Paragraph | Table> {
  const isRtl = paper.language === "ar";
  const num = localizeNumber(numIndex, paper.language);
  const punct = getNumberPunctuation(paper.language);
  const out: Array<Paragraph | Table> = [
    ...buildSectionBanner(q.sectionTitle, q.sectionInstruction, paper),
    makeMarkRow(
      [
        new Paragraph({
          bidirectional: isRtl,
          children: [makeRun(`${num}${punct} `, paper, { bold: true }), makeRun(q.text, paper)],
        }),
      ],
      localizeNumber(q.marks, paper.language),
      paper
    ),
  ];
  return out;
}

function buildMcqElements(
  q: McqQuestion,
  numIndex: number,
  paper: ExamPaper
): Array<Paragraph | Table> {
  const isRtl = paper.language === "ar";
  const num = localizeNumber(numIndex, paper.language);
  const optLabels = getMcqOptionLabels(paper.language);
  const romans = getRomanNumerals(paper.language);
  const out: Array<Paragraph | Table> = [];

  if (q.stimulusBox && q.stimulusBox.trim()) {
    if (q.stimulusHeading) {
      out.push(
        new Paragraph({
          bidirectional: isRtl,
          spacing: { before: 80, after: 30 },
          keepNext: true,
          children: [makeRun(q.stimulusHeading, paper, { bold: true, sizePt: 10 })],
        })
      );
    }
    out.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: THIN_BORDER,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                shading: { type: ShadingType.SOLID, color: "FAFAFA", fill: "FAFAFA" },
                margins: { top: 60, bottom: 60, left: 80, right: 80 },
                children: q.stimulusBox.split("\n").map(
                  (line) =>
                    new Paragraph({
                      bidirectional: isRtl,
                      children: [makeRun(line, paper, { sizePt: 10 })],
                    })
                ),
              }),
            ],
          }),
        ],
      })
    );
  }

  out.push(
    new Paragraph({
      bidirectional: isRtl,
      spacing: { before: 80, after: 30 },
      keepNext: true,
      children: [
        makeRun(`${num}. `, paper, { bold: true, sizePt: 10.5 }),
        makeRun(q.stem, paper, { bold: true, sizePt: 10.5 }),
      ],
    })
  );

  if (q.mcqType === "roman" && q.romanStatements) {
    q.romanStatements.forEach((st, idx) => {
      out.push(
        new Paragraph({
          bidirectional: isRtl,
          indent: { left: convertMillimetersToTwip(5) },
          spacing: { after: 20 },
          keepNext: true,
          children: [
            makeRun(`${romans[idx]} `, paper, { bold: true, sizePt: 10 }),
            makeRun(st, paper, { sizePt: 10 }),
          ],
        })
      );
    });
    if (q.romanPrompt) {
      out.push(
        new Paragraph({
          bidirectional: isRtl,
          indent: { left: convertMillimetersToTwip(5) },
          spacing: { after: 30 },
          keepNext: true,
          children: [makeRun(q.romanPrompt, paper, { bold: true, sizePt: 10 })],
        })
      );
    }
  }

  // 2x2 options table
  const optRun = (idx: number) => {
    const isCorrect = paper.style.showAnswerKey && q.correctIndex === idx;
    return [
      makeRun(`(${optLabels[idx]}) `, paper, { bold: true, sizePt: 10 }),
      makeRun(q.options[idx] || "", paper, {
        bold: isCorrect,
        underline: isCorrect,
        sizePt: 10,
      }),
    ];
  };

  out.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDER,
      visuallyRightToLeft: isRtl,
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: optRun(0),
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: optRun(1),
                }),
              ],
            }),
          ],
        }),
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: optRun(2),
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                new Paragraph({
                  bidirectional: isRtl,
                  children: optRun(3),
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  return out;
}

function buildWrittenElements(
  q: WrittenQuestion,
  numIndex: number,
  paper: ExamPaper
): Array<Paragraph | Table> {
  const isRtl = paper.language === "ar";
  const num = localizeNumber(numIndex, paper.language);
  const strings = getPaperStrings(paper.language);
  const out: Array<Paragraph | Table> = [
    ...buildSectionBanner(q.sectionTitle, q.sectionInstruction, paper),
  ];

  const promptParagraphs: Paragraph[] = q.prompt.split("\n").map((line, idx) =>
    new Paragraph({
      bidirectional: isRtl,
      spacing: { after: 30 },
      children:
        idx === 0
          ? [makeRun(`${num}। `, paper, { bold: true }), makeRun(line, paper)]
          : [makeRun(line, paper)],
    })
  );

  if (q.subItems && q.subItems.length > 0) {
    q.subItems.forEach((item, idx) => {
      promptParagraphs.push(
        new Paragraph({
          bidirectional: isRtl,
          indent: { left: convertMillimetersToTwip(6) },
          spacing: { after: 20 },
          children: [
            makeRun(`(${localizeNumber(idx + 1, paper.language)}) `, paper, {
              bold: true,
            }),
            makeRun(item, paper),
          ],
        })
      );
    });
  }

  if (q.hasOrOption && q.orPrompt) {
    promptParagraphs.push(
      new Paragraph({
        bidirectional: isRtl,
        alignment: AlignmentType.CENTER,
        spacing: { before: 60, after: 40 },
        children: [makeRun(strings.orWord, paper, { bold: true })],
      })
    );
    q.orPrompt.split("\n").forEach((line) => {
      promptParagraphs.push(
        new Paragraph({
          bidirectional: isRtl,
          spacing: { after: 30 },
          children: [makeRun(line, paper)],
        })
      );
    });
  }

  out.push(
    makeMarkRow(promptParagraphs, localizeNumber(q.marks, paper.language), paper)
  );
  out.push(new Paragraph({ spacing: { after: 80 }, children: [] }));
  return out;
}

export async function buildExamDocxBuffer(paper: ExamPaper): Promise<Buffer> {
  const marginTwip = convertMillimetersToTwip(paper.style.marginMm);
  const pageConfig = {
    size: {
      width: convertMillimetersToTwip(210),
      height: convertMillimetersToTwip(297),
    },
    margin: {
      top: marginTwip,
      right: marginTwip,
      bottom: marginTwip,
      left: marginTwip,
    },
  };

  const headerChildren = buildHeaderElements(paper);

  let qIdx = 0;
  let shIdx = 0;
  const bodyChildren: Array<Paragraph | Table> = [];

  for (const q of paper.questions) {
    if (q.kind === "srijonshil") {
      qIdx += 1;
      bodyChildren.push(...buildSrijonshilElements(q, qIdx, paper));
    } else if (q.kind === "short") {
      shIdx += 1;
      bodyChildren.push(...buildShortElements(q, shIdx, paper));
    } else if (q.kind === "mcq") {
      qIdx += 1;
      bodyChildren.push(...buildMcqElements(q, qIdx, paper));
    } else {
      qIdx += 1;
      bodyChildren.push(...buildWrittenElements(q, qIdx, paper));
    }
  }

  // For MCQ, use 2 sections: full-width header, then continuous 2-column question body
  const sections =
    paper.format === "mcq"
      ? [
          {
            properties: {
              page: pageConfig,
            },
            children: headerChildren,
          },
          {
            properties: {
              type: SectionType.CONTINUOUS,
              page: pageConfig,
              column: {
                count: 2,
                space: convertMillimetersToTwip(7),
                separate: true,
              },
            },
            children: bodyChildren,
          },
        ]
      : [
          {
            properties: {
              page: pageConfig,
            },
            children: [...headerChildren, ...bodyChildren],
          },
        ];

  const doc = new Document({
    creator: "BD Exam Paper Studio",
    title: paper.title || paper.header.subject,
    description: `${paper.header.institutionName} - ${paper.header.examName}`,
    sections,
  });

  return Packer.toBuffer(doc);
}
