// Ready-made job duty points that a job seeker can tap to add to a job, so nobody has to
// write their work from a blank box. Plain data, no AI: edit or add points here freely.
import { roleLevel } from "./roles";

export type DutyGroup = { id: string; label: string; icon: string; points: string[]; /** lowest and highest role level it suits (0 entry .. 5 leadership) */ levels: [number, number] };

export const DUTY_GROUPS: DutyGroup[] = [
  {
    id: "entries", label: "Daily accounting", icon: "🧾", levels: [0, 2],
    points: [
      "Recorded daily sales, purchase, payment and receipt vouchers in Tally Prime",
      "Maintained cash book, bank book and petty cash",
      "Prepared sales invoices and e-way bills",
      "Posted journal entries for expenses, provisions and adjustments",
      "Maintained ledgers of customers, vendors and expenses",
      "Kept stock records and matched them with the godown register",
      "Filed and organised bills, vouchers and supporting documents",
    ],
  },
  {
    id: "gst", label: "GST", icon: "🏛️", levels: [0, 4],
    points: [
      "Filed GSTR-1 and GSTR-3B every month",
      "Reconciled purchase register with GSTR-2B and claimed correct input tax credit",
      "Prepared GSTR-9 and GSTR-9C annual returns",
      "Generated e-invoices and e-way bills on the GST portal",
      "Followed up with vendors for missing GST invoices and mismatches",
      "Replied to GST notices and handled department queries",
      "Managed GST compliance for multiple GSTINs and states",
    ],
  },
  {
    id: "tds", label: "TDS & income tax", icon: "📑", levels: [0, 4],
    points: [
      "Deducted TDS on contractor, rent, professional and salary payments",
      "Deposited TDS on time and filed quarterly returns (24Q and 26Q)",
      "Issued Form 16 and Form 16A to employees and vendors",
      "Reconciled TDS with Form 26AS and AIS",
      "Calculated and paid advance tax every quarter",
      "Prepared data for income tax return and tax audit (Form 3CD)",
    ],
  },
  {
    id: "bank", label: "Banking & reconciliation", icon: "🏦", levels: [0, 3],
    points: [
      "Prepared monthly bank reconciliation statements (BRS)",
      "Reconciled customer and vendor ledgers and cleared differences",
      "Handled payments through net banking, NEFT and RTGS",
      "Managed cheque deposits, clearances and bank follow-ups",
      "Reconciled inter-company and branch accounts",
    ],
  },
  {
    id: "payables", label: "Payables & receivables", icon: "💸", levels: [0, 3],
    points: [
      "Checked vendor bills against purchase orders and GRNs before payment",
      "Prepared the weekly vendor payment list as per credit terms",
      "Followed up with customers for overdue payments and reduced outstanding",
      "Prepared monthly ageing reports of debtors and creditors",
      "Sent statements of account and balance confirmations to parties",
    ],
  },
  {
    id: "payroll", label: "Payroll & statutory", icon: "👥", levels: [0, 3],
    points: [
      "Processed monthly salary and prepared salary sheets",
      "Calculated and paid PF and ESI, and filed their monthly returns",
      "Paid professional tax and labour welfare fund on time",
      "Calculated full and final settlement for employees leaving the company",
    ],
  },
  {
    id: "closing", label: "Closing & reports", icon: "📊", levels: [1, 4],
    points: [
      "Closed books every month with accruals, prepaid and provisions",
      "Prepared monthly P&L, balance sheet and cash flow",
      "Prepared MIS reports for management in Excel",
      "Finalised yearly accounts and schedules for the statutory audit",
      "Calculated depreciation and maintained the fixed asset register",
      "Tracked expenses against budget and explained variances",
    ],
  },
  {
    id: "audit", label: "Audit & compliance", icon: "✅", levels: [1, 5],
    points: [
      "Coordinated with statutory, tax and internal auditors and closed their queries",
      "Conducted internal audits and reported process gaps",
      "Prepared documents for ROC and MCA filings",
      "Ensured on-time compliance of GST, TDS, PF, ESI and other due dates",
      "Set up checks and approvals to reduce errors and fraud",
      "Led statutory, stock and US group audits to clean closure",
      "Handled income tax and GST scrutiny, assessments and litigation with legal advisors",
    ],
  },
  {
    id: "team", label: "Managing a team", icon: "🧭", levels: [2, 5],
    points: [
      "Led a team of accountants and reviewed their work daily",
      "Trained new joiners on Tally, GST and company processes",
      "Planned work and deadlines for month-end and year-end closing",
      "Worked with sales, purchase and HR teams to fix billing and payment issues",
      "Moved accounting from manual work to Tally or ERP and saved hours each month",
    ],
  },
  {
    id: "finance", label: "Finance & strategy", icon: "📈", levels: [3, 5],
    points: [
      "Prepared annual budgets and rolling forecasts",
      "Managed cash flow and working capital",
      "Handled bank loans, CC limits and stock statements with banks",
      "Managed Letters of Credit (LC), SBLC and other trade finance",
      "Presented financial results to directors and the board",
      "Negotiated with vendors and banks to cut costs and interest",
      "Ran annual and mid-year budget cycles (5+7 and 9+3 forecasts)",
      "Prepared monthly MIS comparing actuals vs budget vs last month for senior management",
      "Tracked EBITDA and explained variances to the leadership team",
      "Led due diligence, fundraising or investor reporting",
      "Built the finance team and set accounting policies",
    ],
  },
  {
    id: "costing", label: "Costing & controls", icon: "🏭", levels: [2, 5],
    points: [
      "Did product-wise and unit-wise profitability studies to find margin leakage",
      "Corrected Bill of Materials (BOM) and standard costs",
      "Valued finished goods and WIP inventory at month-end",
      "Designed Internal Financial Controls (IFC) matrices and department SOPs",
      "Wrote SOPs for plant accounting, procure-to-pay (P2P) and inventory control",
      "Conducted physical stock audits for banks and fixed inventory gaps",
    ],
  },
  {
    id: "erp", label: "ERP & systems", icon: "🖥️", levels: [2, 5],
    points: [
      "Led SAP S/4HANA implementation for the finance module",
      "Moved accounts from Tally to MS Dynamics 365 or SAP",
      "Automated MIS reports with Excel Power Query and dashboards",
      "Fixed ERP workflows and master data errors across departments",
    ],
  },
];

/** The duty groups that suit a job title, and the rest. */
export function dutyGroupsFor(title: string): { fit: DutyGroup[]; more: DutyGroup[] } {
  const t = title.toLowerCase();
  const level = /cfo|director|\bvp\b|head|general manager|\bgm\b|controller/.test(t) ? 5
    : /manager|\blead\b/.test(t) ? 3
    : /senior/.test(t) ? 2
    : /executive|assistant|trainee|intern|clerk|junior/.test(t) ? 0
    : /accountant|accounts/.test(t) ? 1
    : roleLevel(title);
  const fits = (g: DutyGroup) => level >= g.levels[0] && level <= g.levels[1];
  return { fit: DUTY_GROUPS.filter(fits), more: DUTY_GROUPS.filter((g) => !fits(g)) };
}
