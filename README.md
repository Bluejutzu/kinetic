# Kinetic

Short home workouts for stronger, calmer joints, with a body map and feeling check-ins. A personal tool, not a
medical device.

Expo SDK 58 (dev build) · Convex · Clerk (the same instance as Blight, so the same Discord sign-in) · optional Apple
Health.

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

## Build and install on an iPhone

The IPA is built on a GitHub Mac runner, because building iOS needs Xcode.

1. Set the repository variables `EXPO_PUBLIC_CONVEX_URL` (the production deployment) and
   `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`.
2. Push to `main`, or run **iOS build** from the Actions tab. Pick `development` for a build that loads its code from
   `bun run start` on your PC.
3. Download the `Kinetic-ipa` artifact from the run and unzip it.
4. In Sideloadly, plug in the iPhone, drag in `Kinetic.ipa`, enter your Apple ID and press Start.
5. On the phone, trust the profile under Settings → General → VPN & Device Management.

A free Apple ID signs apps for **7 days**. Before that runs out, sideload the same IPA again over the top. That keeps
the app and its scheduled check-ins. Deleting the app instead removes its pending notifications. Your data lives in
Convex either way.

## Clerk

In Clerk's production instance under Native applications, `kinetic://callback` must be on the mobile SSO redirect
allowlist.
