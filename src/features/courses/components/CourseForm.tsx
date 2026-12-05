"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Send,
  Eye,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import type {
  CourseDTO,
  CourseLanguage,
  CourseStatus,
  CourseType,
  DurationUnit,
  SyllabusModule,
} from "../types/course.types";
import { slugifyCourseTitle } from "../schemas/course.schema";

interface CourseFormProps {
  mode: "create" | "edit";
  initialCourse?: CourseDTO;
}

export function CourseForm({ mode, initialCourse }: CourseFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialCourse?.title ?? "");
  const [slug, setSlug] = useState(initialCourse?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialCourse?.slug));
  const [shortDescription, setShortDescription] = useState(initialCourse?.shortDescription ?? "");
  const [description, setDescription] = useState(initialCourse?.description ?? "");

  const [language, setLanguage] = useState<CourseLanguage | string>(
    initialCourse?.language ?? "French"
  );
  const [courseType, setCourseType] = useState<CourseType>(
    initialCourse?.courseType ?? "General Language Learning"
  );
  const [level, setLevel] = useState(initialCourse?.level ?? "Beginner");
  const [examType, setExamType] = useState(initialCourse?.examType ?? "");

  const [prerequisites, setPrerequisites] = useState(initialCourse?.prerequisites ?? "");
  const [targetAudience, setTargetAudience] = useState(initialCourse?.targetAudience ?? "");

  const [learningOutcomes, setLearningOutcomes] = useState<string[]>(
    initialCourse?.learningOutcomes?.length ? initialCourse.learningOutcomes : [""]
  );
  const [learningMaterials, setLearningMaterials] = useState<string[]>(
    initialCourse?.learningMaterials?.length ? initialCourse.learningMaterials : [""]
  );
  const [syllabus, setSyllabus] = useState<SyllabusModule[]>(
    initialCourse?.syllabus?.length
      ? initialCourse.syllabus
      : [{ title: "", topics: [""] }]
  );

  const [courseDuration, setCourseDuration] = useState(
    initialCourse?.courseDuration ? String(initialCourse.courseDuration) : ""
  );
  const [durationUnit, setDurationUnit] = useState<DurationUnit>(
    initialCourse?.durationUnit ?? "weeks"
  );
  const [classesPerWeek, setClassesPerWeek] = useState(
    initialCourse?.classesPerWeek ? String(initialCourse.classesPerWeek) : ""
  );
  const [classDuration, setClassDuration] = useState(
    initialCourse?.classDuration ? String(initialCourse.classDuration) : ""
  );

  const [basePrice, setBasePrice] = useState(
    initialCourse?.basePrice !== undefined ? String(initialCourse.basePrice) : ""
  );
  const [registrationFee, setRegistrationFee] = useState(
    initialCourse?.registrationFee !== undefined ? String(initialCourse.registrationFee) : ""
  );

  const [thumbnail, setThumbnail] = useState(initialCourse?.thumbnail ?? "");
  const [isFeatured, setIsFeatured] = useState(initialCourse?.isFeatured ?? false);
  const [status, setStatus] = useState<CourseStatus>(initialCourse?.status ?? "draft");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyCourseTitle(val));
    }
  };

  const submitCourse = async (targetStatus: CourseStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const payload = {
        title,
        slug: slug || slugifyCourseTitle(title),
        shortDescription,
        description,
        language,
        courseType,
        level,
        examType: examType.trim() || undefined,
        thumbnail: thumbnail.trim() || undefined,
        learningOutcomes: learningOutcomes.map((s) => s.trim()).filter(Boolean),
        syllabus: syllabus
          .map((m) => ({
            title: m.title.trim(),
            topics: m.topics.map((t) => t.trim()).filter(Boolean),
          }))
          .filter((m) => m.title.length > 0),
        prerequisites: prerequisites.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        courseDuration: Number(courseDuration),
        durationUnit,
        classesPerWeek: Number(classesPerWeek),
        classDuration: Number(classDuration),
        learningMaterials: learningMaterials.map((s) => s.trim()).filter(Boolean),
        basePrice: Number(basePrice),
        currency: "INR",
        registrationFee: registrationFee !== "" ? Number(registrationFee) : undefined,
        isFeatured,
        status: targetStatus,
      };

      const url =
        mode === "create"
          ? "/api/admin/courses"
          : `/api/admin/courses/${initialCourse!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to save course.");
        setSaving(false);
        return;
      }

      setStatus(targetStatus);
      setSuccessMsg(
        targetStatus === "published"
          ? "Course published successfully!"
          : "Course saved as draft."
      );
      setSaving(false);

      if (mode === "create" && data.course?.id) {
        router.push(`/admin/courses/${data.course.id}`);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("Network error while saving course.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Basic Information */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">1. Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Course Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., French DELF B1 Intensive Preparation"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">URL Slug *</label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugifyCourseTitle(e.target.value));
              }}
              placeholder="french-delf-b1-intensive"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1.5">Short Description *</label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise 1–2 line summary shown on course cards"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
          />
        </div>
      </section>

      {/* 2. Course Classification */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">2. Course Classification</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Language *</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="English">English</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Spanish">Spanish</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Course Type *</label>
            <select
              value={courseType}
              onChange={(e) => setCourseType(e.target.value as CourseType)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="General Language Learning">General Language Learning</option>
              <option value="Exam Preparation">Exam Preparation</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Level *</label>
            <input
              type="text"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="Beginner, B1, IELTS Band 7+, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Exam Type (Optional)</label>
            <input
              type="text"
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              placeholder="IELTS, DELF, Goethe-Zertifikat, DELE"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 3. Course Description */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">3. Course Description & Audience</h2>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1.5">Full Description *</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed overview of the curriculum, methodology, and live practice format..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Prerequisites</label>
            <input
              type="text"
              value={prerequisites}
              onChange={(e) => setPrerequisites(e.target.value)}
              placeholder="e.g., No prior knowledge required / A2 level completed"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Target Audience</label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., University applicants, working professionals"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 4. Learning Outcomes */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#09265D]">4. Learning Outcomes</h2>
          <button
            type="button"
            onClick={() => setLearningOutcomes([...learningOutcomes, ""])}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Outcome
          </button>
        </div>
        <div className="space-y-2.5">
          {learningOutcomes.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...learningOutcomes];
                  next[idx] = e.target.value;
                  setLearningOutcomes(next);
                }}
                placeholder={`Outcome ${idx + 1}`}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              {learningOutcomes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLearningOutcomes(learningOutcomes.filter((_, i) => i !== idx))}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 5. Syllabus */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#09265D]">5. Syllabus Modules</h2>
          <button
            type="button"
            onClick={() => setSyllabus([...syllabus, { title: "", topics: [""] }])}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2458CC] hover:text-[#09265D] cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Module
          </button>
        </div>
        <div className="space-y-4">
          {syllabus.map((mod, mIdx) => (
            <div key={mIdx} className="p-4 rounded-2xl bg-[#F5F8FF] border border-slate-200 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={mod.title}
                  onChange={(e) => {
                    const next = [...syllabus];
                    next[mIdx] = { ...next[mIdx], title: e.target.value };
                    setSyllabus(next);
                  }}
                  placeholder={`Module ${mIdx + 1} Title`}
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                />
                {syllabus.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSyllabus(syllabus.filter((_, i) => i !== mIdx))}
                    className="p-2 rounded-xl text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="pl-3 space-y-2">
                {mod.topics.map((topic, tIdx) => (
                  <div key={tIdx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => {
                        const next = [...syllabus];
                        const topics = [...next[mIdx].topics];
                        topics[tIdx] = e.target.value;
                        next[mIdx] = { ...next[mIdx], topics };
                        setSyllabus(next);
                      }}
                      placeholder={`Topic ${tIdx + 1}`}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    {mod.topics.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...syllabus];
                          next[mIdx] = {
                            ...next[mIdx],
                            topics: next[mIdx].topics.filter((_, i) => i !== tIdx),
                          };
                          setSyllabus(next);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const next = [...syllabus];
                    next[mIdx] = { ...next[mIdx], topics: [...next[mIdx].topics, ""] };
                    setSyllabus(next);
                  }}
                  className="text-[11px] font-bold text-[#2458CC] hover:underline cursor-pointer"
                >
                  + Add Topic
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Duration and Class Structure */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">6. Duration & Class Structure</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Course Duration *</label>
            <input
              type="number"
              min="1"
              value={courseDuration}
              onChange={(e) => setCourseDuration(e.target.value)}
              placeholder="e.g., 12"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Duration Unit *</label>
            <select
              value={durationUnit}
              onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
              <option value="hours">Hours</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Classes Per Week *</label>
            <input
              type="number"
              min="1"
              value={classesPerWeek}
              onChange={(e) => setClassesPerWeek(e.target.value)}
              placeholder="e.g., 3"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Class Duration (mins) *</label>
            <input
              type="number"
              min="15"
              value={classDuration}
              onChange={(e) => setClassDuration(e.target.value)}
              placeholder="e.g., 60"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-600">Included Learning Materials</label>
            <button
              type="button"
              onClick={() => setLearningMaterials([...learningMaterials, ""])}
              className="text-xs font-bold text-[#2458CC] cursor-pointer"
            >
              + Add Material
            </button>
          </div>
          {learningMaterials.map((mat, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={mat}
                onChange={(e) => {
                  const next = [...learningMaterials];
                  next[idx] = e.target.value;
                  setLearningMaterials(next);
                }}
                placeholder="e.g., Digital PDF workbook & mock exam pack"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
              {learningMaterials.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLearningMaterials(learningMaterials.filter((_, i) => i !== idx))}
                  className="p-2 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 7. Fees and Pricing */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">7. Fees & Pricing (INR)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Approved Course Fee (INR) *</label>
            <input
              type="number"
              min="0"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="Enter approved fee in INR"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Registration Fee (INR, Optional)</label>
            <input
              type="number"
              min="0"
              value={registrationFee}
              onChange={(e) => setRegistrationFee(e.target.value)}
              placeholder="Optional one-time registration fee"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 8. Course Image & 9. Publication Settings */}
      <section className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-4 shadow-xs">
        <h2 className="text-base font-extrabold text-[#09265D]">8 & 9. Course Image & Publication Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Thumbnail Image URL (Optional)</label>
            <input
              type="url"
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="flex items-center gap-3 pt-6">
            <input
              id="isFeatured"
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#2458CC]"
            />
            <label htmlFor="isFeatured" className="text-sm font-semibold text-slate-700">
              Feature this course in Explore Courses
            </label>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Current Status: <strong className="uppercase text-[#09265D]">{status}</strong>
        </p>
      </section>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs">
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          Preview Course
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => submitCourse("draft")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#2458CC] text-[#2458CC] hover:bg-[#F2F6FF] text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save as Draft
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => submitCourse("published")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2458CC] hover:bg-[#09265D] text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Publish Course
          </button>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-[#F2F6FF] text-[#2458CC] text-xs font-bold">
                Course Preview
              </span>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="text-2xl font-black text-[#09265D]">{title || "Untitled Course"}</h3>
            <p className="text-xs font-bold text-[#2458CC] uppercase">
              {language} • {courseType} • {level} {examType ? `• ${examType}` : ""}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">{shortDescription}</p>
            <p className="text-sm text-slate-700 whitespace-pre-line">{description}</p>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
              <span>
                Duration: <strong>{courseDuration || "—"} {durationUnit}</strong> ({classesPerWeek || "—"} classes/week)
              </span>
              <span className="text-lg font-black text-[#09265D]">
                ₹{Number(basePrice || 0).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
