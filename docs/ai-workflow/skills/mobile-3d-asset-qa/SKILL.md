---
name: mobile-3d-asset-qa
description: "A Blender/Meshy asset, character rig, or scene is added."
---

# Mobile 3D Asset & Scene QA

## When to use
A Blender/Meshy asset, character rig, or scene is added.

## Working steps
1. Read the assigned ticket and `AGENTS.md`. Pull only the relevant instructions and code. Don’t repeat the whole roadmap.
2. Record rights and source; verify GLB fits the manifest and has a static poster. Target <=8 MB per scene, <=4 MB per rig, <=50k visible triangles and <=60 draw calls for the scene. Verify fallback and 15-minute warmth/battery behavior on a real Android phone.
3. Record the real result on the ticket. If a prerequisite is missing, mark it Blocked instead of guessing or claiming success.

## Return
Asset report, performance evidence, and remaining problems. Don’t ship an untested renderer or replace existing worlds without a scoped ticket.

## Boundaries
Use dev/test data only. No secrets, real records, unauthorized merge, deploy, paid changes or live voice/billing. Use plain language in the handoff.

[Roadmap](../../../../ROADMAP.md) · [Agent rules](../../../../AGENTS.md) · [Android test checklist](../../../ANDROID-BETA-TEST-CHECKLIST.md)
