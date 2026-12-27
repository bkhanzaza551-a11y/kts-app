# KTS Markets feature QA checklist

Use one row at a time to trace an admin action through the API to the Android app. Record each result against the exact build tested. A backend or unit test covers its own layer. Device playback, push delivery and third-party callbacks require separate evidence.

## Test setup and completion criteria

- [ ] Record backend deployment and commit, Android version and build type, emulator or device and Android version, theme, network mode, and test date.
- [ ] Prepare separate test accounts for an ordinary member, a second member, an approved partner, a referred member, a restricted staff user, and a Superadmin. Use staging and sandbox fixtures for payments, credits, public messages and anything that reaches other users. Use already published fixtures and read-only checks on production where possible.
- [ ] Test the main path, invalid input, denial by role, timeout or offline, retry, app restart, and persistence across refresh. Check the exact target audience after every publish, approval or send.
- [ ] Check narrow portrait, light and dark mode, larger font, gesture navigation, keyboard open and closed, back/return, and empty, loading and error layouts. Verify the bottom bar never covers the last actionable control.
- [ ] Compare the admin record, API response and app state by record ID. Redact credentials, codes, personal details and tokens from evidence.
- [ ] Reproduce bugs twice where practical. Capture the initial failing behavior, implement a scoped fix and add a regression check for it. Repeat the same device steps on the updated build, then check the neighboring flow.
- [ ] Mark each item **Pass**, **Fail**, **Blocked** or **Not run**. Note whether the fix is local, pushed, deployed or published to Play Store. Confirm the active environment and build after deployment.

## P0 · Account access, permissions and money

| Feature | Admin / API check | Android check and pass condition |
|---|---|---|
| Authentication and recovery | Check member registration, verification, resend cooldown, expired/reused codes, password recovery, Google session linking, staff-only admin login, 2FA/OTP, suspension and revocation. | Complete signup, login, restart and logout. Switch accounts and confirm profile, cached content and push identity change together. Bad credentials and offline retries show useful errors. |
| Staff, roles, users and audit | Restricted staff attempts admin mutations by UI and endpoint. Test user filters and paging, role changes, audit actor/target and timestamps. | Verify a member cannot enter admin flows, suspended sessions lose access and another user's data is inaccessible. |
| Profiles and agreements | Change allowed demo profile fields, verify publish/version history for terms and risk agreements, and verify one acceptance per version. | Test onboarding, avatar presets/upload, input validation, save/cancel and paired account status. Check agreement accept, retry, restart and how agreement prompts affect navigation. Test account deletion only on a disposable account. |
| Demo and real account approval | Create one request per environment. Review broker/server/account mapping, referral proof, approve/reject/resubmit and audit trail. Check repeated approval cannot duplicate delivery. | Submit with keyboard open, see pending/approved/rejected states, retry once after a dropped response, and verify approval unlocks only the intended download and account environment. |
| Bot catalogue and file delivery | Create Gold and BTC fixtures with different files and categories. Check enable/disable, replace file, permission rules, batch targeting, audit and existing email template. Verify test inbox attachment names and file hashes. | Check card, details, purchase/download eligibility, signed-link expiry, loading errors and correct file per bot. Confirm account A cannot download using account B's eligibility or expired link. |
| Trading rewards and payments | Sandbox only. Test eligibility, approval/rejection, repeat callbacks, same-user duplicate claims, balances and decimals, admin audit and currency. | Check checkout success/cancel/failure, pending history, reward modal/banner and restart persistence. Confirm amounts, account ownership and no duplicate credit after retries. |
| Partners and investor sharing | Approve/suspend partner, verify invite attribution, compare official/partner visibility and review consent, masked details and revoke access. | Compare direct/referred/partner navigation, copy/share invite, expired/invalid invite, investor list/detail consent, and whether suspended/private entries disappear promptly. |

## P1 · Trading, messages and learning

| Feature | Admin / API check | Android check and pass condition |
|---|---|---|
| Signals and analytics | Publish public and single-user sandbox signals, update and close once, validate SL/TP and reconcile reports. Test tracker behavior against stale quotes. | Check list/search/category, pagination, detail, private visibility, notification navigation and closed results after refresh. |
| Home, quotes and MT5 results | Compare approved account IDs, histories, trade fees, timestamps, market quote timestamps and stale status with API. | Check Home equity, market tiles and chart detail, empty/unlinked states, back navigation and stale quote messaging. Change account and verify account data stays scoped. |
| Live Performance | Pair official and partner demo accounts, check Waiting → Live, revoke/reconnect, rank/filter, compare snapshots and aggregated P/L to MT5. | Try Gold/BTC, real/demo and sort filters. Check detail and monthly/equity stats, restart/network delay, partial close and expired pairing with real terminal telemetry. Keep demo and real results clearly labeled. |
| Global chat, emoji and stickers | Create and toggle a QA sticker pack, upload valid/bad files, verify moderation, post persistence and validation failures. | Test keyboard opening, emoji/sticker switching, visibility of composer and navigation, timer after send, draft across refresh, sticker delivery between members, retry and reconnect without duplicates. |
| Support inbox | Create a test ticket, reply from admin, reopen/close, check reply IDs, ownership, timestamps and prohibited attachment types. | Verify outgoing, failed and retried messages, foreground and background updates, image previews, keyboard placement and second-account ticket isolation. |
| AI chat and reports | Verify test-provider settings, quotas, disabled state, report routing and scope. Avoid logging API keys and private prompts. | Check composer above navigation and keyboard, send once on double tap, loading/timeout/retry, response rendering, history, report and session ownership. |
| Notifications, inbox and WhatsApp | Use a controlled recipient, test per-event flags, audience and counts, inbox delivery and provider failure. Test WhatsApp only after its bridge is deployed and with an approved sandbox recipient. | Verify app-open, background and cold-start behavior, read state, deep link, disabled permission, stale device token and logout. Check reward, update, review and investor popups do not stack or cover active inputs/player. |
| Courses and media | Create draft and published courses/lessons, replace an MP4, check full download and seek responses, draft access, file-size limit, external URL field, ordering and API pagination. | Test card/detail layout, category/level/search/reset, later pages, single tap with keyboard open, play/pause/seek/replay, fullscreen enter/exit, offline/error/retry and previous/next on multiple lessons. Verify upload and linked-video providers separately. |
| Guided tour | Compare enabled settings and routes for member and partner experiences. | Start and skip/restart tour, navigate through actual screens and highlight real controls for bot download, demo submission, signals and chat. Check scrolling, overlays, Android Back and bottom bar. |

## P2 · Settings, accessibility and release checks

| Feature | Admin / API check | Android check and pass condition |
|---|---|---|
| Settings, legal, currency and branding | Save and reload sandbox settings, check rights and audit, test new legal content, email branding and support contact links. Check maintenance and backup operations in isolation. | Check settings propagation, terms/privacy links, currency formatting, locales, dark/light theme, scroll position and large-text readability. |
| App updates and deep links | Verify metadata, version and rollout environment. Confirm stale and invalid destinations are handled. | Test clean install, upgrade with existing sign-in, expired session, external link return, notification deep links, offline startup and the app's current Play Store behavior. |
| Usability and responsiveness | Check admin mobile-width navigation, forms, search/sort/pagination, validation and destructive-action prompts. | Check screen readers, icon-only labels, contrast, touch targets, rotation where supported, bottom insets, long titles, and empty/loading/error states on small and large screens. |

## Regression evidence and recommended order

1. Start with authentication, permissions and demo approval. These accounts and transitions are reused by later tests.
2. Test bot downloads, trading rewards and payments using isolated test records. Then test partners, privacy and Live Performance.
3. Verify chat, stickers, support, AI, pushes, Courses and tour with at least two test users when audience matters.
4. Repeat smoke checks on the final release candidate. Existing backend coverage includes `AccountApprovalWorkflowTest`, `BotDownloadLinkTest`, `LivePerformanceFlowTest`, `ChatStickerPersistenceTest`, and `LessonVideoUploadTest`. Existing app checks include `educationPlayback.test.js` and `educationScreens.test.js`. Run the suites on the intended source revision and record gaps separately.

Current Courses baseline: tested one production-backed published QA course and one uploaded MP4 on a signed-in Android emulator. The card, detail, matching and nonmatching search, category and difficulty filters, reset, playback, seek and fullscreen passed. Multi-lesson navigation, external providers and release-build device coverage remain open.

For a bug, record: feature, environment and commit/build, role, fixture ID, exact steps, expected and actual result, sanitized evidence, severity, fix commit, regression test, device retest outcome, and release status.
