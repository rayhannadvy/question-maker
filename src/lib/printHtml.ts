import type {
  ExamPaper,
  ExamQuestion,
  McqQuestion,
  ShortQuestion,
  SrijonshilQuestion,
  WrittenQuestion,
} from "@/types/exam";
import {
  getDirection,
  getFormatBadge,
  getMcqOptionLabels,
  getNumberPunctuation,
  getPaperStrings,
  getRomanNumerals,
  localizeNumber,
} from "./i18n";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nl2br(text: string): string {
  return escapeHtml(text).replace(/\n/g, "<br />");
}

function getFontStack(paper: ExamPaper): string {
  if (paper.language === "ar") {
    return paper.style.fontFamilyAr === "noto-naskh-arabic"
      ? "'Noto Naskh Arabic', 'Amiri', 'Traditional Arabic', serif"
      : "'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', serif";
  }
  if (paper.language === "bn") {
    if (paper.style.fontFamilyBn === "hind-siliguri") {
      return "'Hind Siliguri', 'Noto Serif Bengali', 'Kalpurush', sans-serif";
    }
    if (paper.style.fontFamilyBn === "noto-serif-bengali") {
      return "'Noto Serif Bengali', 'Kalpurush', 'SolaimanLipi', serif";
    }
    return "'Kalpurush', 'Noto Serif Bengali', 'SolaimanLipi', serif";
  }
  return "'Crimson Pro', 'Times New Roman', Georgia, serif";
}

function renderSrijonshil(
  q: SrijonshilQuestion,
  index: number,
  paper: ExamPaper
): string {
  const num = localizeNumber(index, paper.language);
  const punct = getNumberPunctuation(paper.language);
  const sectionHtml = q.sectionTitle
    ? `<div class="section-banner">
        <div class="section-title">${escapeHtml(q.sectionTitle)}</div>
        ${q.sectionInstruction ? `<div class="section-inst">${escapeHtml(q.sectionInstruction)}</div>` : ""}
      </div>`
    : "";

  let stimulusHtml = "";
  if (q.stimulusType === "poem") {
    stimulusHtml = `<div class="stimulus-poem">${nl2br(q.stimulusText)}</div>`;
  } else if (q.stimulusType === "table" && q.stimulusTable) {
    const ths = q.stimulusTable.headers
      .map((h) => `<th>${escapeHtml(h)}</th>`)
      .join("");
    const trs = q.stimulusTable.rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
      )
      .join("");
    stimulusHtml = `
      <div class="stimulus-table-wrap">
        <table class="stimulus-table">
          <thead><tr>${ths}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>
    `;
  } else {
    stimulusHtml = `<div class="stimulus-passage">${nl2br(q.stimulusText)}</div>`;
  }

  const subsHtml = q.subQuestions
    .map((sq) => {
      const m = localizeNumber(sq.marks, paper.language);
      return `
        <div class="sub-q-row">
          <div class="sub-q-main">
            <span class="sub-q-label">(${escapeHtml(sq.label)})</span>
            <span class="sub-q-text">${nl2br(sq.text)}</span>
          </div>
          <div class="q-mark">${m}</div>
        </div>
      `;
    })
    .join("");

  return `
    ${sectionHtml}
    <article class="question-block srijonshil-block">
      <div class="cq-stem-row">
        <span class="q-num">${num}${punct}</span>
        <div class="cq-stimulus-body">${stimulusHtml}</div>
      </div>
      <div class="sub-q-list">${subsHtml}</div>
    </article>
  `;
}

function renderShortQuestion(
  q: ShortQuestion,
  index: number,
  paper: ExamPaper
): string {
  const num = localizeNumber(index, paper.language);
  const punct = getNumberPunctuation(paper.language);
  const m = localizeNumber(q.marks, paper.language);
  const sectionHtml = q.sectionTitle
    ? `<div class="section-banner">
        <div class="section-title">${escapeHtml(q.sectionTitle)}</div>
        ${q.sectionInstruction ? `<div class="section-inst">${escapeHtml(q.sectionInstruction)}</div>` : ""}
      </div>`
    : "";

  return `
    ${sectionHtml}
    <article class="question-block short-block">
      <div class="sub-q-row">
        <div class="sub-q-main">
          <span class="q-num">${num}${punct}</span>
          <span class="sub-q-text">${nl2br(q.text)}</span>
        </div>
        <div class="q-mark">${m}</div>
      </div>
    </article>
  `;
}

function renderMcq(q: McqQuestion, index: number, paper: ExamPaper): string {
  const num = localizeNumber(index, paper.language);
  const optLabels = getMcqOptionLabels(paper.language);
  const romans = getRomanNumerals(paper.language);

  const stimulusHtml =
    q.stimulusBox && q.stimulusBox.trim().length > 0
      ? `<div class="mcq-stimulus-wrap">
          ${q.stimulusHeading ? `<div class="mcq-stimulus-heading">${escapeHtml(q.stimulusHeading)}</div>` : ""}
          <div class="mcq-stimulus-box">${nl2br(q.stimulusBox)}</div>
        </div>`
      : "";

  const romanHtml =
    q.mcqType === "roman" && q.romanStatements
      ? `<div class="mcq-roman-list">
          ${q.romanStatements
            .map(
              (st, idx) =>
                `<div class="mcq-roman-item"><span class="mcq-roman-num">${romans[idx]}</span> <span>${escapeHtml(st)}</span></div>`
            )
            .join("")}
          ${q.romanPrompt ? `<div class="mcq-roman-prompt">${escapeHtml(q.romanPrompt)}</div>` : ""}
        </div>`
      : "";

  const longOptions = q.options.some((o) => o.length > 26);
  const optionsHtml = q.options
    .map((opt, idx) => {
      const isCorrect =
        paper.style.showAnswerKey && q.correctIndex === idx;
      return `
        <div class="mcq-option ${isCorrect ? "mcq-correct" : ""}">
          <span class="mcq-opt-circle">${optLabels[idx]}</span>
          <span class="mcq-opt-text">${escapeHtml(opt)}</span>
        </div>
      `;
    })
    .join("");

  return `
    <article class="mcq-item">
      ${stimulusHtml}
      <div class="mcq-stem">
        <span class="mcq-num">${num}.</span>
        <span class="mcq-stem-text">${nl2br(q.stem)}</span>
      </div>
      ${romanHtml}
      <div class="mcq-options ${longOptions ? "mcq-options-1col" : "mcq-options-2col"}">
        ${optionsHtml}
      </div>
    </article>
  `;
}

function renderWritten(
  q: WrittenQuestion,
  index: number,
  paper: ExamPaper
): string {
  const num = localizeNumber(index, paper.language);
  const punct = getNumberPunctuation(paper.language);
  const m = localizeNumber(q.marks, paper.language);
  const strings = getPaperStrings(paper.language);
  const sectionHtml = q.sectionTitle
    ? `<div class="section-banner">
        <div class="section-title">${escapeHtml(q.sectionTitle)}</div>
        ${q.sectionInstruction ? `<div class="section-inst">${escapeHtml(q.sectionInstruction)}</div>` : ""}
      </div>`
    : "";

  const subItemsHtml =
    q.subItems && q.subItems.length > 0
      ? `<ul class="written-subitems">
          ${q.subItems
            .map(
              (item, idx) =>
                `<li><span class="written-bullet">(${localizeNumber(idx + 1, paper.language)})</span> ${escapeHtml(item)}</li>`
            )
            .join("")}
        </ul>`
      : "";

  const orHtml =
    q.hasOrOption && q.orPrompt
      ? `<div class="written-or-divider"><span>${escapeHtml(strings.orWord)}</span></div>
         <div class="written-or-prompt">${nl2br(q.orPrompt)}</div>`
      : "";

  return `
    ${sectionHtml}
    <article class="question-block written-block">
      <div class="sub-q-row">
        <div class="sub-q-main">
          <span class="q-num">${num}${punct}</span>
          <div class="written-body">
            <div class="written-prompt">${nl2br(q.prompt)}</div>
            ${subItemsHtml}
            ${orHtml}
          </div>
        </div>
        <div class="q-mark">${m}</div>
      </div>
    </article>
  `;
}

export function buildPrintHtml(paper: ExamPaper): string {
  const dir = getDirection(paper.language);
  const strings = getPaperStrings(paper.language);
  const formatBadge = getFormatBadge(paper.format, paper.language);
  const fontStack = getFontStack(paper);
  const baseFontPt = (11.5 * paper.style.fontScale).toFixed(2);
  const marginMm = paper.style.marginMm;
  const lineHeight = paper.style.lineHeight;

  let questionCounter = 0;
  let shortCounter = 0;

  const renderedQuestions = paper.questions
    .map((q: ExamQuestion) => {
      if (q.kind === "srijonshil") {
        questionCounter += 1;
        return renderSrijonshil(q, questionCounter, paper);
      }
      if (q.kind === "short") {
        shortCounter += 1;
        return renderShortQuestion(q, shortCounter, paper);
      }
      if (q.kind === "mcq") {
        questionCounter += 1;
        return renderMcq(q, questionCounter, paper);
      }
      questionCounter += 1;
      return renderWritten(q, questionCounter, paper);
    })
    .join("\n");

  const codeBoxesHtml = paper.header.subjectCode
    .map(
      (digit) =>
        `<span class="code-box">${escapeHtml(digit.trim() || "")}</span>`
    )
    .join("");

  const answerKeyBanner = paper.style.showAnswerKey && paper.format === "mcq"
    ? `<div class="answer-key-pill">${escapeHtml(strings.answerKeyLabel)}</div>`
    : "";

  const watermarkHtml =
    paper.header.showWatermark && paper.header.watermarkText
      ? `<div class="paper-watermark">${escapeHtml(paper.header.watermarkText)}</div>`
      : "";

  return `<!DOCTYPE html>
<html lang="${paper.language}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(paper.title || paper.header.subject)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400&family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Noto+Serif+Bengali:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: ${marginMm}mm;
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: ${fontStack};
      font-size: ${baseFontPt}pt;
      line-height: ${lineHeight};
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .paper-root {
      position: relative;
      width: 100%;
      ${paper.style.showBorder ? "border: 1.25pt solid #1a1a1a; padding: 8mm;" : ""}
    }

    .paper-watermark {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36pt;
      font-weight: 700;
      color: rgba(0, 0, 0, 0.055);
      transform: rotate(-32deg);
      pointer-events: none;
      z-index: 0;
      text-align: center;
    }

    .paper-content {
      position: relative;
      z-index: 1;
    }

    /* Header */
    .exam-header {
      text-align: center;
      border-bottom: 1.5pt solid #111;
      padding-bottom: 6pt;
      margin-bottom: 8pt;
      position: relative;
    }

    .bismillah {
      font-size: 1.05em;
      font-weight: 600;
      margin-bottom: 2pt;
      letter-spacing: 0;
    }

    .header-top-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 8pt;
      margin-bottom: 2pt;
    }

    .header-left-slot,
    .header-right-slot {
      min-width: 78pt;
      display: flex;
      align-items: center;
      font-size: 0.85em;
    }

    .header-right-slot {
      justify-content: flex-end;
    }

    .set-badge {
      border: 1pt solid #111;
      padding: 1.5pt 7pt;
      font-weight: 700;
      border-radius: 2pt;
    }

    .subject-code-wrap {
      display: inline-flex;
      align-items: center;
      gap: 4pt;
      font-size: 0.85em;
      font-weight: 600;
    }

    .code-boxes {
      display: inline-flex;
      direction: ltr;
    }

    .code-box {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 17pt;
      height: 17pt;
      border: 1pt solid #111;
      margin-left: -1pt;
      font-weight: 700;
      font-size: 0.95em;
    }
    .code-box:first-child {
      margin-left: 0;
    }

    .institution-name {
      font-size: 1.48em;
      font-weight: 700;
      line-height: 1.25;
      margin: 0;
    }

    .institution-address {
      font-size: 0.88em;
      color: #2c2c2c;
      margin-top: 1pt;
    }

    .exam-name {
      font-size: 1.12em;
      font-weight: 700;
      margin-top: 2pt;
    }

    .meta-center-line {
      font-size: 1.02em;
      font-weight: 600;
      margin-top: 2pt;
    }

    .format-badge {
      display: inline-block;
      margin-top: 3pt;
      padding: 1pt 10pt;
      border: 0.9pt solid #222;
      border-radius: 999px;
      font-size: 0.9em;
      font-weight: 700;
    }

    .answer-key-pill {
      display: inline-block;
      margin-top: 4pt;
      padding: 1pt 8pt;
      background: #111;
      color: #fff;
      font-size: 0.8em;
      font-weight: 700;
      border-radius: 3pt;
    }

    .time-marks-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 6pt;
      font-weight: 700;
      font-size: 0.98em;
    }

    .general-instruction {
      text-align: center;
      font-size: 0.9em;
      font-style: ${paper.language === "ar" ? "normal" : "italic"};
      margin: 5pt 0 9pt 0;
      padding-bottom: 5pt;
      border-bottom: 0.6pt dashed #666;
    }

    /* Section Banners */
    .section-banner {
      text-align: center;
      margin: 10pt 0 6pt 0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .section-title {
      font-size: 1.12em;
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 3pt;
    }

    .section-inst {
      font-size: 0.88em;
      font-style: ${paper.language === "ar" ? "normal" : "italic"};
      margin-top: 2pt;
      color: #222;
    }

    /* Srijonshil & Written */
    .question-block {
      margin-bottom: ${paper.style.compactSpacing ? "8pt" : "12pt"};
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .cq-stem-row {
      display: flex;
      align-items: flex-start;
      gap: 6pt;
      margin-bottom: 4pt;
    }

    .q-num {
      font-weight: 700;
      flex-shrink: 0;
      min-width: 16pt;
    }

    .cq-stimulus-body {
      flex: 1;
    }

    .stimulus-passage {
      text-align: start;
    }

    .stimulus-poem {
      text-align: center;
      font-style: ${paper.language === "ar" ? "normal" : "italic"};
      padding: 4pt 14pt;
      line-height: 1.65;
    }

    .stimulus-table-wrap {
      margin: 3pt 0 4pt 0;
    }

    .stimulus-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.94em;
    }

    .stimulus-table th,
    .stimulus-table td {
      border: 0.75pt solid #222;
      padding: 3.5pt 6pt;
      text-align: center;
    }

    .stimulus-table th {
      background: #f3f3f3;
      font-weight: 700;
    }

    .sub-q-list {
      padding-inline-start: 16pt;
    }

    .sub-q-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10pt;
      margin-bottom: 2.5pt;
    }

    .sub-q-main {
      display: flex;
      align-items: flex-start;
      gap: 5pt;
      flex: 1;
    }

    .sub-q-label {
      font-weight: 700;
      flex-shrink: 0;
    }

    .q-mark {
      font-weight: 700;
      flex-shrink: 0;
      min-width: 22pt;
      text-align: end;
    }

    /* Written */
    .written-body {
      flex: 1;
    }

    .written-subitems {
      margin: 4pt 0 2pt 0;
      padding-inline-start: 12pt;
      list-style: none;
    }

    .written-subitems li {
      margin-bottom: 2pt;
    }

    .written-bullet {
      font-weight: 600;
      margin-inline-end: 4pt;
    }

    .written-or-divider {
      text-align: center;
      font-weight: 700;
      margin: 5pt 0;
    }

    /* MCQ 2-Column Layout */
    .mcq-columns {
      column-count: 2;
      column-gap: 16pt;
      column-rule: 0.75pt solid #444;
    }

    .mcq-item {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: ${paper.style.compactSpacing ? "6pt" : "9pt"};
    }

    .mcq-stimulus-wrap {
      margin-bottom: 5pt;
    }

    .mcq-stimulus-heading {
      font-size: 0.88em;
      font-weight: 700;
      margin-bottom: 2pt;
    }

    .mcq-stimulus-box {
      border: 0.8pt solid #222;
      padding: 4.5pt 6pt;
      font-size: 0.92em;
      background: #fafafa;
      border-radius: 2pt;
    }

    .mcq-stem {
      display: flex;
      gap: 4pt;
      font-weight: 600;
      margin-bottom: 3pt;
    }

    .mcq-num {
      font-weight: 700;
      flex-shrink: 0;
    }

    .mcq-roman-list {
      padding-inline-start: 14pt;
      margin-bottom: 3pt;
      font-size: 0.95em;
    }

    .mcq-roman-item {
      display: flex;
      gap: 4pt;
    }

    .mcq-roman-num {
      font-weight: 600;
      min-width: 14pt;
    }

    .mcq-roman-prompt {
      font-weight: 700;
      margin-top: 2pt;
    }

    .mcq-options {
      padding-inline-start: 12pt;
      display: grid;
      gap: 2pt 8pt;
      font-size: 0.95em;
    }

    .mcq-options-2col {
      grid-template-columns: 1fr 1fr;
    }

    .mcq-options-1col {
      grid-template-columns: 1fr;
    }

    .mcq-option {
      display: flex;
      align-items: baseline;
      gap: 4pt;
    }

    .mcq-opt-circle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 13pt;
      height: 13pt;
      border: 0.75pt solid #222;
      border-radius: 999px;
      font-size: 0.78em;
      font-weight: 700;
      flex-shrink: 0;
    }

    .mcq-correct .mcq-opt-circle {
      background: #111;
      color: #fff;
    }

    .mcq-correct .mcq-opt-text {
      font-weight: 700;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="paper-root">
    ${watermarkHtml}
    <div class="paper-content">
      <header class="exam-header">
        ${paper.header.showBismillah && paper.header.bismillahText ? `<div class="bismillah">${escapeHtml(paper.header.bismillahText)}</div>` : ""}
        <div class="header-top-row">
          <div class="header-left-slot">
            ${paper.header.setCode ? `<span class="set-badge">${escapeHtml(strings.setLabel)} ${escapeHtml(paper.header.setCode)}</span>` : ""}
          </div>
          <div class="header-center-slot">
            <h1 class="institution-name">${escapeHtml(paper.header.institutionName)}</h1>
            ${paper.header.institutionAddress ? `<div class="institution-address">${escapeHtml(paper.header.institutionAddress)}</div>` : ""}
            <div class="exam-name">${escapeHtml(paper.header.examName)}</div>
            <div class="meta-center-line">
              ${escapeHtml(strings.classPrefix)} ${escapeHtml(paper.header.classLabel)}
              &nbsp;&nbsp;|&nbsp;&nbsp;
              ${escapeHtml(strings.subjectPrefix)} ${escapeHtml(paper.header.subject)}${paper.header.paper ? ` (${escapeHtml(paper.header.paper)})` : ""}
            </div>
            <div class="format-badge">${escapeHtml(formatBadge)}</div>
            ${answerKeyBanner}
          </div>
          <div class="header-right-slot">
            <div class="subject-code-wrap">
              <span>${escapeHtml(strings.subjectCodeLabel)}</span>
              <span class="code-boxes">${codeBoxesHtml}</span>
            </div>
          </div>
        </div>
        <div class="time-marks-row">
          <div>${escapeHtml(strings.timeLabel)} ${escapeHtml(paper.header.time)}</div>
          <div>${escapeHtml(strings.fullMarksLabel)} ${escapeHtml(paper.header.totalMarks)}</div>
        </div>
      </header>

      ${paper.header.generalInstruction ? `<div class="general-instruction">${nl2br(paper.header.generalInstruction)}</div>` : ""}

      <main class="${paper.format === "mcq" ? "mcq-columns" : "single-column"}">
        ${renderedQuestions}
      </main>
    </div>
  </div>
</body>
</html>`;
}
