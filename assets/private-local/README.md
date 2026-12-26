# Private local 3D models

This folder is a private overlay for optional local preview builds. Public GitHub, CI, and store builds do not include private GLB files.

Geekett can drop a private model here on a personal computer. The app looks for the file at startup. If the file is missing, the Cabin still opens, optional private models stay hidden, and nothing crashes.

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

## Place Warm Hearth Ember for a local preview (Windows)

1. Open File Explorer.
2. Open your SoulKindredMobile project folder.
3. Open `assets\private-local`.
4. Copy your private Warm Hearth Ember model into that folder.
5. Rename the file to `warm_hearth_ember.glb` if it has a different name. The name must match exactly, including lowercase letters.
6. Confirm the full path looks like `assets\private-local\warm_hearth_ember.glb`.
7. Restart the local Expo preview so Metro can pick up the new file.

On Mac or Linux the same file lives at `assets/private-local/warm_hearth_ember.glb`.

Warm Hearth Ember appears on the Cabin mantel only when the signed-in account has earned the canonical keepsake `warm_ember_ash`. The private file does not award the keepsake.

## Place Aria for a local preview (Windows)

1. Open File Explorer.
2. Open your SoulKindredMobile project folder.
3. Open `assets\private-local`.
4. Copy your private Aria cabin rig into that folder.
5. Rename the file to `aria_cabin.glb` if it has a different name. The name must match exactly, including lowercase letters.
6. Confirm the full path looks like `assets\private-local\aria_cabin.glb`.
7. Restart the local Expo preview so Metro can pick up the new file.

On Mac or Linux the same file lives at `assets/private-local/aria_cabin.glb`.

## What you should see

- If `gizmo.glb` is present, the Cozy Cabin shows a Show Gizmo / Hide Gizmo control. Gizmo starts hidden.
- If `gizmo.glb` is absent, the control stays hidden and the Cabin looks the same as the public build.
- If `warm_hearth_ember.glb` is present and the signed-in account owns Warm Hearth Ember, the keepsake sits on the Cabin mantel.
- If `warm_hearth_ember.glb` is absent, or the signed-in account has not earned Warm Hearth Ember, the mantel stays empty.
- If `aria_cabin.glb` is present, the Cozy Cabin shows a Show Aria / Hide Aria control. Aria starts hidden.
- If `aria_cabin.glb` is absent, the Aria control stays hidden and the Cabin looks the same as the public build.
- When Aria is shown, she sits in the approved armchair facing the camera. The armchair, mantel, and camera stay still.
- Pip the parrot stays Coming Soon. This overlay does not turn Pip on.
- Rewards, Sparks, Keepsakes, and account data stay unchanged. The overlay never writes or duplicates rewards.

## After you add or replace the file

Stop the current preview, then start it again. A running Metro session may keep the old missing-file result until restart.

## Public builds

You do not need these files for GitHub checks, `expo export`, or public test builds. Those builds skip Gizmo, Warm Hearth Ember, and Aria safely when the private models are not on disk.
