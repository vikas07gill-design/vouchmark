import type { OutsideJob } from "./outsideJobs";

// Open accounts jobs picked by hand from companies' own career pages. Apply opens the company's page.
// Each link was opened and found open on CHECKED. A job drops off after its last date, or
// SHOW_DAYS after CHECKED when the company gives none. After checking the links again, update CHECKED.
const CHECKED = "2026-12-28";
const SHOW_DAYS = 30;

type Picked = Omit<OutsideJob, "source"> & { lastDate: string };

const PICKED: Picked[] = [
  { id: "company-attero-98220", title: "Accounts Executive (TDS and GST)", company: "Attero Recycling", city: "Noida", salary: "", snippet: "2 to 3 years' experience. TDS returns, GST and invoice processing.", postedAt: "2026-11-27", lastDate: "",
    url: "https://attero.keka.com/careers/jobdetails/98220" },
  { id: "company-starclinch-exec", title: "Accounts Executive", company: "StarClinch", city: "New Delhi (Okhla)", salary: "₹15,000 – ₹25,000 / month", snippet: "0 to 1 year's experience. Daily accounts, bank reconciliation and reports.", postedAt: "2026-04-01", lastDate: "",
    url: "https://starclinch.zohorecruit.in/jobs/Careers/69369000000248142/Accounts-Executive" },
  { id: "company-starclinch-intern", title: "Accounts Intern (fresher)", company: "StarClinch", city: "New Delhi (Okhla)", salary: "", snippet: "Internship for freshers. Bookkeeping and bills in Zoho Books, at the office.", postedAt: "2026-08-04", lastDate: "",
    url: "https://starclinch.zohorecruit.in/jobs/Careers/69369000007770003/Accounts-Intern" },
  { id: "company-exl-15089", title: "Accounts Payable Associate", company: "EXL", city: "Noida", salary: "", snippet: "0 to 3 years' experience, commerce graduate. Night shifts.", postedAt: "2026-06-05", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/15089/" },
  { id: "company-exl-23840", title: "Assistant Manager, Investment Accounting", company: "EXL", city: "Noida", salary: "", snippet: "3 to 6 years' experience. Investment accounting and reporting for insurance clients.", postedAt: "2026-12-22", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/23840/" },
  { id: "company-exl-23484", title: "Lead Assistant Manager, Finance Operations", company: "EXL", city: "Noida", salary: "", snippet: "3 to 6 years' experience. Expense accounting and month-end close.", postedAt: "2026-12-08", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/23484/" },
  { id: "company-exl-23160", title: "Assistant Manager, Record to Report", company: "EXL", city: "Noida", salary: "", snippet: "3 to 6 years' experience. Ledger accounting and month-end close for insurance.", postedAt: "2026-11-26", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/23160/" },
  { id: "company-genpact-JR10042988", title: "Specialist, Accounts Payable", company: "Genpact", city: "Noida", salary: "", snippet: "Invoice processing and payment checks. Work from office.", postedAt: "2026-12-24", lastDate: "2027-02-04",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-India-Pegasus-2-Plot-A-8A-Noida-UP/Specialist---F-A---AP-4A_JR10042988-1" },
  { id: "company-genpact-JR10043081", title: "Senior Associate, Accounts Payable", company: "Genpact", city: "Noida", salary: "", snippet: "Invoice checks, payment runs and vendor follow-up. Hybrid.", postedAt: "2026-12-24", lastDate: "2027-02-04",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-India-Stellar-STPI-Noida/Sr-Associate---F-A---AP-5B_JR10043081" },
  { id: "company-genpact-JR10042428", title: "Associate, Billing and Invoicing", company: "Genpact", city: "Noida", salary: "", snippet: "Billing, invoice corrections and customer queries. Hybrid.", postedAt: "2026-12-22", lastDate: "2027-02-02",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-GIPLAssotech-Business-CresterraPlot-22Sec-135-Noida/Associate---F-A---I2C-5A_JR10042428" },
  { id: "company-genpact-JR10042639", title: "Specialist, Record to Report (4B)", company: "Genpact", city: "Gurugram", salary: "", snippet: "Month-end close, trial balance and reconciliations. Hybrid.", postedAt: "2026-12-23", lastDate: "2027-02-03",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-India-DLF-Commercial-Building-3-Phase-V-Gurugram/Specialist---F-A---R2R-4B_JR10042639" },
  { id: "company-genpact-JR10038180", title: "Specialist, Record to Report (4A)", company: "Genpact", city: "Gurugram", salary: "", snippet: "Record to report work in finance and accounts. Hybrid.", postedAt: "2026-12-21", lastDate: "2027-02-01",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-India-DLF-Commercial-Building-3-Phase-V-Gurugram/Specialist---F-A---R2R-4A_JR10038180" },
  { id: "company-oxane-680", title: "Senior Associate, Accounts Payable and Treasury", company: "Oxane Partners", city: "Gurugram", salary: "", snippet: "Accounts payable, treasury and banking. Full time.", postedAt: "2026-09-17", lastDate: "",
    url: "https://oxanepartners.zohorecruit.in/jobs/Careers/4750000021484350/Senior-Associate---Accounts-Payable-Treasury-Banking" },
  { id: "company-oxane-679", title: "Associate / Senior Associate, Tax and Compliance", company: "Oxane Partners", city: "Gurugram", salary: "", snippet: "Direct and indirect tax work for India, UK and US companies.", postedAt: "2026-09-07", lastDate: "",
    url: "https://oxanepartners.zohorecruit.in/jobs/Careers/4750000021484320/Associate-Senior-Associate---Tax-Compliance" },
  { id: "company-exl-19943", title: "Senior Executive, Accounts Receivable", company: "EXL", city: "Noida", salary: "", snippet: "3 to 8 years' experience. Payment matching, reconciliation and overdue follow-up.", postedAt: "2026-12-18", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/19943/" },
  { id: "company-exl-23793", title: "Senior Executive, Accounts Payable", company: "EXL", city: "Noida", salary: "", snippet: "B.Com. Invoice matching, vendor queries and account reconciliation.", postedAt: "2026-12-18", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/23793/" },
  { id: "company-exl-20424", title: "Senior Executive, Vendor Payments", company: "EXL", city: "Noida", salary: "", snippet: "Vendor payments, ledger reconciliation and payable reports.", postedAt: "2026-12-11", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/20424/" },
  { id: "company-exl-20475", title: "Executive, Accounts Payable", company: "EXL", city: "Noida", salary: "", snippet: "Commerce graduate with at least 18 months in accounts payable. Good Excel.", postedAt: "2026-09-22", lastDate: "",
    url: "https://fa-ewjt-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_2/job/20475/" },
  { id: "company-genpact-JR10042412", title: "Associate, Billing and Invoicing (Sector 135)", company: "Genpact", city: "Noida", salary: "", snippet: "Billing, invoice corrections and email queries.", postedAt: "2026-12-22", lastDate: "2027-02-02",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-India-ITES-SEZ-Building-No-7-Sector-135-Noida/Associate---F-A---I2C-5A_JR10042412" },
  { id: "company-genpact-JR10040027", title: "Specialist, Financial Planning and Analysis", company: "Genpact", city: "Gurugram", salary: "", snippet: "Financial statement analysis, reconciliations and month-end reports.", postedAt: "2026-12-09", lastDate: "2027-01-19",
    url: "https://genpact.wd108.myworkdayjobs.com/en-US/external_careers/job/1401-G-IndiaTower-ATRIL-Commercial-CenterSec-72-Gurugram/Specialist---F-A---FP-A-4A_JR10040027" },
];

const noDateEnd = new Date(Date.parse(CHECKED) + SHOW_DAYS * 86400000).toISOString().slice(0, 10);

/** Picked jobs still worth showing on this day (YYYY-MM-DD, India), newest first. */
export function pickedJobs(today: string): OutsideJob[] {
  return PICKED.filter((j) => (j.lastDate || noDateEnd) >= today)
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .map((j) => ({ id: j.id, source: "company", title: j.title, company: j.company, city: j.city, salary: j.salary, snippet: j.snippet, postedAt: j.postedAt, url: j.url }));
}
