# Private local 3D models

This folder is a private overlay for optional local preview builds. Public GitHub, CI, and store builds do not include private GLB files.

Geekett can drop a private model here on a personal computer. The app looks for the file at startup. If the file is missing, the Cabin still opens, Gizmo stays hidden, and nothing crashes.

## What stays private

Do not commit any of these:

- Private GLB or glTF model files
- Source Blender files, ZIP archives, or texture dumps
- Download links, shared-folder links, or storage locations
- Passwords, API keys, or other credentials

Git is set to ignore everything in this folder except this README and `manifest.json`.

## Place Gizmo for a local preview (Windows)

1. Open File Explorer.
2. Open your SoulKindredMobile project folder.
3. Open `assets\private-local`.
4. Copy your private Gizmo model into that folder.
5. Rename the file to `gizmo.glb` if it has a different name. The name must match exactly, including lowercase letters.
6. Confirm the full path looks like `assets\private-local\gizmo.glb`.
7. Restart the local Expo preview so Metro can pick up the new file.

On Mac or Linux the same file lives at `assets/private-local/gizmo.glb`.

## What you should see

- If `gizmo.glb` is present, the Cozy Cabin shows a Show Gizmo / Hide Gizmo control. Gizmo starts hidden.
- If `gizmo.glb` is absent, the control stays hidden and the Cabin looks the same as the public build.
- Pip the parrot stays Coming Soon. This overlay does not turn Pip on.
- Rewards, Sparks, Keepsakes, and account data stay unchanged.

## After you add or replace the file

Stop the current preview, then start it again. A running Metro session may keep the old missing-file result until restart.

## Public builds

You do not need this file for GitHub checks, `expo export`, or public test builds. Those builds skip Gizmo safely when the private model is not on disk.
