# Copy-and-paste prompts

Replace the bracketed parts and share only the details needed for the job. Start with the [workflow guide](README.md).

## ChatGPT / BuilderBuddy: turn a goal into a ticket

> Read the matching ROADMAP.md section and AGENTS.md. Based on [goal or problem], write one small ticket with: ID, one outcome, up to three starting files, what stays unchanged, and a test that proves it works. Use plain language. Do not build or deploy yet. If device testing is needed, name the device and separate emulator proof from phone proof.

## Grok: implement one ticket

> Work on [ticket ID] at [commit/branch]. Goal: [one outcome]. Start with [files] and the relevant AGENTS.md rules. Keep [out of scope] unchanged. Done when [test]. Read only what you need; expand only for a reason you can explain. Make the smallest safe change and run the assigned checks. Reply with files changed, results, and blockers in eight bullets or fewer. Never merge or deploy without approval.

## Grok: fix a build or startup problem

> Reproduce [exact symptom] on [device/build]. Expected: [screen or behavior]. Actual: [what appeared]. Read [relevant files or short log excerpt]. Check one layer at a time: emulator, ADB connection, local development server, app. Don’t wipe data, stop unrelated processes, or change unrelated code. Report first verified failing layer, smallest fix, and what appeared on screen after retry.

## Gemini: focused second opinion

> Question: [one uncertainty]. Here is the relevant screenshot, short log, or change: [evidence]. Compare [option A] and [option B] against [one or two criteria]. Give the most likely explanation, what would disprove it, and one safe next check. Do not invent missing facts or rewrite the whole plan.

## ChatGPT: review the change before merge

> Review [pull request link or changes] for [ticket]. Check the acceptance test, any unintended changes, and the relevant safety/privacy rules. Give up to three findings in priority order with evidence. State which checks ran and which did not. Say ready or not ready. Do not merge, deploy or enable live services.

## Any bot: device test handoff

> Run only [case IDs] from docs/ANDROID-BETA-TEST-CHECKLIST.md on [device/build and commit] with assigned development accounts. Use synthetic content. Status: Pass, Fail, Blocked, or Not run. Give evidence and what to try next. Mark emulator results separately; never use them as physical-phone sign-off. A10 deletion, if assigned, goes last and affects only disposable account A.

## Any bot: save your handoff

> Summarize [ticket ID] in six lines: goal, commit/device, changed files, checks and outcomes, known blocker, next action. Include only relevant links and sanitized facts. Save it in the ticket or return it for me to paste. No full logs, passwords, keys, codes, or real user records.

## Example: first SK-003 Android startup ticket

> Goal: Get SoulKindred to the actual welcome or sign-in screen on one emulator using a development build. Actual: Pixel 9 Pro reached the development launcher, then Android showed “System UI isn’t responding.” Recheck current state before acting. Start with docs/ANDROID-BETA-TEST-CHECKLIST.md and a short sanitized startup log. Don’t wipe data, touch production, enable voice/billing, or expand 3D. Success: label the emulator and exact build, record the actual screen, and leave physical-device checks unverified.
