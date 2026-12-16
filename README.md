# BD Exam Paper Studio

A full-stack web application for Bangladeshi school and madrasah teachers (Classes 6–12) to compose, dictate, scan, and export print-ready exam question papers in **Bangla**, **English**, and **Arabic (RTL)**.

## Core Features

- **Direct-on-Paper WYSIWYG Editor**: No separate form sidebar — every question renders as a clean skeleton directly on the A4 paper with an inline **`+`** menu (`Write · Image OCR · Voice`) inside each question.
- **School-Aware Registration, Teacher Dashboard & Wizard**: Register once with School/College/Madrasah info + EIIN, land on a clean Teacher Dashboard, and launch the 2-step **Create New Question** wizard (Subject + NCTB 3-box code, Class 6–12, অর্ধবার্ষিক / বার্ষিক / নির্বাচনী, Time/Marks → CQ/MCQ/Written skeleton templates).
- **Multilingual UI & Paper Typesetting**: Switch the entire studio UI between **English (`EN`)** and **Bangla (`বাংলা`)**, while authoring papers in Bangla (Kalpurush, Noto Serif Bengali, Hind Siliguri), Arabic (Amiri, Noto Naskh Arabic with full `dir="rtl"`), and English (Crimson Pro).
- **Online Supabase Postgres Database**: Teacher accounts (`scrypt` salted password hashes + signed `HttpOnly` sessions), active draft auto-sync (Data Hold), Saved Papers library, reusable School Profile Templates, and custom full-paper templates.
- **Print-Ready PDF Imposition & Editable DOCX**: Serverless Chromium (`@sparticuz/chromium` + `playwright-core`) + `pdf-lib` for Standard A4 Portrait, 4-Page A4 Landscape Saddle-Stitch Booklet (LTR & Arabic RTL), and 2-Up Half-Size Cut Sheet, plus `docx` Word export.

---

## Deploying to Vercel + Supabase

### 1. Set Up Supabase Online Database
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Go to **Project Settings → API** and copy:
   - **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`)
   - **service_role secret key** (`SUPABASE_SERVICE_ROLE_KEY`)

### 2. Deploy on Vercel
1. Import `https://github.com/rayhannadvy/question-maker` at [vercel.com/new](https://vercel.com/new).
2. Add these **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — Your Supabase `service_role` key
   - `SESSION_SECRET` — Any 32+ character random string
   - `GEMINI_API_KEY` *(optional)* — For live AI Image-to-Question OCR and AI Audio Transcription
3. Click **Deploy**.
4. Visit `https://<your-vercel-domain>/api/health` to verify `"ok": true` and `"storage": "supabase"`.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# (Optional locally: leave Supabase vars empty to use local JSON dev fallback,
#  or fill NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY to connect directly to Supabase.)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
