TRUSTVAULT THREATS (T1–T11) - STATUS

T1  Guessing or changing a document ID (IDOR) ........ DONE (manual)
T2  User with no share opens a file link ............. DONE (manual, screenshot)
T3  Access after a share is revoked .................. DONE (manual, screenshot)
T4  View-only user calls download API directly ....... DONE (manual)
T5  Non-owner tries to share, revoke or delete ....... DONE (manual)
T6  Tampering with request fields (owner_id, etc.) ... TODO
T7  Editing or deleting audit log rows ............... DONE (manual)
T8  Reaching files through a public storage URL ...... DONE (manual)
T9  Calling API routes without logging in ............ DONE (manual)
T10 Malicious or spoofed uploads ..................... TODO (partly done)
T11 Leaked secret keys ............................... DONE (keys rotated 10 Dec 2026)

Total: 9 done, 2 TODO.

Automated tests (pnpm test:security): 14 passed, 25 failed.
Most failures are from the test login (401), not the app.
Known real bug: upload fingerprint is not a SHA-256 hash.