import { ROLE_GROUPS } from "@/lib/roles";

// <option>s for a Role <select>, grouped (Accounts, Tax & audit, Finance, Leadership).
// Keeps a saved role that is no longer in the list so old profiles still show it.
export function RoleOptions({ current }: { current?: string }) {
  const known = ROLE_GROUPS.some((g) => g.roles.includes(current ?? ""));
  return (
    <>
      {current && !known && <option value={current}>{current}</option>}
      {ROLE_GROUPS.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.roles.map((r) => <option key={r} value={r}>{r}</option>)}
        </optgroup>
      ))}
    </>
  );
}
