"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/website/Navbar";
import Footer from "@/components/website/Footer";

const DASHBOARD_PREFIXES = ["/admin", "/student", "/teacher"];
const SEA_FLOOR_PATHS = new Set(["/", "/courses", "/about", "/contact", "/signin"]);

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboard = DASHBOARD_PREFIXES.some((p) => pathname.startsWith(p));

  if (isDashboard) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 flex flex-col">{children}</main>
      <Footer showSeaFloor={SEA_FLOOR_PATHS.has(pathname)} />
    </>
  );
}
