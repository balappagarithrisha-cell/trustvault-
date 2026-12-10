\# TrustVault



A document-sharing app where access is checked on the server, revocation takes effect immediately, and the audit log is append-only.



\## Live site

https://trustvault-livid-nine.vercel.app



\## Repository

Private until the deadline (13 Dec 2026, 11:59 PM IST). Link added on the submission form.



\## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, shadcn/ui, Supabase (Postgres, Auth, private Storage).



\## Run locally

1\. Install Node.js 20+ and pnpm.

2\. `pnpm install`

3\. Create `.env.local` with `NEXT\_PUBLIC\_SUPABASE\_URL`, `NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY` and `SUPABASE\_SERVICE\_ROLE\_KEY`. Never commit this file.

4\. Run `0001\_trustvault\_schema.sql` in the Supabase SQL Editor.

5\. `pnpm dev`, then open http://localhost:3000



\## Tests

\- `pnpm build`: passes.

\- `pnpm test:security`: partly passing. Several tests still fail because the test sign-in does not work yet. See THREATS.md for each status.



\## Known limitations

See the "Known gaps" section in THREATS.md. Main items: hash-chain migration 0002 not yet applied, no magic-byte file check, open signup, no rate limiting.



\## Documents

\- THREATS.md: threats T1 to T11 and how each is handled.

\- PROMPTS.md: dated log of AI prompts and the mistakes caught.

