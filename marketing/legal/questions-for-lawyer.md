> **DRAFT for lawyer review — not legal advice, not for publication.**
> Questions raised while drafting `terms-of-service.md`, `privacy-policy.md` and `cpa-partner-agreement.md` (2026-12-01). Each says where it arises, the common option the draft uses, and who answers: **Owner** (a fact or business choice) or **Lawyer** (legal judgement). Facts in the drafts come only from `launch/decisions.md`, `README.md`, `docs/ARCHITECTURE.md` and the billing design; nothing about the company has been assumed.

# Questions for the owner and the lawyer

## Before the lawyer can start (owner)

| # | Question | Where |
|---|---|---|
| O1 | Company legal name, entity type (LLC, corporation), state of formation and business address. | All three |
| O2 | Governing law state and court venue (usually the company's home state and county). | ToS §20, Partner §10 |
| O3 | Contact addresses: one support address, or separate `privacy@` and `legal@` aliases on the Google Workspace mailbox? | All three |
| O4 | Supabase region for the Prod project (`veritreo-prod`), so the privacy policy can say where data lives. | Privacy §5 |
| O5 | Which provider sends sign-in and invitation emails (Supabase SMTP): Resend or another? | Privacy §4 |
| O6 | What the Framer website collects: Framer analytics, any other analytics, cookie banner, newsletter form? | Privacy §2 |
| O7 | Stripe Tax: will VeriTreo collect sales tax (checklist item 12)? Decides the tax wording. | ToS §6 |
| O8 | Business days and time zone behind "reply within one business day". | ToS §10 |

## Terms of service

| # | Question | Draft uses | Who |
|---|---|---|---|
| Q-T1 | Liability cap and carve-outs. | Fees paid in the 12 months before the claim; carve-outs for payment obligations, indemnities, fraud. | Owner + Lawyer |
| Q-T2 | Is the "reasonable skill and care" promise plus "as is" disclaimer the right balance for small business buyers? | Both. | Lawyer |
| Q-T3 | Can the money-back guarantee be refused for abuse (for example repeated sign-ups under new firm names)? The app allows it once per firm, not once per person. | Bracketed note. | Owner + Lawyer |
| Q-T4 | Automatic-renewal laws (for example California's): do they apply to business-only sign-ups, and does the sign-up page need extra renewal wording or a reminder before annual renewals? | Renewal sentence plus note. | Lawyer |
| Q-T5 | Tax wording, once O7 is decided. | Two options. | Lawyer |
| Q-T6 | Notice period for list price changes. The founding step-up already has 60 and 30 days' emails. | 30 days, from the next billing period. | Owner |
| Q-T7 | Does the $100 referral credit expire, and what happens to unused credit on cancellation or refund? | No cash value; expiry left open. | Owner |
| Q-T8 | Mutual indemnity (customer data and misuse vs. our IP infringement), one-way, or none? | Mutual, bracketed. | Owner + Lawyer |
| Q-T9 | Any uptime commitment or service credits? | None at launch. | Owner |
| Q-T10 | May we name customers (name and logo) without asking? | Only with permission, bracketed. | Owner |
| Q-T11 | Courts or binding arbitration with a class-action waiver? | Courts in the home state. | Owner + Lawyer |
| Q-T12 | How is acceptance captured: the tick box at sign-up records the version and time. Is that enough for the firm (clickwrap), and how should invited users who never saw the sign-up page be bound (for example an acceptance line on the set-password page)? | Signer accepts for the firm; users bound through the firm. | Lawyer |
| Q-T13 | The firm's invoice emails go out "via VeriTreo" from our sending domain. Is the acceptable-use clause enough to place responsibility for recipients and content on the firm? | Yes, §4. | Lawyer |
| Q-T14 | Notice and suspension periods: 14 days to fix a breach; 90 days' notice if we shut down; 30 days' notice before ending free access; 30 days for material changes to terms. | As stated. | Owner |
| Q-T15 | Read-only firms' bill-inbox email is dropped without notifying the vendor (billing design §8). Should the terms say more? | Mentioned in §8. | Lawyer |

## Privacy policy

| # | Question | Draft uses | Who |
|---|---|---|---|
| Q-P1 | **International users.** Will VeriTreo accept firms outside the US (sign-up is open to anyone with a card)? If yes, GDPR / UK GDPR need legal bases, an EU/UK representative question, transfer safeguards and a DPA. Common option for a US launch: say the Service is intended for US businesses and add GDPR wording later. | US-focused, brackets for later. | Owner + Lawyer |
| Q-P2 | **US state privacy laws** (California CCPA/CPRA and others). VeriTreo is likely below the thresholds at launch, but as a processor for firms that may be covered, does it need service-provider wording anyway? | General rights section, no state sections. | Lawyer |
| Q-P3 | **Retention.** (a) Backup retention after deletion: depends on the Supabase plan and settings (common option: say "up to [N] days"; owner to confirm N for the Prod project). (b) Billing records after deletion: common option 7 years. (c) Support emails: common option 3 years. (d) The deletion record (firm name, ID, dates) kept indefinitely. | Placeholders. | Owner + Lawyer |
| Q-P4 | Age limit: 18 (business service) or 16. | 18 in the terms, [16/18] in the policy; pick one. | Owner |
| Q-P5 | **Data Processing Addendum.** Firms are controllers of their data and VeriTreo processes it for them. Publish a short DPA (common for B2B SaaS and often asked for by clients' clients), or rely on ToS §3? | Two options. | Owner + Lawyer |
| Q-P6 | Separate public sub-processor list with notice of changes, or the table in the policy? | Table in the policy. | Owner + Lawyer |
| Q-P7 | **Staff access to firm data.** Today the platform owner can't see firm data in the app, but operators can reach the database. Consent-based support access comes later. Is "only when needed for support the firm asks for, security, fixing problems or the law" accurate and sufficient? | Yes, as drafted. | Owner + Lawyer |
| Q-P8 | Cookie banner on the website, depending on O6. | None stated. | Lawyer |
| Q-P9 | Can we promise not to use Customer Data to train AI models? Note that support replies are AI-drafted (owner-sent): does the policy need to say support messages may be processed by an AI provider, and which one? | Bracketed promise. | Owner + Lawyer |
| Q-P10 | Live bank connections (after launch, item 21) will need the provider named and the policy updated before release. | Note only. | Owner |
| Q-P11 | Consultants' pay rates and gross pay are stored by firms. Any extra wording for employee or contractor pay data? | General Customer Data wording. | Lawyer |
| Q-P12 | Marketing emails to sign-ups: will the owner send any (product news, founding-offer reminders)? Opt-in or opt-out? | Unsubscribe link in each. | Owner |

## CPA partner agreement

| # | Question | Draft uses | Who |
|---|---|---|---|
| Q-C1 | **Is the programme lawful for CPAs as designed?** AICPA ET 1.520 bars commissions from attest clients and requires disclosure of referral fees; some states go further. The California Board of Accountancy says a licensee is "prohibited from accepting any fee or commission solely for referral of a client to a third party" (dca.ca.gov, checked 2026-12-01). If pure referral fees are barred in some states, does the programme need a different shape there (for example the CPA provides a service, or the benefit goes to the client instead)? | Partner confirms it is allowed; §6.4 fallback. | Lawyer |
| Q-C2 | **Disclosure clause and model letter** (§6.3, Schedule A): does it meet the strictest states (written, signed by the client, amount or basis, source, relationship)? Should VeriTreo require a copy? | Written disclosure, client acknowledgement line, copy on request. | Lawyer |
| Q-C3 | Where a partner can't accept commission: pass it to the client as extra credit, or pay nothing? (Passing it on is a new offer and needs the owner's decision.) | Two options. | Owner |
| Q-C4 | Commission base: after credits and excluding tax are drafted. Deduct Stripe fees? | Not decided. | Owner |
| Q-C5 | Annual plans: pay 20% of the annual payment in the following month, or spread it over 12 months (lower risk if the firm cancels and is refunded)? | Two options. | Owner |
| Q-C6 | Credit partners for firms that sign up without the link? | At our discretion, bracketed. | Owner |
| Q-C7 | Can a partner refer their own firm or a firm they control? | No, bracketed. | Owner |
| Q-C8 | Commission after the agreement ends: stop, or keep paying for firms already referred? | Two options. | Owner |
| Q-C9 | The Partners report shows each referred firm's status and amounts paid. Privacy policy §4 discloses this; is that enough, or should sign-up say so when a `ref` code is present? | Privacy policy disclosure. | Lawyer |
| Q-C10 | Payment method, payment date and any minimum payout. Form W-9 collected; 1099 "where the law requires" (confirm the current threshold). | ACH, 15th, optional minimum. | Owner + Lawyer |
| Q-C11 | Is a signed PDF per partner fine, or should it be click-through? Any registration as a referral or lead-generation business needed? | Signed agreement. | Lawyer |
| Q-C12 | Non-CPA partners (bookkeepers, consultants): same agreement without §6, or out of scope? | CPA-only. | Owner |

## The top questions to answer first

1. **O1, O2:** legal name, entity, address, governing law state. Every document needs them.
2. **Q-C1:** whether CPAs can accept the 20% commission at all in the states the owner will recruit in, and what to do where they can't (Q-C3). This decides the programme's shape.
3. **Q-P1:** US-only or international sign-ups. This decides how much GDPR wording and whether a DPA is needed (Q-P5).
4. **Q-T1:** the liability cap.
5. **Q-P3 and O4:** backup retention and data region for the Prod Supabase project, so the deletion promise is accurate.
6. **O7 / Q-T5:** Stripe Tax decision, for the tax wording.
7. **Q-T4 and Q-T12:** automatic-renewal wording on sign-up, and how invited users accept the terms. Both may need small app changes before launch.

## Sources checked

- California Board of Accountancy, "Commissions and Contingent Fees": https://dca.ca.gov/cba/consumers/commission-fees.shtml (checked 2026-12-01).
- AICPA Code of Professional Conduct, ET 1.520 (Commissions and Referral Fees Rule): text not retrieved; the lawyer should check the current version at pub.aicpa.org. State examples (Wisconsin Accy 1, Colorado 3 CCR 705-1, Illinois 68 Ill. Adm. Code 1430) came up in search results, not read in full.
