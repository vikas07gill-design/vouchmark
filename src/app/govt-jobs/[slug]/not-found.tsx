import Link from "next/link";
import { Card } from "@/components/ui";

/** Shown with a real 404 status, so Google drops removed notices. */
export default function GovtJobNotFound() {
  return (
    <Card className="mx-auto max-w-lg space-y-2 text-center">
      <h1 className="text-xl font-bold">Notice not found</h1>
      <p className="text-sm text-slate-600">This government job notice may have closed or been removed.</p>
      <Link href="/govt-jobs" className="font-semibold text-navy underline">See all government jobs</Link>
    </Card>
  );
}
