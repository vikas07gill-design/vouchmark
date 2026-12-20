# CareerChinta app (Android + iOS)

One React Native app (Expo SDK 58, Expo Router) for both phones. It talks to the website's
mobile API (`/api/v1`, see `../docs/mobile-api.md`), so every rule (privacy, payments, approvals) stays on the server.

## What's in this first version
- Login with email code (job seeker or employer), first-time sign-up form
- Job seeker: jobs list with search, job details, apply, my applications, messages with the employer, profile and resume link
- Employer: my job posts with applicant counts, applicants list, messages, account
- Login token kept in the phone's secure storage and renewed on every app start

Resume editing, posting jobs and payments open the website for now; they move into the app next.

## Try it on your phone
```bash
cd mobile
npm install
npx expo start        # scan the QR code with the Expo Go app (Android) or the Camera (iPhone)
```
The server address is `expo.extra.apiUrl` in `app.json` (default https://careerchinta.com).

## Build for the stores (EAS, no Mac needed)
```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android   # .aab for Google Play
npx eas-cli@latest build --platform ios       # needs an Apple Developer account
```
App ids: `com.careerchinta.app` (Android and iOS).

## Checks
```bash
npx tsc --noEmit
```
