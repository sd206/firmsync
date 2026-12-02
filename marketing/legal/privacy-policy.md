> **DRAFT for lawyer review — not legal advice, not for publication.**
> First draft prepared by VeriTreo's AI copy writer on 2026-12-01 from the owner's recorded decisions (`launch/decisions.md`) and the product as built (`README.md`, `docs/ARCHITECTURE.md`, billing design). Words in [SQUARE BRACKETS] are unknowns or choices for the owner and lawyer. Notes in *italics* are drafting notes, to be removed before publication. Open questions are in `marketing/legal/questions-for-lawyer.md`.

# VeriTreo Privacy Policy

**Effective date:** [EFFECTIVE DATE]

This policy explains what personal information [COMPANY LEGAL NAME] ("VeriTreo", "we", "us") collects, why, who we share it with, and the choices you have. It covers the VeriTreo app at `app.veritreo.com`, our website at `veritreo.com`, and our support and partner programmes.

---

## 1. Two kinds of information

**Information your firm puts into VeriTreo.** Consulting firms use VeriTreo to run timesheets, invoices, payments, bills, expenses and reports. That information often includes personal information about the firm's staff, consultants, clients, client contacts and vendors. **The firm is in charge of it**: the firm decides what goes in, who can see it and how long it stays (within our deletion rules). We handle it on the firm's behalf, only to provide the Service. If you are a consultant, client or vendor of a firm that uses VeriTreo and you have a question about your information, please contact that firm first; we'll help the firm respond.

**Information we collect for ourselves.** To run our business we collect information about the people who sign up, use the app, contact support, visit our website or join our partner programme. For that information, we decide how it's used, as this policy describes.

## 2. What we collect

### When a firm signs up
- Firm name, the name and email of the person signing up, and the chosen plan (monthly or annual).
- How the firm found us: campaign tags in the sign-up link (`utm_*` values) and, if a partner referred the firm, the partner's referral code.
- The version of our terms the firm accepted, and when.
- **Card details go to Stripe, not to us.** Stripe collects the card and billing address. We receive and keep the Stripe customer and subscription IDs, the plan, seat counts, billing status and dates (for example, when the first payment was made and when the paid period ends).

### When people use the app
- **Account details:** name, email address, the firms a user belongs to and their role. Passwords are handled by our sign-in provider and stored only in hashed form; we can't see them.
- **What the firm enters (Customer Data):** for example clients and their billing emails, projects, consultants and their pay rates and client rates, timesheets and notes, invoices, payments, vendor bills, expenses and receipts, bank statement lines imported from files, and other uploaded files.
- **Email through VeriTreo:** invoices a firm emails to its clients (recipients, subject, message and the invoice PDF, plus a send history), and emails vendors send to the firm's bill-inbox address (sender, subject and attached files).
- **Activity records:** an audit log of who changed what and when, kept for the firm's admins.
- **Technical information:** IP address, browser and device details, pages requested and error logs, collected by our hosting and database providers when the app is used.
- **Cookies:** the app uses cookies that keep you signed in. They are needed for the app to work. [We do not use advertising or tracking cookies in the app.] *(Confirm with the developer before publishing.)*

### When you contact support
- Your message and email address, and, when you use the in-app Contact support form, your firm, your user account, the page you were on and your browser, so we can help faster.

### When you visit our website
- Our website runs on Framer. [It may use cookies or analytics to count visits and see which pages are used. DESCRIBE WHAT IS TURNED ON IN FRAMER, OR STATE THAT NO ANALYTICS ARE USED.] *(Owner to confirm what the Framer site collects; see Q-P8.)*

### When a CPA or adviser joins our partner programme
- Name, firm, contact details, referral code, and the payment and tax details needed to pay commissions (for example a W-9).

## 3. Why we use it

- **To provide the Service:** create the firm, sign users in, store and show the firm's data, send the emails the firm asks us to send, and keep each firm's data separate.
- **To bill:** charge the subscription, keep seat and storage counts in step with Stripe, apply founding prices and referral credits, and handle refunds and failed payments.
- **To send service emails:** sign-in links and invitations, storage warnings, billing and founding-price reminders, read-only and deletion notices, and important changes to the Service or these policies.
- **To support you:** answer questions and fix problems.
- **To keep VeriTreo secure:** prevent misuse, investigate problems and enforce our terms and sending limits.
- **To run the partner programme:** know which firms a partner referred and work out what they've earned.
- **To understand our marketing:** see which campaigns and partners bring sign-ups.
- **To follow the law.**

We don't sell personal information, and we don't use Customer Data for advertising. [We don't use Customer Data to train AI models.] *(Confirm; see Q-P9.)*

*(If the policy needs legal bases under GDPR or UK GDPR, add them here: contract, legitimate interests, legal obligation, consent. See Q-P1.)*

## 4. Who we share it with

### Service providers
We use these companies to run VeriTreo. They process information only for us and under contract.

| Provider | What they do for us | Information involved |
|---|---|---|
| Supabase | Database, sign-in and file storage | All app data and files, account details |
| Vercel | Hosting the app | Requests to the app, technical information, data passing through |
| Resend | Sending email from the app; receiving email sent to firms' bill-inbox addresses | Email addresses, email content and attachments |
| Stripe | Subscription billing and payments | Card and billing details, Stripe customer and subscription records |
| Google Workspace | Our support mailbox | Support emails and their contents |
| Framer | Hosting our website | Website visit information [as configured] |
| [SMTP PROVIDER, if not Resend] | Sending sign-in and invitation emails | Email addresses |

*(Keep this list in step with reality. Live bank connections are not offered at launch; when they are, add the provider, e.g. Stripe Financial Connections or Plaid. See Q-P10 on whether to publish a separate sub-processor page.)*

### Inside your firm
What a user can see depends on the role the firm gives them. For example, consultants see only their own timesheets and their own hours and pay; they never see client rates, invoices, other consultants or reports.

### Referring partners
If your firm signed up through a partner's referral link, the partner can see that your firm signed up, its subscription status, and the amounts your firm has paid us, so their commission can be worked out. They don't see anything inside your firm's VeriTreo account. *(Lawyer: confirm this is how the Partners report will work and that this disclosure is enough; see Q-C9.)*

### Other cases
- **The law:** when we must, to comply with law, a court order or a lawful request, or to protect rights, safety and our Service.
- **Business transfer:** if VeriTreo is sold or merged, information moves to the new owner under this policy, and we'll tell firms first.
- **With permission:** anywhere else, only with the firm's or person's permission.

## 5. Where information is kept

VeriTreo is run from the United States. Our database and files are hosted in [DATA REGION, e.g. a US region of Supabase]. Our providers may process information in other countries. [If we serve firms outside the US, add how international transfers are protected; see Q-P1.]

## 6. How we protect it

- Each firm's data is kept separate by rules enforced in the database, so users only see data for firms they belong to, and only what their role allows.
- Connections use encryption (HTTPS). [Data is encrypted at rest by our hosting providers.] *(Confirm with providers' current documentation.)*
- Files are stored privately and downloaded through short-lived links.
- Card details never reach our systems.
- Passwords must be at least 10 characters. [Two-factor sign-in for admins and managers is planned; don't mention until live.]
- Our staff access firm data only when needed to provide support the firm asks for, keep the Service secure, fix problems or follow the law.

No system is perfectly secure. If a breach affects your information, we'll tell the affected firms and people as the law requires.

## 7. How long we keep it

- **While a firm is subscribed:** we keep its data until the firm deletes it.
- **After a firm stops paying or cancels:** the firm becomes read-only. We keep its data for 120 days, emailing the firm's admins 30 days and 7 days before deletion. Then we permanently delete the firm's data and files, and logins that belong to no other firm.
- **Backups:** deleted data stays in our backups until they expire, within [BACKUP RETENTION PERIOD, common option: up to 7 to 30 days]. *(See Q-P3.)*
- **What we keep after deletion:** a short record that the firm existed and was deleted (firm name, ID, dates), billing records held by Stripe and by us as tax and accounting law requires [for 7 years], and partner commission records.
- **Support emails:** [for 3 years after the last message]. *(Choice; see Q-P3.)*
- **Logs:** technical logs are kept by our providers for their standard periods, usually [days to weeks].

## 8. Your choices and rights

- **Users** can update their name and password in the app. To be removed from a firm, ask that firm's admin.
- **Firms** can correct or delete their data in the app, download reports, PDFs and files, and cancel at any time.
- **Emails:** service emails (sign-in, billing, deletion notices) are part of the Service. We'll only send marketing emails [with an unsubscribe link in each].
- **Privacy requests:** depending on where you live, you may have rights to access, correct, delete or get a copy of your personal information, or to object to some uses. Email [privacy@veritreo.com or support@veritreo.com]. If the information belongs to a firm's Customer Data, we'll pass the request to the firm and help it respond. We won't treat you differently for using your rights.
- *(Add state-specific sections, e.g. California, only if the law applies to us; see Q-P2.)*

## 9. Children

VeriTreo is a business service for adults. We don't knowingly collect information from anyone under [16 / 18]. If we learn we have, we'll delete it.

## 10. Changes to this policy

We'll post changes here with a new effective date. For material changes, we'll email firm admins at least [30] days before they take effect.

## 11. Contact

[COMPANY LEGAL NAME], [ADDRESS]
Email: [privacy@veritreo.com or support@veritreo.com]
