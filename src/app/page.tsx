"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { homeFor } from "@/components/RoleGate";

// Entry point: logged-in users go to their portal, everyone else to the login screen.
export default function Root() {
  const { ready, role } = useStore();
  const router = useRouter();
  useEffect(() => {
    if (ready) router.replace(role ? homeFor(role) : "/login");
  }, [ready, role, router]);
  return null;
}
