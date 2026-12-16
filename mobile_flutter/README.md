# BD Exam Paper Studio — Flutter Android App

Native Android app built with Flutter, synced directly with your live **Supabase** database via `https://bd-exam-paper-studio.vercel.app/api`.

## Features
- **Teacher Login & Registration** with School / College / Madrasah profile + EIIN (100% synced with the website & Supabase).
- **Teacher Dashboard** with saved question papers, cloud sync, and **Create New Question** wizard.
- **2-Step Create Question Wizard** (Language: Bangla/English/Arabic, Class 6–12, NCTB Subjects + 3-box code, Exam Type, CQ/MCQ/Written).
- **Zero-Popup Direct Editor** for CQ (Srijonshil), MCQ (Standard & Roman `i, ii, iii`), Short, and Written:
  - **Write**: Directly edit passages, sub-questions `(ক)–(ঘ)`, and MCQ options.
  - **Voice**: Inline native Android speech dictation (`bn_BD`, `en_US`, `ar_SA`) stepping directly from Passage → `(ক)` → `(খ)` → `(গ)` → `(ঘ)` (or Question → `(ক)` → `(খ)` → `(গ)` → `(ঘ)` for MCQ).
  - **Image OCR**: Inline Camera & Gallery scan using Gemini Vision to fill the full CQ or MCQ + options in one tap.
- **Print-Ready PDF & DOCX Export**: Standard A4 Portrait, 4-Page Saddle-Stitch Booklet, 2-Up Half-Size Cut Sheet, and editable `.docx` via Android Share Sheet.

## Option 1: Download Pre-Built APK (No Local Setup Needed)
Every push to `main` automatically compiles the Android APK via GitHub Actions:
1. Open **Actions → Build Android APK (Flutter)** on GitHub (`https://github.com/rayhannadvy/question-maker/actions`).
2. Click the latest green workflow run.
3. Download **`BD-Exam-Paper-Studio-Android-APK`** and install `app-release.apk` on your Android phone.

## Option 2: Run or Build Locally (Requires Flutter SDK + Android SDK)
```bash
cd mobile_flutter
flutter create --platforms=android --org com.bdexamstudio --project-name bd_exam_paper_studio .
cp android_config/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
flutter pub get
flutter run
# Or build release APK:
flutter build apk --release
```
