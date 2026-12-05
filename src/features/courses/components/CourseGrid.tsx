import React from "react";
import type { CourseDTO } from "../types/course.types";
import { CourseCard } from "./CourseCard";
import { CourseEmptyState } from "./CourseEmptyState";

interface CourseGridProps {
  courses: CourseDTO[];
  baseHref?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
}

export function CourseGrid({
  courses,
  baseHref = "/student/courses",
  emptyTitle = "No matching courses found",
  emptyDescription = "Try adjusting your language, level, or search filters to discover available programs.",
  onResetFilters,
}: CourseGridProps) {
  if (courses.length === 0) {
    return (
      <CourseEmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={onResetFilters ? "Reset Filters" : undefined}
        onAction={onResetFilters}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          href={`${baseHref}/${course.slug}`}
        />
      ))}
    </div>
  );
}
