\# TrustVault Threat Model \& Security Test Plan



\## Threats (T1–T11)



| ID | Threat | Mitigation | Test Status |

|----|--------|------------|-------------|

| T1 | Guessing or changing a document ID (IDOR) | `authorizeDocumentAccess` in `authz.ts` validates UUID and checks owner or active share | DONE (manual) |

| T2 | Never-shared user opens a file link | Denied, 403, attempt logged | DONE (manual, G1 screenshot) |

| T3 | Access after revocation | `revoked\_at` checked on every request, force-dynamic, `Cache-Control: no-store`. Returns 410 | DONE (manual, G2 screenshot) |

| T4 | View-only user calls download or preview API directly | `download/route.ts` checks permission = `'download'` on server | DONE (manual) |

| T5 | Non-owner calls share, revoke or delete | `requireDocumentOwner` plus RLS policies `documents\_\*\_owner` and `shares\_\*\_owner\_only` | DONE (manual) |

| T6 | Parameter tampering in request bodies (owner\_id, permission, storage\_path) | Server reads these from the database, not the browser | TODO |

| T7 | Editing or deleting audit\_log rows | No app routes; database trigger `prevent\_audit\_log\_mutation()` and `REVOKE` in `0001\_trustvault\_schema.sql` | DONE (manual, UPDATE and DELETE refused) |

| T8 | Reaching files through a public storage URL | Bucket `public = false`, no storage policies, no `getPublicUrl` or `createSignedUrl` | DONE (manual) |

| T9 | Calling API routes without logging in | `supabase.auth.getUser()` in `server.ts`, `proxy.ts` protects `/documents`, `/shared`, `/audit` | DONE (manual) |

| T10 | Malicious or spoofed uploads | Extension check in `lib/files.ts`, 50 MB limit, server-generated storage path. Partial | TODO (partly done) |

| T11 | Leaked secret keys | Key only in `.env.local` and server code. Key was exposed in screenshots; rotated on 10 Dec 2026 | DONE (key rotation) |



\## Known Gaps



\- Automated security tests exist in `tests/security/` but are not all passing yet (latest run: 14 passed, 25 failed)

\- Audit log not hash-chained in the live database (migration `0002` not run)

\- No magic-byte file check

\- No security headers (CSP, HSTS, X-Frame-Options)

\- Open signup (no invitation/approval flow)

\- Profiles readable by any signed-in user

\- No rate limiting on auth endpoints

\- Failed logins not visible in audit (logged but no viewer)

\- Deleted document hides audit rows (FK cascade removes shares, but audit\_log rows remain orphaned)

