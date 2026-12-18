# Reality Loop Frontend

Reality Loop is a web-first language practice product for turning real-life intent into Japanese missions, Language Bugs, review, and recovered capability.

## Development

Install dependencies with pnpm only:

```bash
pnpm install
```

Run the local frontend:

```bash
pnpm dev
```

Default development hosts:

```text
Frontend: http://localhost:3000
Backend:  http://localhost:5285
```

Keep `localhost` consistent across the OAuth flow. Do not mix `localhost` and `127.0.0.1` unless the backend OAuth configuration explicitly supports it.

## Environment

Create a local `.env.local` when needed:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5285/api/v1
```

The frontend must not contain Google client secrets, JWT signing keys, database URLs, or backend private credentials.

## Authentication Setup

The frontend uses backend-owned OAuth 2.0 / OpenID Connect flows.

The SPA routes are:

```text
/sign-in
/auth/google/callback
/auth/microsoft/callback
/auth/facebook/callback
```

For local development, configure provider redirect URIs as:

```text
Google:
http://localhost:3000/auth/google/callback

Microsoft:
http://localhost:3000/auth/microsoft/callback

Facebook:
http://localhost:3000/auth/facebook/callback
```

The exact same Google URI must be present in Google Cloud Console as an Authorized Redirect URI.

For Microsoft, set `Authentication:Microsoft:RedirectUri` to `http://localhost:3000/auth/microsoft/callback`, and configure the Microsoft Entra App Registration redirect as platform `Web`, not SPA.

For Facebook, set `Authentication:Facebook:RedirectUri` to `http://localhost:3000/auth/facebook/callback`, and configure the Meta App Dashboard Valid OAuth Redirect URI to the same URL.

Provider credentials such as Microsoft client secrets and Facebook App ID/App Secret are backend-only. Do not add provider secrets to frontend environment variables.

The browser starts sign-in by calling one of:

```text
GET http://localhost:5285/api/v1/auth/google/authorize
GET http://localhost:5285/api/v1/auth/microsoft/authorize
GET http://localhost:5285/api/v1/auth/facebook/authorize
```

The callback page exchanges the returned `code` and `state` with the matching backend callback:

```text
POST http://localhost:5285/api/v1/auth/google/callback
POST http://localhost:5285/api/v1/auth/microsoft/callback
POST http://localhost:5285/api/v1/auth/facebook/callback
```

Access tokens are kept in memory only. Refresh tokens returned during the callback are immediately moved into a same-origin HttpOnly cookie by the frontend route handlers under `/api/auth/*`.

## Manual OAuth Verification

When automated authentication tests are run, provider OAuth should be mocked. Real provider OAuth should be verified manually when OAuth configuration changes:

1. Start the backend on `http://localhost:5285`.
2. Start the frontend on `http://localhost:3000`.
3. Confirm the backend and Google Console redirect URI is exactly `http://localhost:3000/auth/google/callback`.
4. Confirm the backend Microsoft redirect URI and Entra App Registration Web redirect URI are exactly `http://localhost:3000/auth/microsoft/callback`.
5. Confirm the backend Facebook redirect URI and Meta Valid OAuth Redirect URI are exactly `http://localhost:3000/auth/facebook/callback`.
6. Open `http://localhost:3000/sign-in`.
7. Continue with Google, Microsoft, or Facebook and confirm the callback returns to the app.
8. Reload the app and confirm the session restores.
9. Open `/settings/sessions` and confirm current-session logout returns to sign-in.

## AI Settings

Open **Settings → AI** (`/settings/ai`) to connect a provider: enter your API key, explicitly load models, select one model, and create the connection. A display name is optional.

Each connection uses exactly one model. Multiple connections for the same provider are supported. You can rename, enable/disable, replace a key, change a model, verify, or delete a connection later.

API keys stay in temporary form memory and are never stored in browser storage. Close the form to discard the entered key. If a create result cannot be confirmed, retry from the same open form to reuse its pending request. Deleting a Reality Loop connection does not revoke the key at the provider.

## Learning Profiles

After sign-in, users without a current learning profile are guided to `/onboarding` to create or select one. Manage profiles under **Settings → Learning** (`/settings/learning`).

You can keep one profile per target language and select one current profile. Creation and selection are separate: onboarding explicitly selects the newly created profile using `PUT /learning-profiles/current`; adding a language in Settings leaves your current selection unchanged. Target language is immutable after creation; other preferences remain editable.

Deleting the current profile leaves no current selection. Choose an existing profile or create a new one to continue. If profile creation has an unknown network result, refresh the profile list before trying again.

## Today

**Hôm nay** is the authenticated home route (`/`). One aggregated request, `GET /learning-profiles/{profileId}/today?continueLimit=5`, supplies review availability, the combined unfinished-session preview, and cumulative Writing System, Grammar, Topic Reading, and Listening statistics. Empty states and disabled catalogs use the server response; failed requests never become fabricated zero statistics.

Review opens the existing Vocabulary Review queue. Continue links preserve the owning profile and load fresh session details in the four existing practice screens. Additional unfinished sessions open module histories filtered to InProgress; Today has no cursor, session mutations, or audio loading.

Successful vocabulary, study/progress, practice, and profile mutations mark all Today variants for the affected profile stale. Only visible Today reads data, with refresh on return, window focus, and explicit reload. Profile/user changes cancel obsolete requests, Retry-After is respected, and logout clears personal state. Statistics are cumulative, with catalog completion kept separate from practice accuracy; no daily counters or combined mastery score are inferred.

Today requires the deployed backend endpoint and existing learning-module migrations. It adds no migration or audio-initialization requirement. Frontend work does not run backend deployment commands.

## Language Foundations

Open **Language Foundations** from the sidebar, user menu, or command palette (`/learn`). Browse the API-backed language catalog, or open **Writing systems** for your current Learning Profile (`/learn/writing-systems`). Catalog browsing doesn't change your profile.

The current profile's target language and exact explanation-language tag drive catalog requests and translated metadata. Select a writing system to explore its character chart, open a character for all available readings, and move between characters with Previous/Next or the left/right arrow keys. Links can preserve the language and system using `?language=<code>&system=<code>`.

Charts use backend coordinates, preserve gaps, and support additional pages. Target-language suggestions during profile creation also come from the catalog; native and explanation languages remain unrestricted by published content.

**Pronunciation** sits beside Writing Systems (`/learn/pronunciation`). It lists API-provided rules and loads the selected rule's explanation, usage note, and examples in parallel. Direct links use `?rule=<code>` with an optional catalog `language=<code>`. Rules use the current LearningProfile's target language and exact explanation locale; example text and transcription are displayed exactly as returned.

Character readings and pronunciation examples share the same on-demand audio control. Playback uses only the exact public HTTPS URL returned for that reading or example, supports pause/resume, and stops the previous clip. Audio availability depends on backend initialization; environments returning null remain usable without audio.

All educational content comes from backend APIs. Pronunciation scoring, recording, and AI/TTS are not part of this experience.

### Writing System Learning Progress

Writing Systems shows backend totals and a small per-character progress indicator for the current LearningProfile. Progress is separate for each profile; browsing another catalog language does not change your profile or record progress against it.

`NotStarted` means no saved progress, `Learning` means studying has started, and `Completed` means the learner explicitly marked the character as learned through—not memorized or mastered. Open a character to explicitly Study, Complete, or Restart learning. Studying a completed character keeps it completed; Restart is a separate action. Viewing characters and playing audio never record progress automatically.

Actions use the progress DTO's server version, independently of the profile version. Conflicts and unknown network results reload the affected character before another explicit action; they never blindly repeat a mutation. Overview totals are refreshed from the backend, and catalog/progress pagination remain independent.

### Writing System Practice

Choose **Practice** in a writing-system header to recognize characters and select their readings. Sessions support 1–20 questions (default 10); the backend generates questions, keeps unanswered readings hidden, grades submissions, and completes sessions automatically.

Saved sessions have stable URLs at `/learn/practice/{profileId}/{sessionId}`. Reloading restores the server snapshot and resumes at the first unanswered question. **Practice history** (`/learn/practice/history`) supports status/writing-system filters, multiple unfinished sessions, and opaque `before` cursor pagination. Completed and ended sessions retain submitted-answer review; unanswered questions never reveal their correct readings.

Answers and explicit **End practice** actions share one session-level lock and use the latest server session version. Conflicts and uncertain outcomes reconcile through GET, without resubmitting mutations. Creation has no idempotency key: an uncertain start checks history before another explicit start. Simply leaving never abandons a session.

Practice is independent of manually tracked Writing System Learning Progress and never updates it. No AI, audio clues, or client-side grading are used.

### Handwriting Practice

Choose **Handwriting** in a writing-system header (`/learn/handwriting?system=<code>`). Only published templates are selectable; the current backend seed includes Hiragana あ, お, ぬ, and め. Systems without templates show an unavailable-content state.

Select up to the server policy's character limit, including repeated characters. Each position has a square mouse/touch/stylus canvas, optional ordered reference guide, Undo, and Clear. Pointer Events capture ordered normalized `{ x, y }` points in `[0,1]`; canvas resizing and display pixel density do not change saved coordinates. Drawing requires a pointer-capable input method. Input limits come from the published policy; oversized strokes are visibly rejected rather than silently truncated.

**Check handwriting** submits only template IDs and stroke arrays for synchronous server evaluation. Results use the returned pass/fail, geometry match score, general issues, and stroke-level feedback. Editing invalidates the displayed result. Uncertain submissions check recent history without automatically repeating POST; template conflicts preserve drawings and require explicit template confirmation/reselection.

History (`/learn/handwriting/{profileId}/history`) filters by writing system/result and uses opaque `before` cursors. Saved attempts (`/learn/handwriting/{profileId}/attempts/{attemptId}`) retain their original profile scope, points, feedback, and algorithm version. Replay shows the exact saved stroke points; unpublished references do not block saved drawings. Template catalogs use `after` cursors.

Stroke-source attribution, revision, and license links come from the backend and remain visible in practice and review. Handwriting has no AI/OCR, image uploads, browser-side grading, or automatic Learning Progress changes.

## Vocabulary

Open **Learn → Vocabulary** (`/learn/vocabulary`) to browse the current LearningProfile's target language. Requests use the exact explanation-language tag for meanings, without stripping region or script subtags. Part-of-speech filters run on the backend and are preserved in the URL; lists use opaque `after` cursors and a Load more action.

Open a word at `/learn/vocabulary/{entryCode}` for its stored reading, all published senses, and usage notes. Entry metadata and senses load in parallel. Each sense keeps the backend's translation and fallback locale independently; missing translations remain visible without invented meanings. Changing the explanation language reloads meanings while retaining the word metadata.

Audio uses the shared on-demand pronunciation player only when the backend supplies a valid HTTPS URL. Availability follows the backend audio initializer's URL assignments. Dictionary content remains read-only; it has no favorites, search, generated examples, or AI dependency.

### Vocabulary Learning & Review

Open a word and choose **Add to learning** for an individual meaning. The body-free PUT creates that sense's card or returns its existing schedule unchanged; it never adds the word's other meanings implicitly.

**Learn → Review** (`/learn/review`) loads the server summary and due queue in parallel. Reveal a card's meaning before choosing Again, Hard, Good, or Easy. Counts, scheduling states, and next-review times come from the backend's simple heuristic scheduler; they are not mastery levels. No browser clock or client scheduling algorithm determines which cards are due.

Each explicit rating captures one UUID, progress version, and rating. Uncertain outcomes retry that exact payload, including across navigation within Learn while the app remains open; pending requests are held only in memory and cleared on sign-out. A full browser reload loses that memory, so reopening fetches current server state. Conflicts reload the card and require a new explicit confirmation. Successful adds/reviews invalidate lists, summary, and card/history views; queues restart at page one. Receipts never overwrite newer card progress.

Browse all cards and optional scheduling-state filters at `/learn/review/saved`. Original-profile card details and review history use `/learn/review/cards/{profileId}/{progressId}`. Queue pagination uses opaque `after` cursors carrying the server's `asOf`; history uses `before`. History records ratings and schedules, not old meaning snapshots. Exact profile explanation locales and per-sense translation fallbacks are preserved.

Vocabulary learning is independent of Writing System Progress and Handwriting, and needs no AI provider. There are no unsupported Delete, Reset, Suspend, or mastery actions.

## Grammar

Open **Learn → Grammar** (`/learn/grammar`) to browse API-provided sentence patterns, then open `/learn/grammar/{pointCode}?language={languageCode}` for explanations and optional usage notes. Detail links retain their language context across profile changes.

Requests use the current LearningProfile's target language by default and its exact explanation-language tag. Backend translation fallback is displayed as returned, including missing explanations. Lists preserve server ordering and use opaque `after` cursors with Load more. Grammar catalog content is read-only and independent of AI.

### Grammar Learning Progress

Grammar shows the current LearningProfile's server summary and per-point status, with filters for **Chưa học**, **Đang học**, and **Đã học qua**. Catalog and progress lists have independent opaque `after` cursors. Missing rows in a partially loaded progress page are checked individually.

Open a grammar point to explicitly start learning, record study, mark it learned through, or restart learning. Direct completion is supported. Recording another study on a completed point keeps its completion, while Restart returns it to Learning. All versions and timestamps come from the backend. Conflicts and uncertain saves reload the single point before another explicit action. Recovery respects Retry-After, and a successful recovery refreshes the summary and filtered progress list.

Progress is scoped to the authenticated user and LearningProfile. Browsing another catalog language leaves that profile's progress untouched. Views, reading explanations, and Grammar Practice never record progress automatically. “Đã học qua” records the learner's confirmation of study.

### Grammar Practice

Choose **Luyện ngữ pháp** under Grammar (`/learn/grammar/practice`), or **Luyện mẫu câu này** from a grammar point. Available scopes, question limits, and counts come from the backend. Each answer is graded and saved by the server, including explanation-language snapshots.

Sessions have stable original-profile URLs at `/learn/grammar/practice/{profileId}/{sessionId}`. Reload resumes saved state. History at `/learn/grammar/practice/history` supports status and grammar-point filters with opaque `before` cursors. Results retain separate correct, incorrect, and unanswered counts.

Answers and explicit End practice share the existing practice session coordinator. Conflicts and uncertain mutations reload the saved session before another explicit action. Uncertain creation opens recent history instead of repeating POST. Leaving a session preserves it for later resume.

## Learning Topics

Open **Học → Chủ đề** (`/learn/topics`) to discover published topics. Topic detail routes at `/learn/topics/{topicCode}` show introductions, reading rules, and reference tables with alternative readings and available audio. Content comes from the backend; reference tables follow every opaque `after` cursor using batches of 100 items.

Practice setup at `/learn/topics/{topicCode}/practice` uses the active LearningProfile’s server-provided options, available source count, and question-count limits. Starting is explicit. A UUID and immutable creation payload are saved before POST in user/profile-scoped browser metadata containing no tokens. Uncertain starts replay that exact payload, including after reload; explicitly starting another attempt gets a new UUID. Pending metadata is cleared on logout.

Saved sessions have stable URLs at `/learn/topics/practice/{profileId}/{sessionId}`. They retain their original profile and question snapshots even when the active profile changes or the topic is unpublished. Each explicit answer sends its zero-based option index and latest server session version. The shared practice coordinator serializes answers and confirmed abandonment, and reconciles conflicts or uncertain outcomes by reloading saved state. Final feedback remains visible before results. Leaving a session keeps it available to resume.

History at `/learn/topics/history` supports topic/status filters and opaque `before` cursors. Overall and per-topic statistics come from the three read-only progress APIs; progress pages use independent opaque `after` cursors. Completion and its `progressRecordedAt` receipt are recorded by the backend. Abandoned sessions remain reviewable and keep unanswered answers hidden. The frontend does not write progress or calculate aggregate scores from loaded history.

The six `/learning-profiles/{profileId}/learning-topic-practice` endpoints (options, create/list/detail sessions, answer, abandon) and three `/learning-profiles/{profileId}/learning-topic-progress` endpoints (summary, list, topic detail) replace the former stateless language-scoped practice/check integration. Catalog, reading rules, reference pagination, and audio remain unchanged. Browsing another catalog language does not change the active profile.

Deployment dependency: the supplied backend notes say migration `20261206043018_AddLearningTopicPracticeAndProgress` has been verified in an isolated database but is pending in the application database. Backend deployment must apply it before these APIs work; the frontend does not run migrations or fall back to stateless practice. These practice APIs do not require audio initialization.

### Listening Practice & Progress

From a Learning Topic, choose **Luyện nghe** (`/learn/topics/{topicCode}/listening`). Availability, `canStart`, and question limits come from the listening options API; reading availability is separate. Questions play their exact saved audio URL and offer written-form choices. Written prompts, terms, and optional readings are shown only after server-confirmed answers.

Saved listening sessions use `/learn/topics/listening/sessions/{profileId}/{sessionId}` and keep their original LearningProfile, question snapshots, option order, and audio URLs. Resume from the topic or `/learn/topics/listening/history`; history supports status/topic filters and opaque `before` pagination. Leaving preserves the session; ending early requires confirmation. Results retain final-answer feedback, submitted answers, replay controls, and separate unanswered counts.

Listening reuses the existing authenticated transport, practice session coordinator, multiple-choice UI, pending-start recovery, and shared on-demand audio player. Creation saves one UUID and immutable payload before POST, scoped by user, profile, and listening mode. Uncertain retries reuse them across reloads; logout clears pending metadata. Answers and abandonment serialize using the latest server session version and reconcile conflicts or uncertain outcomes with GET before another explicit action.

Listening statistics use the nine listening practice/progress endpoints under `/learning-profiles/{profileId}/listening-practice` and `/listening-topic-progress`. Summary, topic detail, and independently paginated progress (`after`) come from the backend. Only completed sessions contribute. Listening progress/invalidation stays separate from reading and other learning progress; the frontend sends no progress mutations.

Audio loads only after a click, permits repeated playback, and stops the previous clip when another starts, the question changes, the route changes, or the active profile changes. Playback failures offer an explicit retry while preserving the session and local answer selection. Public media requests contain no application JWTs or storage credentials. Existing **Nguồn âm thanh** attribution remains available. Listening has no microphone, AI, TTS, client-side grading, or fabricated replacement audio.

Deployment requires backend migration `20261208025557_AddListeningPracticeAndProgress` and eligible vocabulary with accessible audio URLs. Supplied backend notes say isolated infrastructure was verified, while the application's database/R2 were not changed by that backend task. Migration alone does not initialize audio. If foundational audio initialization already succeeded, no new audio bundle is needed. Frontend development must not run backend migrations, audio initialization, or R2 commands.

## Foundational Audio

Writing-system readings, pronunciation examples, vocabulary entries/review cards, and Learning Topic reference items use their own backend-provided `audioUrl`. Playback starts on demand, supports pause/resume and explicit retry, and stops the previous clip. Route, selection, user, LearningProfile, and profile-preference changes release active playback. Catalog rendering does not preload audio.

Open **Học → Nguồn âm thanh** (`/learn/audio-credits`) for verified recording sources, authors, modifications, and license links. Credits are a frontend attribution extract from the Japanese/German backend `Audio/manifest.json` bundles, stored in `src/features/language-foundations/data/audio-credits.json`. Refresh that attribution extract when backend audio sources change. It contains credits only and is never used to construct playback URLs. Japanese synthetic credits retain HTS Working Group, Nagoya Institute of Technology, Tokyo Institute of Technology, and the NIT ATR503 M001 CC BY 3.0 license. German synthetic audio credits distinguish the CC0 recordings from the eSpeak NG software license.

The supplied rollout notes identify `20261203035634_CompleteFoundationalLearningContent` and backend audio initialization as pending for the application database and R2 bucket. Backend deployment must apply the migration and publish/assign audio URLs. Nullable URLs remain valid while deployment is pending. The frontend consumes public audio URLs without application JWTs or storage credentials.

## Default Validation

For normal development tasks:

```bash
pnpm typecheck
pnpm lint
pnpm build
```

Automated unit/integration/E2E tests are run only when explicitly requested or during dedicated QA/release work.

