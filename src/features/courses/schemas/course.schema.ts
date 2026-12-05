import type {
  CourseLanguage,
  CourseStatus,
  CourseType,
  DurationUnit,
  SyllabusModule,
} from "@/models/course";

export interface CourseFormPayload {
  title: string;
  slug?: string;
  shortDescription: string;
  description: string;
  language: CourseLanguage | string;
  courseType: CourseType;
  level: string;
  examType?: string;
  thumbnail?: string;
  learningOutcomes: string[];
  syllabus: SyllabusModule[];
  prerequisites?: string;
  targetAudience?: string;
  courseDuration: number;
  durationUnit: DurationUnit;
  classesPerWeek: number;
  classDuration: number;
  learningMaterials: string[];
  basePrice: number;
  currency?: "INR";
  registrationFee?: number;
  isFeatured?: boolean;
  status?: CourseStatus;
}

export function slugifyCourseTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateCoursePayload(
  raw: Record<string, unknown>
): { valid: true; data: CourseFormPayload } | { valid: false; error: string } {
  const title = String(raw.title || "").trim();
  const shortDescription = String(raw.shortDescription || "").trim();
  const description = String(raw.description || "").trim();
  const language = String(raw.language || "").trim();
  const courseType = String(raw.courseType || "").trim() as CourseType;
  const level = String(raw.level || "").trim();
  const examType = raw.examType ? String(raw.examType).trim() : undefined;
  const thumbnail = raw.thumbnail ? String(raw.thumbnail).trim() : undefined;
  const prerequisites = raw.prerequisites ? String(raw.prerequisites).trim() : undefined;
  const targetAudience = raw.targetAudience ? String(raw.targetAudience).trim() : undefined;

  const courseDuration = Number(raw.courseDuration);
  const durationUnit = String(raw.durationUnit || "weeks").trim() as DurationUnit;
  const classesPerWeek = Number(raw.classesPerWeek);
  const classDuration = Number(raw.classDuration);
  const basePrice = Number(raw.basePrice);
  const registrationFee =
    raw.registrationFee !== undefined && raw.registrationFee !== "" && raw.registrationFee !== null
      ? Number(raw.registrationFee)
      : undefined;

  const status = String(raw.status || "draft").trim() as CourseStatus;

  if (title.length < 3) {
    return { valid: false, error: "Course title must be at least 3 characters." };
  }
  if (shortDescription.length < 10) {
    return { valid: false, error: "Short description must be at least 10 characters." };
  }
  if (description.length < 20) {
    return { valid: false, error: "Full description must be at least 20 characters." };
  }
  if (!language) {
    return { valid: false, error: "Please select a language." };
  }
  if (courseType !== "General Language Learning" && courseType !== "Exam Preparation") {
    return { valid: false, error: "Invalid course type." };
  }
  if (!level) {
    return { valid: false, error: "Please enter or select a course level." };
  }
  if (!Number.isFinite(courseDuration) || courseDuration <= 0) {
    return { valid: false, error: "Course duration must be greater than 0." };
  }
  if (!["weeks", "months", "hours"].includes(durationUnit)) {
    return { valid: false, error: "Invalid duration unit." };
  }
  if (!Number.isFinite(classesPerWeek) || classesPerWeek <= 0) {
    return { valid: false, error: "Classes per week must be greater than 0." };
  }
  if (!Number.isFinite(classDuration) || classDuration <= 0) {
    return { valid: false, error: "Class duration (minutes) must be greater than 0." };
  }
  if (!Number.isFinite(basePrice) || basePrice < 0) {
    return { valid: false, error: "Base price must be a valid non-negative number." };
  }
  if (registrationFee !== undefined && (!Number.isFinite(registrationFee) || registrationFee < 0)) {
    return { valid: false, error: "Registration fee must be a valid non-negative number." };
  }
  if (!["draft", "published", "archived"].includes(status)) {
    return { valid: false, error: "Invalid publication status." };
  }

  const rawSlug = raw.slug ? String(raw.slug) : title;
  const slug = slugifyCourseTitle(rawSlug);
  if (!slug) {
    return { valid: false, error: "A valid course slug could not be generated." };
  }

  const learningOutcomes = Array.isArray(raw.learningOutcomes)
    ? raw.learningOutcomes.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const learningMaterials = Array.isArray(raw.learningMaterials)
    ? raw.learningMaterials.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const syllabus: SyllabusModule[] = Array.isArray(raw.syllabus)
    ? raw.syllabus
        .map((m) => {
          const mod = m as { title?: unknown; topics?: unknown };
          return {
            title: String(mod?.title || "").trim(),
            topics: Array.isArray(mod?.topics)
              ? mod.topics.map((t) => String(t).trim()).filter(Boolean)
              : [],
          };
        })
        .filter((m) => m.title.length > 0)
    : [];

  return {
    valid: true,
    data: {
      title,
      slug,
      shortDescription,
      description,
      language,
      courseType,
      level,
      examType,
      thumbnail,
      learningOutcomes,
      syllabus,
      prerequisites,
      targetAudience,
      courseDuration,
      durationUnit,
      classesPerWeek,
      classDuration,
      learningMaterials,
      basePrice,
      currency: "INR",
      registrationFee,
      isFeatured: Boolean(raw.isFeatured),
      status,
    },
  };
}
