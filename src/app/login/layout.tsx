import type { Metadata } from "next";
import { BRAND } from "@/lib/config";

export const metadata: Metadata = {
  title: `Log in or create a free account · ${BRAND}`,
  description: "Log in with a code sent to your email. Job seekers can apply for free, and employers can post jobs and find tested accountants.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
