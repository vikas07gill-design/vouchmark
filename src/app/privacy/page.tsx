import Link from "next/link";
import type { Metadata } from "next";
import { BRAND, DOMAIN, LEGAL } from "@/lib/config";
import { LegalPage, L, S, UL } from "@/components/Legal";

export const metadata: Metadata = { title: `Privacy Policy · ${BRAND}` };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={<p>{BRAND} ({DOMAIN}) is run by <L k="businessName" /> (&quot;{BRAND}&quot;, &quot;we&quot;, &quot;us&quot;). This policy explains what personal data we collect from job seekers and employers, why, who we share it with, and the rights you have under India&apos;s Digital Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and the Information Technology Act, 2000 and its rules. By creating an account you give us your consent to process your data as described here.</p>}
    >
      <S n={1} title="Data we collect">
        <p><b>Everyone:</b> name, email address, mobile number, login codes and session cookies, and basic technical data such as IP address, browser and pages visited.</p>
        <p><b>Job seekers:</b> profile and resume details (experience, education, skills, current and expected salary, location, notice period), a passport-style photo, skill-test scores and the salary slab we assign, interview slots, chat messages with employers, &quot;I Joined&quot; records, and any documents you upload to My Documents (for example payslips, Form 16, certificates, joining and relieving letters).</p>
        <p><b>Employers:</b> company name, contact person, GSTIN and billing address, jobs posted, profiles browsed and unlocked, hiring-board notes, chat messages, invoices and payment records.</p>
        <p><b>Payments:</b> we keep a record of each payment (amount, date, invoice). Once online payments are switched on, card, UPI and net-banking details are collected and processed by our payment gateway (Razorpay), not by us. We never store your full card number, CVV or UPI PIN.</p>
      </S>

      <S n={2} title="Why we use it">
        <UL items={[
          "To create and secure your account and send one-time login codes by email, or by SMS when mobile login is offered.",
          "To show job seeker profiles to employers, run skill tests, assign salary slabs and verify documents you ask us to verify.",
          "To let employers browse profiles, unlock contact details, chat, schedule interviews and track joinings.",
          "To bill employers, issue invoices, send payment reminders and pay out joining coupons.",
          "To send service messages such as interview reminders, unlock expiry and billing notices.",
          "To prevent fraud and misuse, and to meet legal, tax and accounting obligations.",
          "To improve the platform using aggregated, non-identifying usage data.",
        ]} />
        <p>We do not sell your personal data, and we do not use it for third-party advertising.</p>
      </S>

      <S n={3} title="What employers and the public can see">
        <UL items={[
          <>Your mobile number and email are <b>hidden from every employer</b> until that employer pays to unlock your profile. An unlock lasts 30 days and can be renewed.</>,
          "Chat messages are masked so phone numbers and emails cannot be shared before an unlock.",
          <>Your public resume link (<code>{DOMAIN}/r/…</code>) never shows your phone number or email. Anyone you send the link to can see the rest of that resume.</>,
          <>Documents in My Documents are <b>private by default</b>. Payslips and Form 16 are shared only when you choose to share a specific document with a specific company, and only for the number of days you pick. You can stop sharing at any time.</>,
        ]} />
      </S>

      <S n={4} title="Who we share data with">
        <p>We share data only as needed to run the service, with service providers bound to keep it confidential:</p>
        <UL items={[
          "Hosting and database: Hostinger (servers in their data centres).",
          "Email delivery: our email provider for login codes and notices.",
          "SMS delivery: an Indian SMS provider (such as MSG91) for login codes, when SMS is enabled.",
          "Payments: Razorpay, for collecting employer payments once online payments are switched on.",
          "Employers you are shown to or choose to share with, as described in section 3.",
          "Government authorities, courts or law enforcement when the law requires it.",
        ]} />
      </S>

      <S n={5} title="How long we keep it">
        <p>We keep your account data while your account is active. If you delete your account we remove or anonymise your profile, photo and documents within 30 days, except records we must keep by law (for example invoices and payment records, kept for 8 years under GST and income-tax rules) or need to resolve a dispute. Login codes expire within minutes and are not kept.</p>
      </S>

      <S n={6} title="Your rights">
        <p>Under the DPDP Act you can:</p>
        <UL items={[
          "Ask for a summary of the personal data we hold about you and who we have shared it with.",
          "Correct, complete or update your data (most of it you can edit yourself in your profile).",
          "Withdraw consent and ask us to erase your data. Withdrawing consent stops future processing but does not undo what was done before.",
          "Nominate another person to exercise your rights if you die or become unable to.",
          "Raise a grievance with us, and if it is not resolved, complain to the Data Protection Board of India.",
        ]} />
        <p>Write to <L k="grievanceEmail" /> from your registered email to use any of these rights. We reply within 30 days.</p>
      </S>

      <S n={7} title="Cookies">
        <p>We use only essential cookies: one that keeps you signed in, and one that protects the owner area. We do not use advertising or cross-site tracking cookies. If you block cookies you will not be able to sign in.</p>
      </S>

      <S n={8} title="Security">
        <p>Data travels over HTTPS, accounts are protected by one-time codes instead of reusable passwords, and access to personal data inside {BRAND} is limited by role. No system is perfectly secure; if a breach affects your personal data we will tell you and the Data Protection Board as the law requires.</p>
      </S>

      <S n={9} title="Children">
        <p>{BRAND} is for people aged 18 and above. We do not knowingly collect data from children. If you believe a child has signed up, write to us and we will delete the account.</p>
      </S>

      <S n={10} title="Grievance Officer">
        <p><L k="grievanceOfficer" />, <L k="businessName" /><br />{LEGAL.address && <><L k="address" /><br /></>}Email: <L k="grievanceEmail" /></p>
        <p>We acknowledge complaints within 24 hours and resolve them within 15 days.</p>
      </S>

      <S n={11} title="Changes to this policy">
        <p>If we make a material change we will update the date above and notify you by email or on your dashboard before the change takes effect. See also our <Link className="underline" href="/terms">Terms of Use</Link>.</p>
      </S>
    </LegalPage>
  );
}
