import { OPEN_GROUPS } from "@/lib/focus";

// <option>s for a Role <select>, only the fields open right now (see focus.ts).
// Keeps a saved role that is not in the list so old profiles still show it.
export function RoleOptions({ current }: { current?: string }) {
  const known = OPEN_GROUPS.some((g) => g.roles.includes(current ?? ""));
  return (
    <>
      {current && !known && <option value={current}>{current}</option>}
      {OPEN_GROUPS.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </optgroup>
      ))}
    </>
  );
}
