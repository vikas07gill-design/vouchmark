import type { Metadata } from "next";
import { BRAND } from "@/lib/config";

export const metadata: Metadata = {
  title: `Accountant Salary Guide · ${BRAND}`,
  description: "Estimate the monthly salary for accounts and finance roles by experience and skills.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
