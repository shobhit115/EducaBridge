import type {
  CourseLanguage,
  CourseStatus,
  CourseType,
  DurationUnit,
  SyllabusModule,
} from "@/models/course";

export type { CourseLanguage, CourseStatus, CourseType, DurationUnit, SyllabusModule };

export interface CourseDTO {
  id: string;
  title: string;
  slug: string;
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
  currency: "INR";
  registrationFee?: number;
  isFeatured: boolean;
  status: CourseStatus;
  createdBy: string;
  batchCount?: number;
  openBatchCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseFilterParams {
  search?: string;
  language?: string;
  courseType?: string;
  level?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}
