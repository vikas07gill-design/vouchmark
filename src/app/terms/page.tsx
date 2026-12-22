import Link from "next/link";
import type { Metadata } from "next";
import { LEGAL, BRAND, BROWSE_DAYS, BROWSE_FEE, COUPON_VALUE, DEFAULT_JOINING_FEE, DOMAIN, JOB_LIVE_DAYS, REPLACEMENT_DAYS, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, joiningFeeLabel, FREE_NOW } from "@/lib/config";
import { OVERDUE_PAUSE_DAYS } from "@/lib/engine";
import { inr } from "@/lib/format";
import { LegalPage, L, S, UL } from "@/components/Legal";

export const metadata: Metadata = { title: `Terms of Use · ${BRAND}` };

const FREE_PERIOD = `Right now the browsing plan and contact unlocks are free. Only the joining fee is charged. The plan and unlock prices below apply only after we end this free period and say so on the site, and you will not be charged for anything you unlocked while it was free.`;

export default function Terms() {
  return (
    <LegalPage
      title="Terms of Use"
      intro={<p>These terms are an agreement between you and <L k="businessName" />{LEGAL.entityType && <> ({LEGAL.entityType})</>}, which runs {BRAND} at {DOMAIN}. By creating an account or using the site you accept these terms, our <Link className="underline" href="/privacy">Privacy Policy</Link> and our <Link className="underline" href="/refund-policy">Refund &amp; Cancellation Policy</Link>. If you do not agree, please do not use {BRAND}.</p>}
    >
      <S n={1} title="What CareerChinta is">
        <p>{BRAND} is an online platform that connects job seekers with employers. We list job seeker profiles, run optional skill tests, assign salary slabs, and give employers paid tools to browse profiles, unlock contact details and hire. We are not the employer of any job seeker and we do not guarantee that any job seeker will be hired or that any employer will make an offer.</p>
      </S>

      <S n={2} title="Accounts">
        <UL items={[
          "You must be at least 18 years old and able to enter a binding contract under Indian law.",
          "You sign in with a one-time code sent to your email, or to your mobile when mobile login is offered. Keep access to them secure; you are responsible for activity on your account.",
          "Give true, current information. Employers must register with their real business name and, where they have one, their GSTIN.",
          "One person or business, one account. We may suspend accounts that are fake, duplicated or misused.",
        ]} />
      </S>

      <S n={3} title="For job seekers">
        <UL items={[
          "Creating a profile, taking the skill test and being listed are free.",
          "Your profile is shown to employers as Unverified until you pass our skill test, after which it shows as Tested & Verified with a badge and salary slab. Our test is an assessment of the skills shown on the day, not a guarantee of future performance.",
          "Do not upload documents that are forged, altered or belong to someone else. Documents you ask us to verify may be checked against the issuer.",
          <>When you join a company you found through {BRAND}, press &quot;I Joined&quot; on your dashboard. After the company confirms your joining and pays its joining fee, you receive a {inr(COUPON_VALUE)} movie or food coupon. Coupons have no cash value, cannot be transferred, and are subject to the coupon provider&apos;s own terms.</>,
          "Optional training courses on the Learn page are charged at the price shown on that page.",
          ...(FREE_NOW ? ["Right now all courses and live sessions are free."] : []),
        ]} />
      </S>

      <S n={4} title="For employers: fees">
        {FREE_NOW && <p className="font-semibold">{FREE_PERIOD}</p>}
        <UL items={[
          <><b>Job posting:</b> free for approved companies. A post stays up for {JOB_LIVE_DAYS} days, or longer while your browsing plan runs. You can unlock people who apply without a browsing plan.</>,
          <><b>Browsing plan:</b> {inr(BROWSE_FEE)} per month ({BROWSE_DAYS} days) to search and view all profiles with contact details hidden. The plan starts once your company account is approved. It renews only when you pay for the next period.</>,
          <><b>Contact unlock:</b> {inr(UNLOCK_FEE_VERIFIED)} per Tested &amp; Verified profile or {inr(UNLOCK_FEE_UNVERIFIED)} per Unverified profile. An unlock shows that person&apos;s mobile number and email for {UNLOCK_DAYS} days and can be renewed.</>,
          <><b>Joining fee:</b> when a job seeker you found or contacted through {BRAND} joins your company, you pay a joining fee of {joiningFeeLabel(DEFAULT_JOINING_FEE)} unless a different fee is shown on your dashboard or agreed in writing before the hire. The fee also applies if you hire that person outside {BRAND} within 12 months of first contacting them through {BRAND}, including for a different role or through a related company.</>,
          <><b>Replacement:</b> if a Tested &amp; Verified hire leaves or is let go within {REPLACEMENT_DAYS} days of joining, we help you find a replacement without a second joining fee, provided the joining fee was paid in full and on time.</>,
          <>All prices are in Indian Rupees and are charged in whole rupees. Until we are registered under GST, no GST is charged and we issue a plain invoice. Once we register, GST is added on top of company prices (plan, unlocks, joining fee), while course and live session prices for job seekers already include GST; every invoice then shows the GST charged. Discount codes are taken off before GST.</>,
          <>Unpaid invoices: if a joining fee or other amount is unpaid for more than {OVERDUE_PAUSE_DAYS} days after it falls due, your unlocks and browsing are paused until it is paid.</>,
          "We may change prices for future periods. Changes are shown on the site and do not affect a period you have already paid for.",
        ]} />
      </S>

      <S n={5} title="For employers: use of candidate data">
        <UL items={[
          "Use job seeker contact details and documents only to recruit for a genuine job at your own company. Do not sell, share, publish or add them to marketing lists.",
          "Do not try to get around contact masking or the joining fee, for example by asking for contact details in chat or hiring off the platform without telling us.",
          "Delete a job seeker's data you downloaded once you no longer need it for that hiring, or when they ask you to.",
          "You are responsible for your own hiring decisions, offer letters, background checks and compliance with labour laws.",
        ]} />
      </S>

      <S n={6} title="Things nobody may do">
        <UL items={[
          "Post false, misleading, discriminatory or illegal job ads, or ask job seekers for money.",
          "Harass, threaten or spam other users.",
          "Scrape, copy or bulk-download profiles, or use bots on the site.",
          "Upload malware or try to break into accounts or systems.",
          "Use the platform for anything unlawful under Indian law.",
        ]} />
      </S>

      <S n={7} title="Your content">
        <p>You own the content you upload. You give us a non-exclusive licence to host, display and process it only to run {BRAND} as described in our Privacy Policy. The {BRAND} name, logo, tests, badges and site design belong to us.</p>
      </S>

      <S n={8} title="Suspension and closing your account">
        <p>You can close your account at any time by writing to <L k="email" />. We may suspend or close an account that breaks these terms, after telling you why where we reasonably can. Fees already paid for a period are dealt with under our Refund &amp; Cancellation Policy; amounts already owed, including joining fees, stay payable.</p>
      </S>

      <S n={9} title="Disclaimers and limit of liability">
        <p>We work hard to keep the platform accurate and available, but it is provided &quot;as is&quot;. Profiles, salaries and documents are provided by users; we verify what we say we verify and nothing more. To the extent the law allows, our total liability to you for any claim is limited to the fees you paid us in the three months before the claim, and we are not liable for indirect losses such as lost profit or a hire that did not work out.</p>
      </S>

      <S n={10} title="Law and disputes">
        <p>These terms are governed by the laws of India. Please write to us first so we can try to resolve any problem. If it is not resolved within 30 days, {LEGAL.city ? <>the courts at <L k="city" /> have exclusive jurisdiction.</> : <>the dispute goes to the courts in India that have jurisdiction under law.</>}</p>
      </S>

      <S n={11} title="Changes and contact">
        <p>We may update these terms and will tell you about material changes by email or on your dashboard before they take effect. Questions: <L k="email" /> or see <Link className="underline" href="/contact">Contact Us</Link>.</p>
      </S>
    </LegalPage>
  );
}
