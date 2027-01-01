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
  learningOutcomes?: string[];
  syllabus?: SyllabusModule[];
  prerequisites?: string;
  targetAudience?: string;
  courseDuration: number;
  durationUnit: DurationUnit;
  classesPerWeek: number;
  classDuration: number;
  learningMaterials?: string[];
  basePrice: number;
  currency?: "INR";
  registrationFee?: number;
  isFeatured?: boolean;
  status?: CourseStatus;
}

export type CourseWizardStep = 1 | 2 | 3 | 4;

export function validateCourseStep(
  step: CourseWizardStep,
  values: {
    title: string;
    slug: string;
    shortDescription: string;
    description: string;
    language: string;
    courseType: CourseType;
    level: string;
    examType: string;
    courseDuration: string;
    durationUnit: DurationUnit;
    classesPerWeek: string;
    classDuration: string;
    basePrice: string;
    registrationFee: string;
  }
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (step === 1) {
    if (!values.language?.trim()) {
      errors.language = "Please select a language for this course.";
    }
    if (
      values.courseType !== "General Language Learning" &&
      values.courseType !== "Exam Preparation"
    ) {
      errors.courseType = "Please select a valid course type.";
    }
    if (values.courseType === "Exam Preparation" && values.examType.trim().length < 2) {
      errors.examType = "Please specify which exam this course prepares students for.";
    }
    if (values.title.trim().length < 3) {
      errors.title = "Course title must be at least 3 characters.";
    }
    if (!slugifyCourseTitle(values.slug || values.title)) {
      errors.slug = "Please enter a valid URL slug (letters, numbers, and hyphens).";
    }
    if (!values.level.trim()) {
      errors.level = "Please enter or choose a course level.";
    }
    if (values.shortDescription.trim().length < 10) {
      errors.shortDescription = "Short description must be at least 10 characters.";
    }
    if (values.description.trim().length < 20) {
      errors.description = "Full description must be at least 20 characters.";
    }
  }

  if (step === 2) {
    const duration = Number(values.courseDuration);
    const cpw = Number(values.classesPerWeek);
    const cDur = Number(values.classDuration);

    if (!values.courseDuration.trim() || !Number.isFinite(duration) || duration <= 0) {
      errors.courseDuration = "Enter a course duration greater than 0.";
    }
    if (!["weeks", "months", "hours"].includes(values.durationUnit)) {
      errors.durationUnit = "Choose a valid duration unit.";
    }
    if (!values.classesPerWeek.trim() || !Number.isFinite(cpw) || cpw <= 0) {
      errors.classesPerWeek = "Enter at least 1 class per week.";
    } else if (cpw > 14) {
      errors.classesPerWeek = "Classes per week cannot exceed 14.";
    }
    if (!values.classDuration.trim() || !Number.isFinite(cDur) || cDur <= 0) {
      errors.classDuration = "Enter the duration of each class in minutes.";
    } else if (cDur > 480) {
      errors.classDuration = "Single class duration cannot exceed 480 minutes.";
    }
  }

  if (step === 3) {
    const base = Number(values.basePrice);
    if (values.basePrice.trim() === "" || !Number.isFinite(base) || base < 0) {
      errors.basePrice = "Enter a valid non-negative course fee in INR.";
    }
    if (values.registrationFee.trim() !== "") {
      const reg = Number(values.registrationFee);
      if (!Number.isFinite(reg) || reg < 0) {
        errors.registrationFee = "Registration fee must be a valid non-negative amount.";
      }
    }
  }

  return errors;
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
  const thumbnail =
    raw.thumbnail !== undefined
      ? raw.thumbnail
        ? String(raw.thumbnail).trim()
        : undefined
      : undefined;
  const hasThumbnail = "thumbnail" in raw;
  const hasLearningOutcomes = "learningOutcomes" in raw && raw.learningOutcomes !== undefined;
  const hasLearningMaterials = "learningMaterials" in raw && raw.learningMaterials !== undefined;
  const hasSyllabus = "syllabus" in raw && raw.syllabus !== undefined;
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
  if (courseType === "Exam Preparation" && (!examType || examType.length < 2)) {
    return {
      valid: false,
      error: "Please specify which exam this course prepares students for.",
    };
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

  const learningOutcomes = hasLearningOutcomes
    ? Array.isArray(raw.learningOutcomes)
      ? raw.learningOutcomes.map((s) => String(s).trim()).filter(Boolean)
      : []
    : undefined;

  const learningMaterials = hasLearningMaterials
    ? Array.isArray(raw.learningMaterials)
      ? raw.learningMaterials.map((s) => String(s).trim()).filter(Boolean)
      : []
    : undefined;

  const syllabus: SyllabusModule[] | undefined = hasSyllabus
    ? Array.isArray(raw.syllabus)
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
      : []
    : undefined;

  const normalizedExamType =
    courseType === "Exam Preparation" ? examType : undefined;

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
      examType: normalizedExamType,
      ...(hasThumbnail ? { thumbnail } : {}),
      ...(learningOutcomes !== undefined ? { learningOutcomes } : {}),
      ...(syllabus !== undefined ? { syllabus } : {}),
      prerequisites,
      targetAudience,
      courseDuration,
      durationUnit,
      classesPerWeek,
      classDuration,
      ...(learningMaterials !== undefined ? { learningMaterials } : {}),
      basePrice,
      currency: "INR",
      registrationFee,
      isFeatured: Boolean(raw.isFeatured),
      status,
    },
  };
}
