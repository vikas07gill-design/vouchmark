import { Card, PostedAgo, cx } from "./ui";

/** One layout for every job card: title, company and city, salary, details, then a line with a note and the button. */
export function JobCard({ title, company, place, corner, postedAt, salary, children, note, action }: {
  title: string; company: React.ReactNode; place: string; corner?: React.ReactNode; postedAt?: string; salary?: string; children?: React.ReactNode; note: string; action: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-4 !p-4 sm:!p-6">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h3 className="t-card min-w-0">{title}</h3>
          {corner ?? (postedAt && <span className="hidden shrink-0 sm:block"><PostedAgo date={postedAt} /></span>)}
        </div>
        <p className="t-small mt-1 text-slate-600">{company} · {place}</p>
        {/* Phones: on its own line, so a long job title keeps the full width. */}
        {postedAt && <div className={cx("mt-2", !corner && "sm:hidden")}><PostedAgo date={postedAt} /></div>}
      </div>
      {salary && <p className="t-body font-semibold">{salary}</p>}
      {children}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-100 pt-4">
        <span className="t-label text-slate-500">{note}</span>
        {action}
      </div>
    </Card>
  );
}
