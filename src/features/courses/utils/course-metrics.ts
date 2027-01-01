import type {
  CourseDTO,
  CourseLanguage,
  CourseStatus,
  CourseType,
  DurationUnit,
} from "../types/course.types";

export interface CourseLanguageOption {
  value: CourseLanguage;
  label: string;
  greeting: string;
  subtitle: string;
}

export const COURSE_LANGUAGES: CourseLanguageOption[] = [
  {
    value: "French",
    label: "French",
    greeting: "Bonjour",
    subtitle: "DELF, DALF, TEF & fluency",
  },
  {
    value: "English",
    label: "English",
    greeting: "Hello",
    subtitle: "IELTS, TOEFL & speaking",
  },
  {
    value: "German",
    label: "German",
    greeting: "Hallo",
    subtitle: "Goethe, TestDaF & grammar",
  },
  {
    value: "Spanish",
    label: "Spanish",
    greeting: "Hola",
    subtitle: "DELE, SIELE & conversation",
  },
];

export interface CourseTypeOption {
  value: CourseType;
  title: string;
  description: string;
  requiresExamName: boolean;
}

export const COURSE_TYPE_OPTIONS: CourseTypeOption[] = [
  {
    value: "General Language Learning",
    title: "General Language Learning",
    description:
      "Structured speaking, listening, reading, and writing fluency for everyday and professional goals.",
    requiresExamName: false,
  },
  {
    value: "Exam Preparation",
    title: "Exam Preparation",
    description:
      "Targeted coaching, exam strategies, and mock practice for official language certifications.",
    requiresExamName: true,
  },
];

export const DURATION_UNIT_OPTIONS: { value: DurationUnit; label: string; helper: string }[] = [
  { value: "weeks", label: "Weeks", helper: "Best for focused sprints & short cohorts" },
  { value: "months", label: "Months", helper: "Best for full CEFR levels & exam tracks" },
  { value: "hours", label: "Hours", helper: "Best for total guided instruction hours" },
];

export const LEVEL_SUGGESTIONS = [
  "Beginner",
  "A1",
  "A2",
  "B1",
  "B2",
  "Intermediate",
  "Upper Intermediate",
  "Advanced",
] as const;

export function requiresExamName(courseType: CourseType | string): boolean {
  return courseType === "Exam Preparation";
}

export function calculateWeeklyHours(
  classesPerWeek: number,
  classDurationMinutes: number
): number {
  if (
    !Number.isFinite(classesPerWeek) ||
    !Number.isFinite(classDurationMinutes) ||
    classesPerWeek <= 0 ||
    classDurationMinutes <= 0
  ) {
    return 0;
  }
  const rawHours = (classesPerWeek * classDurationMinutes) / 60;
  return Math.round(rawHours * 10) / 10;
}

export function formatWeeklyHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "—";
  const formatted = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return `${formatted} ${hours === 1 ? "hr" : "hrs"}/week`;
}

export function formatWeeklyHoursLong(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "—";
  const formatted = Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
  return `${formatted} ${hours === 1 ? "hour" : "hours"}`;
}

export function formatDurationLabel(duration: number, unit: DurationUnit): string {
  if (!Number.isFinite(duration) || duration <= 0) return "—";
  if (duration === 1) {
    const singular: Record<DurationUnit, string> = {
      weeks: "week",
      months: "month",
      hours: "hour",
    };
    return `1 ${singular[unit]}`;
  }
  return `${duration} ${unit}`;
}

export function calculateEstimatedTotalHours(
  duration: number,
  unit: DurationUnit,
  classesPerWeek: number,
  classDurationMinutes: number
): number | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  if (unit === "hours") return Math.round(duration * 10) / 10;

  const weekly = calculateWeeklyHours(classesPerWeek, classDurationMinutes);
  if (weekly <= 0) return null;

  const weeks = unit === "months" ? duration * 4 : duration;
  return Math.round(weeks * weekly * 10) / 10;
}

export function formatPriceINR(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function isCourseAvailable(course: Pick<CourseDTO, "status" | "openBatchCount">): boolean {
  return course.status === "published" && (course.openBatchCount ?? 0) > 0;
}

export interface CourseWizardValues {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  language: CourseLanguage | string;
  courseType: CourseType;
  level: string;
  examType: string;
  prerequisites: string;
  targetAudience: string;
  courseDuration: string;
  durationUnit: DurationUnit;
  classesPerWeek: string;
  classDuration: string;
  basePrice: string;
  registrationFee: string;
  isFeatured: boolean;
  status: CourseStatus;
}

export function buildPreviewCourseDTO(
  values: CourseWizardValues,
  existingCourse?: CourseDTO
): CourseDTO {
  const courseDuration = Number(values.courseDuration);
  const classesPerWeek = Number(values.classesPerWeek);
  const classDuration = Number(values.classDuration);
  const basePrice = Number(values.basePrice);
  const registrationFee =
    values.registrationFee.trim() !== "" && Number.isFinite(Number(values.registrationFee))
      ? Number(values.registrationFee)
      : undefined;

  return {
    id: existingCourse?.id ?? "preview",
    title: values.title.trim() || "Untitled Course",
    slug: values.slug.trim() || "course-preview",
    shortDescription:
      values.shortDescription.trim() ||
      "Add a short description to summarize what students will gain from this course.",
    description:
      values.description.trim() ||
      "Add a full course description to help students understand your curriculum, format, and live practice sessions.",
    language: values.language || "French",
    courseType: values.courseType,
    level: values.level.trim() || "Beginner",
    examType: requiresExamName(values.courseType)
      ? values.examType.trim() || undefined
      : undefined,
    thumbnail: existingCourse?.thumbnail,
    learningOutcomes: existingCourse?.learningOutcomes ?? [],
    syllabus: existingCourse?.syllabus ?? [],
    prerequisites: values.prerequisites.trim() || undefined,
    targetAudience: values.targetAudience.trim() || undefined,
    courseDuration: Number.isFinite(courseDuration) && courseDuration > 0 ? courseDuration : 0,
    durationUnit: values.durationUnit,
    classesPerWeek: Number.isFinite(classesPerWeek) && classesPerWeek > 0 ? classesPerWeek : 0,
    classDuration: Number.isFinite(classDuration) && classDuration > 0 ? classDuration : 0,
    learningMaterials: existingCourse?.learningMaterials ?? [],
    basePrice: Number.isFinite(basePrice) && basePrice >= 0 ? basePrice : 0,
    currency: "INR",
    registrationFee,
    isFeatured: values.isFeatured,
    status: values.status,
    createdBy: existingCourse?.createdBy ?? "admin",
    batchCount: existingCourse?.batchCount ?? 0,
    openBatchCount: existingCourse?.openBatchCount ?? 0,
    createdAt: existingCourse?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
