import Link from "next/link";
import type { Metadata } from "next";
import { BRAND, BROWSE_DAYS, BROWSE_FEE, COUPON_VALUE, REPLACEMENT_DAYS, UNLOCK_DAYS, UNLOCK_FEE_UNVERIFIED, UNLOCK_FEE_VERIFIED, FREE_NOW } from "@/lib/config";
import { inr } from "@/lib/format";
import { LegalPage, L, S, UL } from "@/components/Legal";

export const metadata: Metadata = { title: `Refund & Cancellation Policy · ${BRAND}` };

export default function Refunds() {
  return (
    <LegalPage
      title="Refund & Cancellation Policy"
      intro={<p>This policy covers payments made to <L k="businessName" /> for {BRAND}. Job seekers are never charged for listing or the skill test. All our products are digital services; nothing is shipped.{FREE_NOW && " Right now only the joining fee is charged; the plan, unlock and course sections apply to payments made earlier and to any prices we bring back later."}</p>}
    >
      <S n={1} title="Browsing plan">
        <UL items={[
          <>The {inr(BROWSE_FEE)} plan runs for {BROWSE_DAYS} days from payment and does not auto-renew. You can cancel any time simply by not paying for the next period.</>,
          "If you have not viewed any profile, you can ask for a full refund within 48 hours of payment.",
          "After that, or once profiles have been viewed, the plan is not refundable for the remaining days.",
        ]} />
      </S>

      <S n={2} title="Contact unlocks">
        <UL items={[
          <>An unlock ({inr(UNLOCK_FEE_VERIFIED)} verified / {inr(UNLOCK_FEE_UNVERIFIED)} unverified) is used as soon as the contact details are shown, so it is not refundable.</>,
          <>Exception: if the mobile number and email shown are both wrong or unreachable, tell us within 7 days. We will check, and either give you a free unlock of another profile or refund that unlock. Unlocks last {UNLOCK_DAYS} days.</>,
        ]} />
      </S>

      <S n={3} title="Joining fee">
        <UL items={[
          "The joining fee becomes due when you confirm a hire's joining on your dashboard (or we confirm it with the job seeker).",
          <>If a Tested &amp; Verified hire leaves within {REPLACEMENT_DAYS} days, we offer a free replacement instead of a refund, as set out in our <Link className="underline" href="/terms">Terms of Use</Link>.</>,
          "If the person never actually joined, or the joining was recorded by mistake, tell us within 15 days and we will cancel the invoice or refund the fee in full.",
        ]} />
      </S>

      <S n={4} title="Training courses">
        <UL items={[
          "Live batches: full refund if you cancel at least 48 hours before the first session; no refund after the batch starts.",
          "Self-paced courses: full refund within 7 days of purchase if you have completed less than 20% of the lessons.",
        ]} />
      </S>

      <S n={5} title="Coupons">
        <p>The {inr(COUPON_VALUE)} joining coupon is a free reward. It cannot be exchanged for cash or refunded, and lost or expired coupons are not replaced.</p>
      </S>

      <S n={6} title="Duplicate or failed payments">
        <p>If you were charged twice, or money left your account but the payment shows as failed, we refund the extra amount in full. Most failed payments are reversed automatically by the bank or Razorpay within 5 to 7 working days.</p>
      </S>

      <S n={7} title="How to ask for a refund">
        <p>Email <L k="email" /> from your registered email with your invoice number and the reason. We reply within 2 working days. Approved refunds go back to the original payment method within 5 to 7 working days. We also issue a credit note for the refunded amount.</p>
      </S>

      <S n={8} title="Delivery of services">
        <p>Plans and unlocks are activated on your account immediately after a successful payment. If a paid service is not active within 24 hours, write to us and we will activate it or refund you.</p>
      </S>
    </LegalPage>
  );
}
