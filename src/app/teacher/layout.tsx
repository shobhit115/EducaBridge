import React from "react";
import { TeacherLayout } from "@/components/teacher/layout/TeacherLayout";

export default function TeacherRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TeacherLayout>{children}</TeacherLayout>;
}
