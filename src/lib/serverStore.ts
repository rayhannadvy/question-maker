import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { ExamPaper, SavedTemplate } from "@/types/exam";
import type {
  InstitutionType,
  ProfileTemplate,
  PublicUser,
  SavedUserPaper,
  UserProfile,
} from "@/types/user";

interface StoredUser extends PublicUser {
  passwordHash: string;
  passwordSalt: string;
}

interface StudioDatabase {
  users: StoredUser[];
}

export const SESSION_COOKIE_NAME = "bd_exam_session";
const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "studio-db.json");
const SECRET_PATH = path.join(DATA_DIR, ".session-secret");

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, "utf8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_PATH, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

function readDb(): StudioDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    return { users: [] };
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as StudioDatabase;
    return { users: Array.isArray(parsed.users) ? parsed.users : [] };
  } catch {
    return { users: [] };
  }
}

function writeDb(db: StudioDatabase): void {
  ensureDataDir();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(password: string, salt?: string): {
  hash: string;
  salt: string;
} {
  const usedSalt = salt ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, usedSalt, 64).toString("hex");
  return { hash: derived, salt: usedSalt };
}

export function verifyPassword(
  password: string,
  storedHash: string,
  salt: string
): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(userId: string): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const secret = getSessionSecret();
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid?: string };
    return typeof decoded.uid === "string" ? decoded.uid : null;
  } catch {
    return null;
  }
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ph, passwordSalt: _ps, ...pub } = user;
  void _ph;
  void _ps;
  return pub;
}

export async function getAuthenticatedUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const uid = verifySessionToken(token);
  if (!uid) return null;

  const db = readDb();
  const found = db.users.find((u) => u.id === uid);
  return found ? toPublicUser(found) : null;
}

export function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  designation?: string;
  institutionType?: InstitutionType;
  institutionName?: string;
  institutionAddress?: string;
  eiin?: string;
}): { user?: PublicUser; error?: string } {
  const email = input.email.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid email address." };
  }
  if (!input.password || input.password.length < 6) {
    return { error: "Password must be at least 6 characters long." };
  }
  if (!input.fullName.trim()) {
    return { error: "Please enter your full name." };
  }
  if (!input.institutionName?.trim()) {
    return { error: "Please enter your school, college, or madrasah name." };
  }

  const db = readDb();
  if (db.users.some((u) => u.email === email)) {
    return { error: "An account with this email already exists." };
  }

  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(input.password);
  const instType: InstitutionType =
    input.institutionType === "madrasah" || input.institutionType === "college"
      ? input.institutionType
      : "school";
  const instName = input.institutionName.trim();
  const eiin = input.eiin?.trim() || "";
  const rawAddr = input.institutionAddress?.trim() || "";
  const instAddr =
    eiin && rawAddr && !rawAddr.includes(eiin)
      ? `${rawAddr} · EIIN: ${eiin}`
      : rawAddr || (eiin ? `EIIN: ${eiin}` : "");
  const isMadrasah = instType === "madrasah";

  const starterProfileTemplate: ProfileTemplate = {
    id: `ptpl_${crypto.randomBytes(6).toString("hex")}`,
    name: `${instName.slice(0, 30)} (${instType})`,
    language: "bn",
    header: {
      showBismillah: isMadrasah,
      bismillahText: isMadrasah
        ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
        : "বিসমিল্লাহির রাহমানির রাহিম",
      institutionName: instName,
      institutionAddress: instAddr,
      examName: "অর্ধবার্ষিক পরীক্ষা - ২০২৬",
      classLevel: "10",
      classLabel: "দশম",
      showWatermark: false,
      watermarkText: instName,
    },
    style: {
      fontScale: 1,
      lineHeight: 1.5,
      marginMm: 14,
      showBorder: false,
      showAnswerKey: false,
      compactSpacing: false,
      fontFamilyBn: "kalpurush",
      fontFamilyAr: "amiri",
    },
    createdAt: now,
  };

  const newUser: StoredUser = {
    id: `usr_${crypto.randomBytes(8).toString("hex")}`,
    email,
    passwordHash: hash,
    passwordSalt: salt,
    profile: {
      fullName: input.fullName.trim(),
      designation: input.designation?.trim() || "Assistant Teacher",
      institutionType: instType,
      institutionName: instName,
      institutionAddress: instAddr,
      eiin,
      defaultClass: "10",
      defaultLanguage: "bn",
      uiLocale: "en",
      showBismillah: isMadrasah,
      bismillahText: isMadrasah
        ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"
        : "বিসমিল্লাহির রাহমানির রাহিম",
      watermarkText: instName,
    },
    profileTemplates: [starterProfileTemplate],
    savedPapers: [],
    customTemplates: [],
    activeDraft: null,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(newUser);
  writeDb(db);
  return { user: toPublicUser(newUser) };
}

export function authenticateUser(
  emailInput: string,
  password: string
): { user?: PublicUser; error?: string } {
  const email = emailInput.trim().toLowerCase();
  const db = readDb();
  const found = db.users.find((u) => u.email === email);
  if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
    return { error: "Invalid email or password." };
  }
  return { user: toPublicUser(found) };
}

export function updateUserRecord(
  userId: string,
  mutator: (user: StoredUser) => void
): PublicUser | null {
  const db = readDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return null;
  mutator(found);
  found.updatedAt = new Date().toISOString();
  writeDb(db);
  return toPublicUser(found);
}

export function updateUserProfile(
  userId: string,
  patch: Partial<UserProfile>
): PublicUser | null {
  return updateUserRecord(userId, (u) => {
    u.profile = { ...u.profile, ...patch };
  });
}

export function upsertUserData(
  userId: string,
  action:
    | { type: "sync-draft"; paper: ExamPaper }
    | { type: "save-paper"; id?: string; title: string; paper: ExamPaper }
    | { type: "save-profile-template"; template: ProfileTemplate }
    | { type: "save-custom-template"; template: SavedTemplate }
): PublicUser | null {
  return updateUserRecord(userId, (u) => {
    const now = new Date().toISOString();
    if (action.type === "sync-draft") {
      u.activeDraft = action.paper;
    } else if (action.type === "save-paper") {
      const id = action.id || `paper_${crypto.randomBytes(6).toString("hex")}`;
      const record: SavedUserPaper = {
        id,
        title: action.title.trim() || action.paper.header.subject || "Untitled paper",
        paper: action.paper,
        updatedAt: now,
      };
      const idx = u.savedPapers.findIndex((p) => p.id === id);
      if (idx >= 0) {
        u.savedPapers[idx] = record;
      } else {
        u.savedPapers.unshift(record);
      }
    } else if (action.type === "save-profile-template") {
      const idx = u.profileTemplates.findIndex((t) => t.id === action.template.id);
      if (idx >= 0) {
        u.profileTemplates[idx] = action.template;
      } else {
        u.profileTemplates.unshift(action.template);
      }
    } else if (action.type === "save-custom-template") {
      const idx = u.customTemplates.findIndex((t) => t.id === action.template.id);
      if (idx >= 0) {
        u.customTemplates[idx] = action.template;
      } else {
        u.customTemplates.unshift(action.template);
      }
    }
  });
}

export function deleteUserDataItem(
  userId: string,
  kind: "paper" | "profile-template" | "custom-template",
  id: string
): PublicUser | null {
  return updateUserRecord(userId, (u) => {
    if (kind === "paper") {
      u.savedPapers = u.savedPapers.filter((p) => p.id !== id);
    } else if (kind === "profile-template") {
      u.profileTemplates = u.profileTemplates.filter((t) => t.id !== id);
    } else if (kind === "custom-template") {
      u.customTemplates = u.customTemplates.filter((t) => t.id !== id);
    }
  });
}
