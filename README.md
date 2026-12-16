# BD Exam Paper Studio

A full-stack web application for Bangladeshi school and madrasah teachers (Classes 6–12) to compose, dictate, scan, and export print-ready exam question papers in **Bangla**, **English**, and **Arabic (RTL)**.

## Core Features

- **Multilingual Website Interface & Exam Typesetting**
  - Switch the entire studio UI between **English (`EN`)** and **Bangla (`বাংলা`)** with one click.
  - Exam paper typesetting in Bangla (Kalpurush, Noto Serif Bengali, Hind Siliguri), Arabic (Amiri, Noto Naskh Arabic with full `dir="rtl"`), and English (Crimson Pro).
- **Teacher User Management, Data Hold & Profile Templates**
  - Secure email/password **Registration & Login** (`scrypt` salted password hashing + HMAC-SHA256 `HttpOnly` session cookies).
  - **Persistent Data Hold**: Auto-syncs active drafts to the server plus a Saved Papers library per account.
  - **Profile Templates**: Save reusable institutional header, Bismillah, watermark, and typography profiles (e.g., School Morning Shift, Madrasah Dakhil Arabic) and apply them to any exam paper with one click without overwriting questions.
- **Bangladeshi Question Formats**
  - **Srijonshil (সৃজনশীল)**: Passage, Poem, and interactive Table stimuli (`উদ্দীপক`) + `(ক) 1`, `(খ) 2`, `(গ) 3`, `(ঘ) 4` with right-aligned marks, plus **গ-বিভাগ (Short Questions)**.
  - **MCQ (বহুনির্বাচনী অভীক্ষা)**: 2-column print layout with column divider rule, standard `(ক, খ, গ, ঘ)` and Roman-numeral multi-statement (`i, ii, iii`) items, stimulus boxes, and teacher answer-key mode.
  - **Written (রচনামূলক)**: Essays with hints, letters/applications, summaries (`সারাংশ/সারমর্ম`), reports, and `অথবা / OR` choices.
- **Multi-Modal Input**
  - Structured Header & Question Editor with drag-and-drop reordering, inline click-to-edit A4 preview, and reusable saved templates.
  - **Voice Dictation**: Live Web Speech API (`bn-BD`, `en-US`, `en-GB`, `ar-SA`) + Whisper-style audio clip transcription via `/api/transcribe` (`gemini-3.5-transcribe`).
  - **Image-to-Question OCR**: Upload, drag-and-drop, or paste (`Ctrl+V`) textbook photos to extract structured questions via `/api/ocr` (`gemini-4-hydrogen`), plus offline sample extractions.
- **Print-Ready PDF Imposition & Editable DOCX**
  - Headless Chromium rendering (`playwright-core`) + `pdf-lib` print imposition:
    - **Standard A4 Portrait** (210 × 297 mm)
    - **4-Page A4 Landscape Saddle-Stitch Booklet** (Front: `Page 4 | Page 1`, Back: `Page 2 | Page 3`, automatically RTL-mirrored for Arabic)
    - **2-Up Half-Size Cut Sheet** (2 identical A5 copies side-by-side on A4 Landscape with a dashed center cut guide)
  - Editable Word (`.docx`) export powered by `docx`.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables (Optional)

Copy `.env.example` to `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=
```

> Teachers can also enter a Gemini API key directly in the Scan OCR dialog (stored only in browser `localStorage`).

## Tech Stack

- **Framework**: Next.js (App Router), React, TypeScript, Tailwind CSS
- **PDF & Imposition**: `playwright-core` (Chromium) + `pdf-lib`
- **DOCX Export**: `docx`
- **AI Vision OCR & Audio**: `@google/genai` (`gemini-4-hydrogen`, `gemini-3.5-transcribe`)
