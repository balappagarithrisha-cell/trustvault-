# TrustVault Threat Model & Security Test Plan

## Threats (T1–T11)

| ID | Threat | Mitigation | Test Status |
|----|--------|------------|-------------|
| T1 | Guessing or changing a document ID (IDOR) | `authorizeDocumentAccess` in `authz.ts` validates UUID and checks owner or active share | TODO |
| T2 | Never-shared user opens a file link | Denied, 403, attempt logged | TODO |
| T3 | Access after revocation | `revoked_at` checked on every request, force-dynamic, `Cache-Control: no-store`. Returns 410 | TODO |
| T4 | View-only user calls download or preview API directly | `download/route.ts` checks permission = `'download'` on server | TODO |
| T5 | Non-owner calls share, revoke or delete | `requireDocumentOwner` plus RLS policies `documents_*_owner` and `shares_*_owner_only` | TODO |
| T6 | Parameter tampering in request bodies (owner_id, permission, storage_path) | Server reads these from the database, not the browser | TODO |
| T7 | Editing or deleting audit_log rows | No app routes; database trigger `prevent_audit_log_mutation()` and `REVOKE` in `0001_trustvault_schema.sql` | TODO |
| T8 | Reaching files through a public storage URL | Bucket `public = false`, no storage policies, no `getPublicUrl` or `createSignedUrl` | TODO |
| T9 | Calling API routes without logging in | `supabase.auth.getUser()` in `server.ts`, `proxy.ts` protects `/documents`, `/shared`, `/audit` | TODO |
| T10 | Malicious or spoofed uploads | Extension check in `lib/files.ts`, 50 MB limit, server-generated storage path. Partial | TODO |
| T11 | Leaked secret keys | Key only in `.env.local` and server code. Gap: key was shown in screenshots, must be rotated | TODO |

## Known Gaps

- No automated tests yet
- Audit log not hash-chained in the live database (migration `0002` not run)
- No magic-byte file check
- No security headers (CSP, HSTS, X-Frame-Options)
- Open signup (no invitation/approval flow)
- Profiles readable by any signed-in user
- No rate limiting on auth endpoints
- Failed logins not visible in audit (logged but no viewer)
- Deleted document hides audit rows (FK cascade removes shares, but audit_log rows remain orphaned)