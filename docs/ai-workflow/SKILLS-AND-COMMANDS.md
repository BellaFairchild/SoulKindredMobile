# Skills and commands cheat sheet

Pick one item from the [skill menu](../../skills.md). Give the bot one ticket, the files it should start with, and a check that proves the job is done.

Run these commands from the SoulKindredMobile folder. Use only the approved development environment and test accounts. Never paste private records, keys, or codes.

| Command | What it does |
| --- | --- |
| `git status --short -b` | See the current branch and any local changes. |
| `git rev-parse --short HEAD` | Copy the exact build’s short code version into the ticket. |
| `npm ci --legacy-peer-deps` | Install the project’s pinned packages; use in a clean checkout when needed. |
| `npm run test:safety` | Run the standard safety checks. |
| `npm run test:beta` | Run automated beta checks, not a phone test. |
| `npx tsc --noEmit` | Check TypeScript without creating output files. |
| `npx expo export --platform android` | Check that the Android app files package successfully; not an install. |
| `adb devices -l` | List connected Android devices. Use Android SDK Platform-Tools. |
| `npx expo start --dev-client` | Start the local server for an installed development build; reuse a working server. |
| `npm run android` | Build/install the development app on an approved Android target when needed. |

On Windows, if `adb` isn't on your path, run:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices -l
```

An Android export does not install the app. The development launcher is not the app's welcome screen. Label emulator results separately and use the [Android test checklist](../ANDROID-BETA-TEST-CHECKLIST.md) for real-phone verification.
