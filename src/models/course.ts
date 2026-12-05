import type { ObjectId } from "mongodb";

export type CourseLanguage = "English" | "French" | "German" | "Spanish";
export type CourseType = "General Language Learning" | "Exam Preparation";
export type CourseStatus = "draft" | "published" | "archived";
export type DurationUnit = "weeks" | "months" | "hours";

export interface SyllabusModule {
  title: string;
  topics: string[];
}

export interface CourseDocument {
  _id?: ObjectId;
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
  classDuration: number; // minutes
  learningMaterials: string[];
  basePrice: number;
  currency: "INR";
  registrationFee?: number;
  isFeatured: boolean;
  status: CourseStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}
