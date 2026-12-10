\# PROMPTS.md - AI interaction log (TrustVault)



Honest log of AI tools used, prompts given, and mistakes caught.



\## 7 Dec 2026

\- \*\*Tool:\*\* v0. \*\*Prompt:\*\* asked for the TrustVault screens (login, My Documents, Shared With Me, owner and colleague detail, audit log, access denied, share revoked).

\- \*\*Result:\*\* Next.js + shadcn/ui UI with mock data.

\- \*\*Caught:\*\* v0 said "committed and pushed", but nothing reached GitHub. I downloaded the code as a ZIP instead.

\- \*\*Caught:\*\* permission checks ran in the browser against mock data, which is not access control. Replaced with server-side checks in the next step.



\## 8 Dec 2026

\- \*\*Tool:\*\* Antigravity (planning mode). \*\*Prompt:\*\* replace mock data with Supabase: tables, private bucket, server-side checks, append-only audit log. I reviewed the plan before approving anything.

\- \*\*Caught:\*\* the plan used `ANON\_KEY` but the Supabase dashboard calls it the publishable key. Same value, so I kept the app's name.

\- \*\*Caught:\*\* a `.env.local` line held the publishable key where the service role key belonged. Fixed by copying the secret key from the Secret keys section.

\- \*\*Caught:\*\* the secret key appeared in screenshots shared in an AI chat. Decision: rotate it. Done on 10 Dec 2026.



\## 9 Dec 2026

\- \*\*Tool:\*\* Antigravity, then VS Code with Kilo Code (Antigravity quota ran out).

\- \*\*Result:\*\* manual tests on the running app. View-only and download-only shares behaved correctly. Revoke gave 410. A never-shared user got 403. Audit log UPDATE and DELETE were refused by the database trigger.



\## 10 Dec 2026

\- \*\*Tool:\*\* Kilo Code. \*\*Added:\*\* hash-chain migration `0002\_audit\_hash\_chain.sql`. Not yet run on the live database.

\- \*\*Caught:\*\* `ignoreBuildErrors` was hiding type errors. Removed it, and `pnpm build` passes.

\- \*\*Caught:\*\* Kilo's first THREATS.md proposal invented threats. Replaced with the agreed list T1 to T11.

\- \*\*Caught:\*\* the automated tests first called the Supabase URL instead of the app URL, and test users were missing from the deployed project. Results were 14 passed, 25 failed (run against localhost). Assertions that accepted 401 as a pass were reverted, so failing tests stay failing.

\- \*\*Caught:\*\* the AI tool suggested accepting 401 as a passing result to make tests green. Rejected, because it would hide real failures.

\- \*\*Deployed:\*\* Vercel, https://trustvault-livid-nine.vercel.app

