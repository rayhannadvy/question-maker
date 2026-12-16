import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies, headers } from "next/headers";
import type { ExamPaper, SavedTemplate } from "@/types/exam";
import type {
  InstitutionType,
  ProfileTemplate,
  PublicUser,
  SavedUserPaper,
  UserProfile,
} from "@/types/user";
import {
  getSupabaseAdmin,
  getSupabaseServiceKey,
  isSupabaseConfigured,
} from "./supabaseAdmin";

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

function isVercelRuntime(): boolean {
  return process.env.VERCEL === "1" || Boolean(process.env.VERCEL_ENV);
}

function ensureLocalStorageAllowed(): void {
  if (isVercelRuntime() && !isSupabaseConfigured()) {
    throw new Error(
      "Supabase environment variables are missing on Vercel. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Project Settings -> Environment Variables."
    );
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }

  // On Vercel / Supabase deployments, derive a stable HMAC secret from SUPABASE_SERVICE_ROLE_KEY
  // if SESSION_SECRET wasn't explicitly set, avoiding any filesystem writes on read-only serverless disks.
  const serviceKey = getSupabaseServiceKey();
  if (serviceKey) {
    return crypto
      .createHash("sha256")
      .update(`bd-exam-studio-session:${serviceKey}`)
      .digest("hex");
  }

  if (isVercelRuntime()) {
    throw new Error(
      "Missing SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY environment variable."
    );
  }

  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, "utf8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_PATH, secret, { encoding: "utf8", mode: 0o600 });
  return secret;
}

// Local dev fallback JSON helpers (never used when Supabase is configured)
function readLocalDb(): StudioDatabase {
  ensureLocalStorageAllowed();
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

function writeLocalDb(db: StudioDatabase): void {
  ensureLocalStorageAllowed();
  ensureDataDir();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpPath, DB_PATH);
}

export function hashPassword(
  password: string,
  salt?: string
): { hash: string; salt: string } {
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

  try {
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

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { uid?: string };
    return typeof decoded.uid === "string" ? decoded.uid : null;
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ph, passwordSalt: _ps, ...pub } = user;
  void _ph;
  void _ps;
  return pub;
}

// ------------------------------------------------------------------
// Supabase Hydration Helper
// ------------------------------------------------------------------

interface SupabaseUserRow {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  profile: UserProfile;
  active_draft: ExamPaper | null;
  created_at: string;
  updated_at: string;
}

async function hydrateSupabaseUser(userId: string): Promise<PublicUser | null> {
  const supabase = getSupabaseAdmin();

  const [userRes, profileTplsRes, papersRes, customTplsRes] = await Promise.all([
    supabase
      .from("studio_users")
      .select("id, email, profile, active_draft, created_at, updated_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("studio_profile_templates")
      .select("id, name, language, header, style, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("studio_saved_papers")
      .select("id, title, paper, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("studio_custom_templates")
      .select("id, name, description, paper, saved_at")
      .eq("user_id", userId)
      .order("saved_at", { ascending: false }),
  ]);

  if (userRes.error || !userRes.data) {
    return null;
  }

  const u = userRes.data as Omit<
    SupabaseUserRow,
    "password_hash" | "password_salt"
  >;

  const profileTemplates: ProfileTemplate[] = (profileTplsRes.data ?? []).map(
    (row) => ({
      id: String(row.id),
      name: String(row.name),
      language: row.language,
      header: row.header,
      style: row.style,
      createdAt: String(row.created_at),
    })
  );

  const savedPapers: SavedUserPaper[] = (papersRes.data ?? []).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    paper: row.paper as ExamPaper,
    updatedAt: String(row.updated_at),
  }));

  const customTemplates: SavedTemplate[] = (customTplsRes.data ?? []).map(
    (row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description ?? ""),
      paper: row.paper as ExamPaper,
      savedAt: String(row.saved_at),
    })
  );

  return {
    id: u.id,
    email: u.email,
    profile: u.profile,
    profileTemplates,
    savedPapers,
    customTemplates,
    activeDraft: u.active_draft ?? null,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  };
}

// ------------------------------------------------------------------
// Public Async Store API (Supabase online DB + local dev fallback)
// ------------------------------------------------------------------

export async function getAuthenticatedUser(): Promise<PublicUser | null> {
  const headerStore = await headers();
  const authHeader = headerStore.get("authorization") ?? "";
  let token: string | undefined;
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  }
  const uid = verifySessionToken(token);
  if (!uid) return null;

  if (isSupabaseConfigured()) {
    return hydrateSupabaseUser(uid);
  }

  const db = readLocalDb();
  const found = db.users.find((u) => u.id === uid);
  return found ? toPublicUser(found) : null;
}

export async function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  designation?: string;
  institutionType?: InstitutionType;
  institutionName?: string;
  institutionAddress?: string;
  eiin?: string;
}): Promise<{ user?: PublicUser; error?: string }> {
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

  const profile: UserProfile = {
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
  };

  const starterProfileTemplate: ProfileTemplate = {
    id: `ptpl_${crypto.randomBytes(6).toString("hex")}`,
    name: `${instName.slice(0, 30)} (${instType})`,
    language: "bn",
    header: {
      showBismillah: isMadrasah,
      bismillahText: profile.bismillahText,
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

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from("studio_users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return { error: "An account with this email already exists." };
    }

    const { data: created, error: insertErr } = await supabase
      .from("studio_users")
      .insert({
        email,
        password_hash: hash,
        password_salt: salt,
        profile,
        active_draft: null,
        created_at: now,
        updated_at: now,
      })
      .select("id")
      .single();

    if (insertErr || !created) {
      console.error("[Supabase Register Error]", insertErr);
      return {
        error:
          insertErr?.message ||
          "Database registration failed. Ensure supabase/schema.sql has been executed.",
      };
    }

    await supabase.from("studio_profile_templates").insert({
      id: starterProfileTemplate.id,
      user_id: created.id,
      name: starterProfileTemplate.name,
      language: starterProfileTemplate.language,
      header: starterProfileTemplate.header,
      style: starterProfileTemplate.style,
      created_at: now,
    });

    const fullUser = await hydrateSupabaseUser(created.id);
    if (!fullUser) {
      return { error: "Account created, but failed to load profile." };
    }
    return { user: fullUser };
  }

  // Local dev fallback
  const db = readLocalDb();
  if (db.users.some((u) => u.email === email)) {
    return { error: "An account with this email already exists." };
  }

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    email,
    passwordHash: hash,
    passwordSalt: salt,
    profile,
    profileTemplates: [starterProfileTemplate],
    savedPapers: [],
    customTemplates: [],
    activeDraft: null,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(newUser);
  writeLocalDb(db);
  return { user: toPublicUser(newUser) };
}

export async function authenticateUser(
  emailInput: string,
  password: string
): Promise<{ user?: PublicUser; error?: string }> {
  const email = emailInput.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: found, error } = await supabase
      .from("studio_users")
      .select("id, password_hash, password_salt")
      .eq("email", email)
      .maybeSingle();

    if (
      error ||
      !found ||
      !verifyPassword(password, found.password_hash, found.password_salt)
    ) {
      return { error: "Invalid email or password." };
    }

    const user = await hydrateSupabaseUser(found.id);
    if (!user) return { error: "Account lookup failed." };
    return { user };
  }

  const db = readLocalDb();
  const found = db.users.find((u) => u.email === email);
  if (
    !found ||
    !verifyPassword(password, found.passwordHash, found.passwordSalt)
  ) {
    return { error: "Invalid email or password." };
  }
  return { user: toPublicUser(found) };
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<UserProfile>
): Promise<PublicUser | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data: current } = await supabase
      .from("studio_users")
      .select("profile")
      .eq("id", userId)
      .maybeSingle();
    if (!current) return null;

    const merged = { ...(current.profile as UserProfile), ...patch };
    const { error } = await supabase
      .from("studio_users")
      .update({ profile: merged, updated_at: now })
      .eq("id", userId);
    if (error) return null;

    return hydrateSupabaseUser(userId);
  }

  const db = readLocalDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return null;
  found.profile = { ...found.profile, ...patch };
  found.updatedAt = now;
  writeLocalDb(db);
  return toPublicUser(found);
}

export async function upsertUserData(
  userId: string,
  action:
    | { type: "sync-draft"; paper: ExamPaper }
    | { type: "save-paper"; id?: string; title: string; paper: ExamPaper }
    | { type: "save-profile-template"; template: ProfileTemplate }
    | { type: "save-custom-template"; template: SavedTemplate }
): Promise<PublicUser | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();

    if (action.type === "sync-draft") {
      await supabase
        .from("studio_users")
        .update({ active_draft: action.paper, updated_at: now })
        .eq("id", userId);
    } else if (action.type === "save-paper") {
      const id =
        action.id || `paper_${crypto.randomBytes(6).toString("hex")}`;
      await supabase.from("studio_saved_papers").upsert(
        {
          id,
          user_id: userId,
          title:
            action.title.trim() ||
            action.paper.header.subject ||
            "Untitled paper",
          paper: action.paper,
          updated_at: now,
        },
        { onConflict: "id" }
      );
    } else if (action.type === "save-profile-template") {
      await supabase.from("studio_profile_templates").upsert(
        {
          id: action.template.id,
          user_id: userId,
          name: action.template.name,
          language: action.template.language,
          header: action.template.header,
          style: action.template.style,
          created_at: action.template.createdAt || now,
        },
        { onConflict: "id" }
      );
    } else if (action.type === "save-custom-template") {
      await supabase.from("studio_custom_templates").upsert(
        {
          id: action.template.id,
          user_id: userId,
          name: action.template.name,
          description: action.template.description,
          paper: action.template.paper,
          saved_at: action.template.savedAt || now,
        },
        { onConflict: "id" }
      );
    }

    return hydrateSupabaseUser(userId);
  }

  // Local dev fallback
  const db = readLocalDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return null;

  if (action.type === "sync-draft") {
    found.activeDraft = action.paper;
  } else if (action.type === "save-paper") {
    const id = action.id || `paper_${crypto.randomBytes(6).toString("hex")}`;
    const record: SavedUserPaper = {
      id,
      title:
        action.title.trim() ||
        action.paper.header.subject ||
        "Untitled paper",
      paper: action.paper,
      updatedAt: now,
    };
    const idx = found.savedPapers.findIndex((p) => p.id === id);
    if (idx >= 0) found.savedPapers[idx] = record;
    else found.savedPapers.unshift(record);
  } else if (action.type === "save-profile-template") {
    const idx = found.profileTemplates.findIndex(
      (t) => t.id === action.template.id
    );
    if (idx >= 0) found.profileTemplates[idx] = action.template;
    else found.profileTemplates.unshift(action.template);
  } else if (action.type === "save-custom-template") {
    const idx = found.customTemplates.findIndex(
      (t) => t.id === action.template.id
    );
    if (idx >= 0) found.customTemplates[idx] = action.template;
    else found.customTemplates.unshift(action.template);
  }

  found.updatedAt = now;
  writeLocalDb(db);
  return toPublicUser(found);
}

export async function deleteUserDataItem(
  userId: string,
  kind: "paper" | "profile-template" | "custom-template",
  id: string
): Promise<PublicUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const table =
      kind === "paper"
        ? "studio_saved_papers"
        : kind === "profile-template"
        ? "studio_profile_templates"
        : "studio_custom_templates";

    await supabase
      .from(table)
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    return hydrateSupabaseUser(userId);
  }

  const db = readLocalDb();
  const found = db.users.find((u) => u.id === userId);
  if (!found) return null;

  if (kind === "paper") {
    found.savedPapers = found.savedPapers.filter((p) => p.id !== id);
  } else if (kind === "profile-template") {
    found.profileTemplates = found.profileTemplates.filter((t) => t.id !== id);
  } else if (kind === "custom-template") {
    found.customTemplates = found.customTemplates.filter((t) => t.id !== id);
  }

  found.updatedAt = new Date().toISOString();
  writeLocalDb(db);
  return toPublicUser(found);
}
