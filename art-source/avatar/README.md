# Lilac avatar source

This folder is a backup of the artwork and Blender files for the Lilac companion. The phone app does not load anything in here.

These files are drafts. Work is still in progress. Nothing in this folder has shipped in the app.

Original work is credited to Geekett.

## concepts

Pictures and written notes that show the look we are aiming for.

- The PNG and JPG files are concept pictures.
- `brief.md` is the written description: who the companion is, the colours, and notes for modelling.
- `rpm-style/` is a later set of pictures with a more realistic style. Lilac is the character that was chosen. The `lilac-v2`, `lilac-v3`, and `lilac-v4` folders are tries at hair, eyes, and clothing colours for that character.

## build

The 3D files.

- **v0 and v1** are the files named `lilac_v0_draft` and `lilac_v1_draft` (each has a `.blend` and a `.glb`). They are built entirely by the Python scripts in `scripts/`. No outside models are used.
- **v2** is a later build. It is made from licensed base body assets, using the MPFB add-on inside Blender. The stage files are in `v2/`: `stage1_base.blend`, `stage2_face.blend`, `stage3_dressed.blend`, and `stage4_mpfb.blend`. What changed at each stage is in `v2/PROGRESS.md`. Where the base assets came from is in `v2/LICENSE_NOTES.md`.
- `v2/scratch/` holds small helper scripts from the build. They are not the main model.
- `v2/s3/` holds the scripts that dress the stage 3 model.
- `previews/` holds rendered pictures of the drafts: turnarounds, face close-ups, and front, side, and back views. `previews/v0/`, `previews/v1/`, and `previews/v2/` are the sets for each version. `previews/blue_hoodie_draft/` is an earlier hoodie colour try. The loose pictures sitting directly in `previews/` match the v0 set.

## How to open them

1. Install Blender 4.2. These files were saved with Blender 4.2.9 LTS.
2. In Blender, choose File, then Open, and pick a `.blend` file.
3. Good starting points are `build/lilac_v0_draft.blend`, `build/lilac_v1_draft.blend`, and `build/v2/stage4_mpfb.blend`.

`build/README.md` has the old command that rebuilt the v0 draft. That command points at the Blender program on the computer where the draft was made. On a new computer, open Blender 4.2 yourself and use that install instead of the old path.

## What was left out

The third-party asset packs were left out on purpose. They are about 2 GB of zip files. You can download them again from the web addresses in `build/v2/LICENSE_NOTES.md`. Blender autosave files (names ending in `.blend1`) and scratch render passes were left out too.

Before any of these models go into the app, read `docs/3D_ASSET_LICENSES.md`. The bun hair asset must not ship until its licence conflict is resolved.
