// The parts of the server's data the app uses. Full types live in the website code (src/lib/types.ts).
export type Role = "candidate" | "company";

export type Job = {
  id: string; companyId: string; company: string; city: string; role: string;
  skills: string[]; openings: number; urgency: string; createdAt: string; details?: string;
  applied?: boolean; stage?: string | null;
};

export type ChatMsg = { id: string; at: string; from: "company" | "candidate"; text: string };
export type Hiring = {
  id: string; candidateId: string; companyId: string; requirementId?: string;
  company: string; role: string; stage: string; messages: ChatMsg[];
  offer?: { monthlySalary: number; joiningDate: string; designation: string; note?: string };
  createdAt: string; updatedAt: string;
};

export type Candidate = {
  id: string; role: string; city: string; experienceYears: number; skills: string[];
  expectedSalary: number; status: string; shareCode?: string;
  contact: { fullName: string; phone: string; email: string; currentEmployer: string };
  resume?: { summary?: string; headline?: string };
};

export type Company = {
  id: string; name: string; city: string; contactName: string; phone: string; email: string; approved?: boolean;
  subscription?: { plan: string; start: string; end: string };
};

export type View = {
  requirements: Job[]; candidates: Candidate[]; companies: Company[]; hirings: Hiring[];
  pendingEmail?: string; pendingPhone?: string;
};

export type Me = { role: Role | null; id: string | null; signupPending: boolean; view: View };
