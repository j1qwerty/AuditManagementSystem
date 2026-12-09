# Audit Management System mobile app

Status: planning and folder structure only. No Expo project, dependencies, native build, APK, or implemented mobile feature exists yet. Wait for the next feature instructions before scaffolding or coding. Commands below are the planned workflow, not commands already tested against a mobile app.

## Scope and branch rules

- React Native + Expo + TypeScript. Android first; retain cross-platform compatibility for iOS later.
- All mobile work belongs on `mobile`, created from `V-0.3Z` at `9f913f540d6c1b895ceea6b57ce2613cc0674390`. Never push mobile changes to the web branch.
- Review upstream changes before every significant mobile task. Compare permissions, types, statuses, validation, workflows, seed data and documentation against the web version. Integrate relevant changes deliberately, review conflicts and test. Do not blindly merge or force-push. No automatic upstream merge.
- Commit each significant verified step separately. Keep the web client functional. Mobile app dependencies and lockfile remain independent under `mobile/`.
- No new backend is assumed: the upstream application is a browser-local prototype using IndexedDB/localStorage. A phone cannot directly access that browser database. Start with synthetic/local data; decide separately how data is imported or synchronized with web/other devices. Do not promise cross-device sync without an agreed data exchange mechanism and authorization.

## Proposed architecture and UI

Use Expo Router for native navigation; reusable design tokens and components; native stack, role-specific tabs, appropriate sheets and accessible forms. Preserve audit terminology and workflows, not desktop layouts. Use responsive touch targets, readable typography, restrained animation, lists with virtualization, lazy loading, paginated queries and loading/empty/error/offline states. Test on a real mid-range Android phone. Keep packages minimal.

Offline data: SQLite (expo-sqlite) for structured records and migrations; app-private file storage (expo-file-system) for evidence; secure storage (expo-secure-store) for keys and session secrets only. Use an explicit repository/data adapter and transactions, indexed queries and durable drafts. A future sync outbox, idempotency, version/conflict handling and permission revalidation require an agreed server or import/export protocol. Offline official approvals/dispatches must not be presented as server-confirmed. For real government audit data, require an approved security design, encryption at rest (evaluate SQLCipher in a custom development build), retention, access control, secure attachments and a device-loss policy. Expo Go is not the production security test environment. Never upload actual audit records, credentials or signing keys to public previews, build logs or the repository.

## Folder layout

```text
client/                 Existing web application, unchanged
docs/README-APP.MD      This guide
mobile/
  app/                  Expo Router screens and layouts
  assets/               Icons, fonts and images
  src/
    components/         Reusable native UI
    features/           Audit domain modules
    data/               SQLite, migrations, repositories
    services/           Platform and future API/sync adapters
    hooks/              Reusable hooks
    theme/              Design tokens
    types/              Domain contracts
  tests/                Unit/integration tests
```

Directories are placeholders only until the app is initialized. Adjust structure to the selected Expo template rather than duplicating its router directories.

## Recommended cloud tools

1. [GitHub Codespaces](https://github.com/codespaces): edit and run the project in a browser; use existing Node dev container (check supported Node version for selected Expo SDK).
2. [Expo Go](https://expo.dev/go): quick device previews for supported native modules. Use a custom development APK as soon as native functionality requires it.
3. [EAS Build](https://docs.expo.dev/build/): hosted Android APK/AAB and later iOS builds. Requires Expo account, network access and available build quota; check current pricing and credential policy. Android Studio/SDK and Java are not required on the laptop for these cloud builds.
4. GitHub Actions: repeatable tests and opt-in APK build artifact (either EAS or native Gradle on hosted runner); add mobile-specific CI later. Do not run expensive builds on every commit.
5. Expo Snack is useful for isolated UI prototypes, not the full app or release builds. Colab is not recommended for persistent development. Browser preview does not substitute for native testing.

## Cloud access and environment check

A separate mobile Codespaces configuration is in `.devcontainer/mobile/devcontainer.json`. The default web configuration is unchanged. Open https://github.com/codespaces/new, select repository `j1qwerty/AuditManagementSystem`, branch `mobile`, dev container **AMS Mobile (Expo)**, and a small machine (start with 2 cores if offered). Click Create codespace. The configuration includes Node 22, npm, Expo editor support and forwarded port 8081; it installs mobile dependencies only when the lockfile exists. Stop the Codespace when idle. Use private ports and synthetic data. Once created, use the terminal for the commands below.

ChatGPT's GitHub connection can modify committed files and inspect Actions logs/artifacts; it does not grant an interactive Codespaces terminal or Expo account session. Commit/push local edits and pull changes from GitHub. For direct agent coding and terminal testing, use a separately authorized Codex cloud environment connected to the same repository, branch mobile. Do not share personal access tokens or terminal credentials in chat.

`.github/workflows/mobile-environment.yml` checks Node/npm and configuration on a GitHub-hosted runner. It runs only on changes to its own file, the mobile devcontainer, or the explicit `mobile/.ci-check` marker on the mobile branch. To request a fresh check, update that marker with a unique value and commit/push (or use manual dispatch if GitHub exposes it; dispatch normally requires the workflow on the default branch). This is a fixed-purpose CI check, not a general remote shell. It is not an APK build or native test. Actual Expo checks and APK workflows will be added after scaffolding. No default/web branch changes required.

For EAS later, sign in at https://expo.dev, link the initialized project using EAS CLI, and configure Android signing under the approved owner. If using CI, create an Expo access token and store it directly as GitHub Actions secret EXPO_TOKEN via repository Settings > Secrets and variables > Actions. Never paste the value into chat or source. For Codespaces-only development, log in through its terminal instead. GitHub Actions native Android builds can also be configured without Expo account credentials for test builds.

## Open the repo and review upstream

On GitHub select the mobile branch, Code > Codespaces > Create codespace. Choose the mobile devcontainer using the advanced creation options; no Android toolchain is needed for Expo cloud builds. From the repository root:

```bash
git switch mobile
git pull --ff-only origin mobile
git fetch origin V-0.3Z
git log --oneline mobile..origin/V-0.3Z
git diff --stat mobile...origin/V-0.3Z
git diff mobile...origin/V-0.3Z -- client docs
```

Review relevant changes and choose a reviewed merge or targeted port; if integrating a full upstream merge, use `git merge --no-ff origin/V-0.3Z` from mobile with a clean worktree, resolve and test before pushing. Record upstream SHA reviewed. No background watcher is configured.

## Initial scaffold (after approval, one time)

Use npm for the independent Expo workspace, consistent with the existing client setup. Pin the Expo SDK/Node versions and commit mobile/package-lock.json after initialization. Check template structure and remove obsolete placeholders. Run the following in a Linux Codespace from the repository root; the temporary directory prevents overwriting existing placeholders and avoids installing twice.

```bash
node --version
npm --version
tmp_dir=$(mktemp -d)
npx create-expo-app@latest "$tmp_dir/ams-mobile" --template default --no-install
rsync -a --exclude=.git --exclude=node_modules "$tmp_dir/ams-mobile/" mobile/
cd mobile
npm install
npx expo-doctor
```

Configure a department-approved Android application ID, name, scheme, icons and version before creating the first build. Keep package IDs stable after distribution. Adapt route layout to the selected template.

## Run and check changes (after scaffold)

Run commands from `mobile/`:

```bash
npm ci
npx expo start --tunnel --go
# Scan QR with Expo Go on Android; Fast Refresh handles JS/TS edits.
# If prompted, install the Expo tunnel helper in the Codespace.
```

Other modes (stop the previous Metro process first):

```bash
npx expo start --tunnel --go --clear
npx expo start --web --port 8081
npx expo start --tunnel --dev-client
npx expo-doctor
npx tsc --noEmit
npx expo lint
npx expo export --platform android
```

For browser preview, open the forwarded 8081 port in Codespaces. Keep ports private by default. Tunnel access may be restricted by network/organization policy; use synthetic demo data only. On an actual Android phone, navigate to the changed screen/activity and check the specific workflow; no full APK rebuild for most JS changes in an installed compatible development client. Rebuild after changes to native dependencies, permissions, plugins or native configuration. Native-only APIs and offline behavior must be tested on Android, not just web. Test runner scripts and route-specific deep links will be documented when implemented.

## EAS Android build commands (after scaffold)

From `mobile/`:

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx expo install expo-dev-client
```

Link the project to the approved Expo account and use an `eas.json` configuration such as:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  }
}
```

```bash
# Custom development APK, then open Metro with --dev-client
npx eas-cli@latest build --platform android --profile development
# Standalone installable APK for testing, no Metro required
npx eas-cli@latest build --platform android --profile preview
# Google Play release bundle
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build:list --platform android
```

Follow EAS prompts for Android credentials with the authorized project owner. Store credentials securely, never commit keystores or tokens. Configure private artifact access as appropriate. Download the APK from the build details URL shown by EAS CLI or Expo dashboard; open on phone to install. The cloud build does not automatically write an APK into this repository. The production AAB is for Play submission rather than direct installation. iOS builds and Apple account/signing are deferred.

## GitHub Actions / native fallback (planned, not configured)

After app initialization, add a mobile-specific workflow with manual dispatch and optional explicit mobile build tags (e.g. mobile-build-*). Restrict branch/ref, use frozen lockfile, type/lint/tests, validate native build, upload APK and record SHA. EAS automation can use an authorized EXPO_TOKEN stored as a GitHub Actions secret, never in source. Configure signing before distributing a release. Use GitHub-hosted Linux runner for native Android Gradle fallback; no laptop SDK required. With Android SDK/JDK available on the runner and the native project generated, from mobile:

```bash
npx expo prebuild --platform android
cd android
./gradlew :app:assembleDebug
# Local debug output: app/build/outputs/apk/debug/app-debug.apk
# Release, only after signing configuration:
./gradlew :app:assembleRelease
./gradlew :app:bundleRelease
```

A standard debug APK may need Metro and is not equivalent to a standalone preview APK. Release outputs normally appear at `mobile/android/app/build/outputs/apk/release/` and `mobile/android/app/build/outputs/bundle/release/` (filenames depend on build variants/signing). Do not commit generated native folders unless intentionally adopting a native-managed workflow. Use Windows gradlew.bat if building locally later.

## Artifact locations

| Build | Location |
| --- | --- |
| EAS development / preview APK | Expo dashboard > project > Builds > build details > download |
| EAS production AAB | Same dashboard, production build |
| GitHub Actions APK (future) | Repository > Actions > mobile build run > Artifacts > downloaded ZIP |
| Native debug APK (future) | mobile/android/app/build/outputs/apk/debug/app-debug.apk |
| Native release APK/AAB (future) | mobile/android/app/build/outputs/apk/release/ and bundle/release/ |

No artifacts have been built yet. Release artifacts should record app version, build number, source commit SHA, signing status and checksum. Do not store APKs or node_modules in Git.

## Final build checklist

- [ ] Confirm approved mobile scope and Android package ID.
- [ ] Review latest V-0.3Z commits and record reviewed SHA.
- [ ] Install locked dependencies in clean Codespace; Expo Doctor, types, lint and tests pass.
- [ ] Test role-specific permissions, forms, route guards and all agreed workflows.
- [ ] Test airplane mode, restart, durable drafts, cached reads, evidence access, failed operations and recovery.
- [ ] Test authorized data transfer/sync and conflicts if implemented; do not claim unsupported synchronization.
- [ ] Verify security, encryption, secret handling, logout/data retention, attachment access and device-loss policy before real records.
- [ ] Verify Android permissions, denied permission states, UI on small/large screens, accessibility and low-memory behavior.
- [ ] Verify standalone signed preview APK on a physical Android device without Metro or internet.
- [ ] Verify upgrade from previous build without losing permitted offline data.
- [ ] Review version/build number, signing, artifact SHA/checksum and download link; no secrets or test-only data.
- [ ] Update this guide with actual commands, workflow/route tests, artifact names and known limitations.
- [ ] Commit each significant change to mobile; explicitly run final CI and document results.
- [ ] iOS remains deferred until separately requested.

## References

- https://docs.expo.dev/build-reference/apk/
- https://docs.expo.dev/build/setup/
- https://docs.expo.dev/build/eas-json/
- https://docs.expo.dev/develop/development-builds/development-workflows/
- https://docs.expo.dev/versions/latest/sdk/sqlite/
- https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace
