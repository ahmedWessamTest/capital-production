# Angular Integration Guide --- Capital Insurance API

**Document type:** Backend-to-web integration contract\
**Backend:** Laravel 12 API\
**Status:** Draft based on the audited Laravel backend\
**Important:** The Angular repository was not available during this
audit. The Laravel repository contained Laravel Mix rather than an
Angular project. This document describes the backend contract and
required Angular behavior; it does not claim that Angular code was
inspected or modified.

## 1. Release decision

The backend may be deployed to an **isolated Staging environment** for
integration testing only. It is not approved for Production user traffic
or independent penetration testing.

Staging requires: - Separate host, database, and Redis from
Production. - Two Laravel application instances sharing both general
cache and dedicated JWT revocation Redis. - Actual reverse-proxy IP/CIDR
ranges in `TRUSTED_PROXIES`. - HTTPS, `APP_DEBUG=false`,
`SESSION_SECURE_COOKIE=true`, explicit `JWT_TTL`, exact
`CORS_ALLOWED_ORIGINS`. - Correct Apple and Google audience IDs. -
Working `MAIL_DRIVER` with verified delivery. - Angular repository
available for real integration verification.

All Staging gate rows are currently **Not Run**.

## 2. API request conventions

Protected API requests use:

``` http
Authorization: Bearer <JWT>
Accept: application/json
```

Use an HTTP interceptor to attach the token only where appropriate. Do
not send client-selected `user_id` or `role` as proof of identity.

Expected statuses: - `401`: missing, invalid, expired, revoked, or
reset-invalid JWT. - `403`: authenticated user lacks a required role. -
`404`: missing or foreign owner-scoped resource; ownership is
concealed. - `429`: request budget exceeded.

Do not assume every endpoint uses the same JSON response envelope.

### CORS and cookies

Backend CORS uses exact origins from `CORS_ALLOWED_ORIGINS`; wildcard
origins are ignored. Configure exact Angular origin(s), including scheme
and port.

Do not conflate Bearer JWT authentication with Laravel web-session CSRF.
Do not rely on session cookies or enable credentialed requests unless
the specific route requires them and Staging confirms the contract.

## 3. Authentication endpoints

  --------------------------------------------------------------------------
  Method                  Endpoint                   Angular responsibility
  ----------------------- -------------------------- -----------------------
  POST                    `/api/auth/signin`         Submit email/password
                                                     and store returned JWT
                                                     according to app
                                                     security policy.

  POST                    `/api/auth/signinApple`    Send `identity_token`
                                                     and raw `nonce`.

  POST                    `/api/auth/signinGoogle`   Send `identity_token`
                                                     and raw `nonce`.

  POST                    `/api/auth/signup`         Submit supported
                                                     registration fields
                                                     only.
  --------------------------------------------------------------------------

### Email sign-in

-   Send email/password only; do not send reserved JWT claims.
-   Preserve current incorrect-email/password behavior.
-   Budget: 5 per normalized email and 30 per IP per 15 minutes.
-   Successful sign-in clears only account sign-in counter.

### Apple and Google

-   Use `identity_token` and `nonce`; do not send `apple_id` or
    `google_id` as identity proof.
-   Provider receives hashed nonce; backend verifies raw nonce against
    token claim.
-   Backend validates signature/JWKS, issuer, audience, time claims,
    nonce, and verified-email conditions.
-   Account lookup uses verified provider subject; frontend must not
    implement email-based linking.
-   Staging requires real `APPLE_CLIENT_IDS` and `GOOGLE_CLIENT_IDS`.
-   Shared cache is required for replay protection across instances.
-   Shared social budget: 30 attempts per IP per 15 minutes.

### Signup

-   New public registrations receive the backend's normal `user` role.
-   Do not send `role`, `user_id`, `active_status`, or administrative
    flags.
-   Budget: 5 per IP and 5 per normalized email per 15 minutes.
-   Confirm exact registration fields and response from controller or
    Staging capture; do not infer from form labels.

## 4. Password recovery and change

  ----------------------------------------------------------------------------------------
  Method                  Endpoint                                 Angular responsibility
  ----------------------- ---------------------------------------- -----------------------
  POST                    `/api/auth/resetUserCode`                Request reset secret by
                                                                   email.

  POST                    `/api/auth/resetUserPassword`            Submit reset secret and
                                                                   new password using
                                                                   exact backend field
                                                                   names.

  POST                    `/api/app-profile/updatepassword/{id}`   Change password for
                                                                   authenticated account.
  ----------------------------------------------------------------------------------------

Backend contract: - Reset secret is random 64-character hexadecimal
value, stored hashed server-side. - Expiry: 10 minutes. - Known/unknown
email responses are enumeration-resistant. - Reset-code and
reset-password have separate budgets: 5 per account and 30 per IP per 15
minutes. - Authenticated password change requires `current_password`. -
Successful reset/password change revokes older JWTs. Discard old token
and require fresh sign-in. - OTP reset does not require
`current_password`. - Successful sign-in does not clear reset counters;
successful reset does not clear sign-in counters.

Do not assume old six-digit OTP format. Confirm exact request field
names from the controller.

## 5. Logout --- critical client integration check

Only registered endpoint:

``` http
POST /logout
Authorization: Bearer <JWT>
```

Backend details: - Route belongs to `web` middleware group and includes
session/CSRF middleware. - Default guard is JWT API guard. - Successful
invalidation writes token JTI to dedicated blacklist store. - Test
response was `204` empty only with `Accept: application/json` and CSRF
disabled in the test. - Bearer-only browser request without required
CSRF/session context has not been proven on Staging.

Angular actions: 1. Do not assume Bearer header alone is sufficient. 2.
Test real browser request against Staging with actual cookie/CSRF
behavior. 3. Capture method, URL, redacted cookie/CSRF header presence,
status, and response. 4. After logout, retry protected request with same
token and confirm `401`. 5. Do not silently switch to `/api/logout`; it
is not registered. 6. If route cannot safely support browser client,
raise a narrowly scoped backend contract change for approval.

## 6. Protected data and authorization

Backend enforces ownership for user claims, policies, comments, profile
data, and private files.

Angular must: - Treat JWT subject as authenticated identity. - Never use
route parameter/form field `user_id` to select ownership. - Treat `404`
as unavailable, not as a reason to probe IDs. - Not assume
staff/super-admin bypass owner checks. Audited owner-scoped resources
returned `404` for other users, staff, and super-admin. - Use role-gated
endpoints only for roles explicitly enforced by backend middleware.

Audited role behavior: - Staff/super-admin read access to audited
user-list routes. - Super-admin-only user creation, deletion, and enable
actions. - No administrative bypass on audited owner-scoped resources.

Do not infer additional role or company ownership rules.

## 7. Public home and catalog

`GET /api/app-home/getHomeData` is public with token-aware controller
behavior: - No token or invalid token: public catalog plus empty private
policy arrays. - Valid token: public catalog plus only authenticated
user's policy data.

Do not treat an invalid optional token on this endpoint as a global
sign-out event. Protected endpoints return `401`.

Public catalog/CMS GET routes remain available. Many administrative CMS
writes/admin routes are intentionally closed with `404`; do not build
flows that depend on reopening them.

## 8. Public forms and lead submissions

Known public submission families: - Medical, motor, building, and job
lead aliases. - Contact form aliases. - Home contact submission.

Requirements: - Lead aliases share 10 requests per IP per 10 minutes per
product. - Contact aliases share 10 per IP per 10 minutes. - Backend
ignores client-supplied identity/privilege fields such as `user_id`,
`role`, `active_status`, and `is_read`. - Job lead upload uses private
storage; response returns request number, not public file path. - API
success does not guarantee mail delivery; Staging must verify a known
mailbox.

Confirm exact fields, validation limits, and response schemas from each
controller. Do not infer them from Angular forms.

## 9. Private files

### Upload

Private storage accepts JPEG, PNG, GIF, and PDF only; maximum 2 MB. -
fileinfo plus signature/content checks happen before writing. - Stored
outside `public/` under opaque 32-character hexadecimal ID. - Budget: 10
per user and 30 per IP per 10 minutes. - Rejected/failed new uploads are
cleaned up; existing files are not modified. - Multipart field names
vary by controller; confirm each endpoint.

Angular must use FormData and allow the browser to generate the
multipart boundary. Do not upload SVG, HTML, PHP, WebP, or arbitrary
formats to private routes.

### Download

``` http
GET /api/files/{id}
Authorization: Bearer <JWT>
```

Expected: - Owner: attachment download. - Missing/invalid token:
`401`. - Foreign user, missing file, invalid ID, or missing underlying
file: `404`. - `Content-Disposition: attachment`. -
`X-Content-Type-Options: nosniff`. - `Cache-Control: private, no-store`.

Use an authenticated Blob download flow. Do not construct `/uploads/...`
URLs or expose private files through public image URLs. Do not cache
private responses in service workers/browser caches.

## 10. Error handling

  -----------------------------------------------------------------------
  Status                              Angular behavior
  ----------------------------------- -----------------------------------
  401                                 Clear/refresh auth state according
                                      to app policy for protected
                                      requests; optional-token public
                                      home is different.

  403                                 Show permission denied; do not
                                      retry with another role.

  404                                 Show unavailable; do not probe
                                      alternate IDs.

  429                                 Show retry-later; honor
                                      `Retry-After` if supplied; prevent
                                      automatic retry loops.

  5xx/network                         Show recoverable error; avoid
                                      duplicate non-idempotent
                                      submissions.
  -----------------------------------------------------------------------

Avoid a global interceptor that retries POST requests or changes
endpoint-specific response semantics.

## 11. Angular implementation checklist

-   [ ] Configure correct Staging API base URL.
-   [ ] Configure exact CORS origins.
-   [ ] Add Bearer interceptor only for authenticated API calls.
-   [ ] Do not trust client-side user ID/role for authorization.
-   [ ] Implement Apple/Google `identity_token` + nonce.
-   [ ] Remove `apple_id` / `google_id` identity assertions.
-   [ ] Replace six-digit reset assumptions with 64-character secret.
-   [ ] Send `current_password` for signed-in password change.
-   [ ] Discard old JWT after reset/password change.
-   [ ] Verify browser Logout with real CSRF/session behavior.
-   [ ] Use authenticated Blob download for `/api/files/{id}`.
-   [ ] Restrict private upload UI to JPEG/PNG/GIF/PDF up to 2 MB.
-   [ ] Handle 401/403/404/429 correctly.
-   [ ] Do not send role, user ID, status flags, server-generated
    numbers, or authoritative totals.
-   [ ] Confirm form fields and response shapes from backend validation.
-   [ ] Review service worker, browser cache, and persisted state for
    private data.

## 12. Staging acceptance tests

All begin as **Not Run**: 1. Email sign-in. 2. Apple/Google sign-in with
configured audience and nonce. 3. Signup and duplicate email. 4. Reset
request, email delivery, expiry, successful reset. 5. Old JWT rejected
after reset/password change. 6. Browser logout with actual CSRF/session
behavior; same token rejected. 7. User A cannot access User B's claims,
policies, comments, or files. 8. Public home with no token, invalid
token, and valid token. 9. Public catalog remains available. 10.
Lead/contact submission and server-side field allow-list. 11. Private
upload validation and rate limit. 12. Private Blob download and headers.
13. Rate limits and JWT revocation shared across two instances. 14. CORS
preflight and allowed/disallowed origins. 15. 401/403/404/429 UI
behavior.

Do not mark Angular or API Pentest Ready until all Staging gate items
pass and evidence is recorded.

## 13. Exact endpoint inventory still required

This guide intentionally does not invent URI/payload schemas for all 326
API routes. Before implementation sign-off, obtain a fresh route export
from the exact deployed commit: method, URI, controller/action,
middleware, validation fields, response shape/status, and access rule.
Then map each route to Angular service, component/form, and UI behavior.
