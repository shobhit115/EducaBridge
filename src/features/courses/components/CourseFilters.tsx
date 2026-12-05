"use client";

import React from "react";
import { Search, Filter } from "lucide-react";

interface CourseFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  language: string;
  onLanguageChange: (val: string) => void;
  courseType: string;
  onCourseTypeChange: (val: string) => void;
  level: string;
  onLevelChange: (val: string) => void;
  status?: string;
  onStatusChange?: (val: string) => void;
  maxPrice?: string;
  onMaxPriceChange?: (val: string) => void;
}

export function CourseFilters({
  search,
  onSearchChange,
  language,
  onLanguageChange,
  courseType,
  onCourseTypeChange,
  level,
  onLevelChange,
  status,
  onStatusChange,
  maxPrice,
  onMaxPriceChange,
}: CourseFiltersProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search courses, exams, or levels…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30 focus:border-[#2458CC]"
          />
        </div>

        <select
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
        >
          <option value="All">All Languages</option>
          <option value="English">English</option>
          <option value="French">French</option>
          <option value="German">German</option>
          <option value="Spanish">Spanish</option>
        </select>

        <select
          value={courseType}
          onChange={(e) => onCourseTypeChange(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
        >
          <option value="All">All Course Types</option>
          <option value="General Language Learning">General Language Learning</option>
          <option value="Exam Preparation">Exam Preparation</option>
        </select>

        <select
          value={level}
          onChange={(e) => onLevelChange(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#2458CC]/30"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Elementary">Elementary</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Upper Intermediate">Upper Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {(onStatusChange || onMaxPriceChange) && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            More Filters:
          </span>
          {onStatusChange && (
            <select
              value={status || "All"}
              onChange={(e) => onStatusChange(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          )}
          {onMaxPriceChange && (
            <select
              value={maxPrice || ""}
              onChange={(e) => onMaxPriceChange(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
            >
              <option value="">Any Price</option>
              <option value="5000">Up to ₹5,000</option>
              <option value="10000">Up to ₹10,000</option>
              <option value="20000">Up to ₹20,000</option>
              <option value="35000">Up to ₹35,000</option>
            </select>
          )}
        </div>
      )}
    </div>
  );
}
