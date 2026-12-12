# Kinetic

Short home workouts for stronger, calmer joints, with a body map and feeling check-ins. A personal tool, not a
medical device.

Expo SDK 58 (dev build) · Convex · Clerk (the same instance as Blight, so the same Discord sign-in).

## Develop

```powershell
bun install
bunx convex dev
```

`convex dev` writes `CONVEX_DEPLOYMENT` and `EXPO_PUBLIC_CONVEX_URL` to `.env.local`. Add
`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` there too (see `.env.example`). Each Convex deployment needs
`CLERK_JWT_ISSUER_DOMAIN=https://clerk.blight.run`.

Seed or refresh the exercise library at any time. It's idempotent:

```powershell
bun run seed
```

Checks (format, lint, typecheck, tests):

```powershell
bun run check
```

### Design preview in the browser

The real screens also run on the web, on saved data instead of Convex and Clerk. Capture the data from
your dev deployment once (it fills a `preview-full` user with mock data and leaves `preview-empty` blank):

```powershell
bun scripts/preview-data.ts
```

Then start it and open `http://localhost:8082`. Add `?data=empty` to see a new account, `?data=full` to go back.

```powershell
bunx expo start --web --port 8082
```

## Production backend

Deploy the Convex functions, then seed the library there once (and again whenever the library changes):

```powershell
bunx convex deploy
bunx convex run seed:run --prod
```

Always deploy the backend before you ship app code that calls new functions.

## Build the IPA

iOS apps can only be built with Xcode, so the IPA is built on a GitHub Mac runner by the **iOS build** workflow. It
runs on every push to `main` that touches app code, or by hand.

One-time setup, with the production values:

```powershell
gh variable set EXPO_PUBLIC_CONVEX_URL --body "https://<your-prod-deployment>.convex.cloud"
gh variable set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY --body "pk_live_..."
```

Start a build, wait for it, and download the IPA:

```powershell
gh workflow run "iOS build" -f kind=release
```

```powershell
$run = gh run list --workflow "iOS build" --limit 1 --json databaseId --jq ".[0].databaseId"
gh run watch $run --exit-status
gh run download $run -n Kinetic-ipa -D build
```

That leaves `build\Kinetic.ipa`. The artifact is kept for 7 days. Use `-f kind=development` (artifact
`Kinetic-dev-ipa`) for a build that loads its code from `bun run start` on your PC.

On a Mac, the workflow boils down to:

```sh
bunx expo prebuild --platform ios
cd ios && xcodebuild -workspace Kinetic.xcworkspace -scheme Kinetic -configuration Release -sdk iphoneos \
    -destination 'generic/platform=iOS' -derivedDataPath build CODE_SIGNING_ALLOWED=NO
```

followed by ad-hoc signing the app with its entitlements and zipping it into `Payload/` (see the workflow).

## Install with Sideloadly

On Windows, Sideloadly needs iTunes and iCloud installed from Apple's website, not the Microsoft Store versions.

1. Plug the iPhone in with a cable and tap **Trust** on the phone if it asks.
2. Open Sideloadly, drag in `Kinetic.ipa`, pick the phone, enter your Apple ID and press **Start**. Enter the code
   Apple sends if it asks.
3. On the phone, open Settings → General → VPN & Device Management, tap your Apple ID and trust it.
4. If iOS asks for it, turn on Settings → Privacy & Security → Developer Mode and let the phone restart.

**The 7-day re-sign.** A free Apple ID signs apps for 7 days, and allows 3 sideloaded apps at once. Before the week
is up, sideload the same IPA again over the top. That keeps the app, your sign-in and its scheduled check-in
reminders. If it does expire, the app won't open until you sideload it again, but nothing is lost: your data lives
in Convex. Deleting the app instead of re-signing removes its pending reminders.

**Apple Health** doesn't work with a free Apple ID, because Sideloadly's free signing drops the HealthKit permission.
Settings has a test button that shows this. Everything else works without it.

## Updates without sideloading

JavaScript changes can go out as over-the-air updates. The app checks when it opens, and Settings shows the installed
build and a manual check. Build the bundle with the production values (not `.env.local`, which points at dev):

```powershell
$env:EXPO_PUBLIC_CONVEX_URL = gh variable get EXPO_PUBLIC_CONVEX_URL
$env:EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY = gh variable get EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY
$env:EXPO_NO_DOTENV = "1"
bunx expo export --platform ios --output-dir dist
bunx eas-cli update --channel production --environment production --skip-bundler --input-dir dist --platform ios --non-interactive --message '"what changed"'
```

Updates only reach installs with the same app version. Adding a native module means bumping `version` in
`package.json` and `app.config.ts` and sideloading a new IPA.

## Your data

Everything is stored per Clerk user in Convex, and every function checks who's signed in. Settings → **Delete all my
data** removes every session, set, feeling log, check-in, template and setting. Your sign-in stays.

## Clerk

In Clerk's production instance under Native applications, `kinetic://callback` must be on the mobile SSO redirect
allowlist.

## Credits

- Body map artwork from [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter),
  MIT, see `licenses/`.
- Exercise photos from [free-exercise-db](https://github.com/yuhonas/free-exercise-db), public domain.
- Exercise videos are YouTube embeds, credited to their creators in the app.
