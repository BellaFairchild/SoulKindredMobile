# Lilac v0 draft (Soul Kindred companion)
Made from scratch in Blender 4.2.9 LTS by script (no outside assets), so the model belongs to Soul Kindred / Geekett.
Rebuild: `/workspace/tools/blender-4.2.9-linux-x64/blender -b --factory-startup -P scripts/build_lilac.py`
Previews: `blender -b -P scripts/render_previews.py -- all` then `python3 scripts/compare.py`
Checks: `blender -b -P scripts/check_rig_and_loop.py`, `npx @gltf-transform/cli inspect lilac_v0_draft.glb` (saved in inspect_report.txt)

Colours (sRGB): hoodie deep teal #1B98A6 (was blue #38BDF8, changed by Bella), hair #E8C77A with #C9A35A shading, hair tie #BBA6DD, iris #4A90D9, iris rim #2C5A92,
pupil #14202E, brows #B08A5A, lash line #4A3426, skin #E3A07D, cheeks #D98466, lips #C46953, joggers #F2EDE8,
sneakers #BBA6DD, soles and laces #F7F7F5. No textures (vertex colours on skin and hair, solid colours elsewhere).
