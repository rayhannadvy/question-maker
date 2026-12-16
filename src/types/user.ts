import type {
  ClassLevel,
  ExamHeader,
  ExamLanguage,
  ExamPaper,
  PaperStyle,
  SavedTemplate,
} from "./exam";
import type { UiLocale } from "@/lib/uiDictionary";

export interface ProfileTemplate {
  id: string;
  name: string;
  language: ExamLanguage;
  header: Pick<
    ExamHeader,
    | "showBismillah"
    | "bismillahText"
    | "institutionName"
    | "institutionAddress"
    | "examName"
    | "classLevel"
    | "classLabel"
    | "showWatermark"
    | "watermarkText"
  >;
  style: PaperStyle;
  createdAt: string;
}

export interface SavedUserPaper {
  id: string;
  title: string;
  paper: ExamPaper;
  updatedAt: string;
}

export type InstitutionType = "school" | "college" | "madrasah";

export interface UserProfile {
  fullName: string;
  designation: string;
  institutionType: InstitutionType;
  institutionName: string;
  institutionAddress: string;
  eiin?: string;
  defaultClass: ClassLevel;
  defaultLanguage: ExamLanguage;
  uiLocale: UiLocale;
  showBismillah: boolean;
  bismillahText: string;
  watermarkText: string;
}

export interface PublicUser {
  id: string;
  email: string;
  profile: UserProfile;
  profileTemplates: ProfileTemplate[];
  savedPapers: SavedUserPaper[];
  customTemplates: SavedTemplate[];
  activeDraft: ExamPaper | null;
  createdAt: string;
  updatedAt: string;
}
