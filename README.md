# Naiwa

Public source edition of v1.2.1 for SSE3308. The application code and comments are in English. Course examples and interface translations are stored in JSON files. This snapshot excludes deployment credentials, user data and private development history.

Choose the display and study languages in Language settings. Mandarin (default), English, Malay, Korean and Japanese each have six topics, 60 words and 30 grammar examples. Changing the interface language changes hints without changing your course. Each course has its own progress and review queue.

Open Events for daily challenges, the weekly Naiwa Cup, anonymous standings. Open Profile for badges and avatar rewards. XP is shared across courses. Run `npm test` to check lessons, grading, progress, audio files and event logic.

SSE3308 (K1) · Deep Seek V4 Pro · Language Learning Game · Learn languages through short games with Naiwa.

Sign in to study 60 words across six topics. Each Mandarin flashcard includes pinyin, an example sentence and recorded pronunciation. Play Word Match, Listen & Choose or Fill in the Blank. A perfect round unlocks Naiwa's laugh. Save notes and review mistakes until you answer correctly in two separate review rounds.

## Grammar and Sentence Builder

Open Lessons → Grammar for word order, negation, yes/no questions, time expressions, measure words and adjective predicates. Each unit includes five examples with localized hints and prerecorded audio.

In Games → Sentence Builder, tap shuffled tiles to build a sentence. Tap a selected tile to remove it. Check the answer to hear the model and see the pattern. In Mandarin, time expressions can precede or follow the subject. Finish all five questions to save the round. Review → Grammar keeps missed sentences separate from vocabulary. Two correct review rounds clear a sentence.

The browser and the study function use functions/grammar.mjs. Keep sentence IDs aligned with the MP3 files in public/sentences. Playback makes no synthesis requests.

## Game feedback

Each game tracks consecutive correct answers. Three correct answers unlock a visual combo and a short chime. Effects can be muted independently of Mandarin audio. Combos do not change scores.

See [acceptance checks and team walkthroughs](docs/QA.md).

## Run locally

Use Node.js 22.12+ in the 22.x line, npm and JDK 21. The first emulator launch downloads components. Open a terminal in the repository root.

```sh
npm ci
npm --prefix functions ci
npm test
npm run emulators
```

Wait for the emulators to start. In another terminal in the same folder run

```sh
npm run seed
npm run dev
```

Open the Vite URL and create a test account with a fictional email and a unique test password. Use at least six characters. Select three different questions. For local testing use the verification URL printed by the Auth emulator. Local accounts and data are temporary. Run the seed command after each emulator restart.

## How it works

- React and Vite render the lessons, games and review interface. Audio files in public/audio use the word IDs in functions/words.json.
- Firebase Authentication identifies each learner. Cloud Functions checks answers and saves results in a Firestore transaction. Repeated submissions with the same round ID reuse the saved result.
- Firestore rules let learners read only their own study document while the demo is open. Clients cannot write scores directly.
- Development uses local emulators under demo-naiwa. The seed script targets localhost only. No cloud credentials or paid services are needed for local development.

## Team workflow

Start with the main branch. Run npm test and npm run build before review. A production build needs the maintainer's local src/config.json for live sign-in. Without it the production preview has no sign-in service. Use npm run dev for local testing.

Production configuration and billing tools stay on the maintainer's machine. Pushing code does not deploy this site.

## Administrator dashboard

Profile shows an Admin badge and a read-only dashboard only for verified addresses listed in settings/admin.emails. Students see their own learning statistics. The study callable checks authorization on every refresh. No client role or editor delegation grants access.

The four cards count Firebase Auth accounts, completed non-review games, unique players completing those games within seven days, and today's AI requests in Malaysia time. Game counts come from round receipts across courses, not the five recent games. Only aggregate statistics and the sync timestamp reach the browser. The service account needs permission to list Auth accounts. The dashboard reads the mode and timestamp of each receipt on demand, appropriate for this small class demo.

For an isolated demo, start fresh emulators, run npm run seed then node tools/admin-demo.cjs. Compare owner@example.test and student@example.test with local password LocalDemo7!. The pending@example.test account exercises verification. Demonstrate CRUD with favorites and notes.

## Ask Naiwa

Signed-in learners can open the frog in the lower right. The current activity supplies a small snapshot of the exercise. Before submission the model is instructed to give hints. After submission it can compare the chosen answer with the solution. The tutor cannot change grades or progress.

Only sending a question contacts DeepSeek Flash. The callable tutor reads the authenticated learner's progress for the active course and sends counts, recent round summaries, exercise details, the question and up to two previous exchanges. It excludes profile fields and private notes. Do not type private information in chat. Conversations stay in browser memory on the current task. AI output can be incorrect and hints are not a guaranteed answer filter.

The tutor function uses the NAIWA_DEEPSEEK secret in Google Secret Manager. The application stores usage counters in tutorUsage/{uid} and settings/tutorUsage. Limits reset at midnight Malaysia time (20 requests per account, 300 total per day, minimum 2.5 seconds apart per account). Provider failures also count. No client-side key is required. Local emulator development can use an ignored functions/.secret.local override.

### Site help

Open Ask Naiwa → Site help or type a question about navigation. The tutor receives a short site guide and a summary of XP, owned avatars and event progress. It can suggest one destination from functions/destinations.json. Only a learner click navigates, with the usual confirmation before leaving a round. The assistant cannot redeem rewards, sign up for events or change settings. Keep functions/guide.cjs and the destination map aligned with any new pages.

## Email verification and password reset

When a new user signs in after registration, the app requests a Firebase verification email. Check spam, open the link, complete verification and click “I verified” in the app. The resend button has a 60-second browser cooldown. Only verified accounts can study, play, sync progress or use the tutor. Administrator access also requires the email allowlist.

Forgot password asks for three answers before requesting a Firebase password reset email. Five failed answer checks pause this step for 15 minutes. The questions are an app-level step. Firebase's native email reset API is still available independently. Only the email link authorizes a password change. Legacy accounts use email reset until they set new answers from their verified profile. Answer verifiers are salted and stored server-side in recovery/{uid}.

On fresh emulators run npm run seed, node tools/admin-demo.cjs, then node tools/recovery-demo.cjs. Deploy study, tutor, recovery and Firestore rules together. Keep question IDs stable across translations.
