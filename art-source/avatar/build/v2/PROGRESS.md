# Lilac v2 progress log (restart from here)

- [x] Stage 1: base mesh sourced. Blender Studio Human Base Meshes v1.4.1, CC0. See LICENSE_NOTES.md.
      Body Female - Realistic chosen (adult proportions, about 7.3 heads tall). Body Female - Stylized is chibi (big head, huge eyes), rejected.
      Compare render: src/base_compare_face.png (realistic left, stylized right).
- [ ] Stage 2: stylize face
- Note: the base body mesh has NO eyeballs; the bundle's separate "eye.L/eye.R" objects (24 mm spheres) are the eyeballs. They are kept in stage1_base.blend as Eye_L and Eye_R.
- Landmarks on base (metres, z up, face looks -Y): top of skull 1.641, chin 1.419 (head height 0.222), eye centre z 1.534 x +-0.0329, nose tip z 1.502, mouth line ~1.46.
- Triangle split of base (21,160): head+neck ~7.0k, hands ~3.1k, rest (hidden under clothes) ~11k. Plan: cut body to head+neck and hands, cover the rest with hoodie/jeans/sneakers shells.
- Helper: lib_render.py (setup/shoot/clay). Run blender: /workspace/tools/blender-4.2.9-linux-x64/blender -b <file> --python <script>

## Restart 2 (4:08 PM)
- Tidied: one-off scripts moved to v2/scratch/, old debug renders to v2/scratch/img/.
- Finding: the base eye openings are narrow slits. Scaling the whole eye area (x,z) around each eye centre by ~1.5 opens them into big round eyes. Eyeballs (bundle spheres) scaled x1.62.
- Finding: v2/stage2_face.blend from the previous run had only a mild change. Rebuilt from stage1_base.blend with face_style.py (root of v2).
- Almond shaping attempt (scratch/eye_shape.py) had no visible effect on the aperture: the eyeball is a sphere seen through the lids, so the visible outline is round. Almond look will come from painted upper lash line / lid shading in the texture stage.
- Helper renders: scratch/r_face3.py (front/34/side head), scratch/ap2.py + scratch/lidprof.py (visible eye aperture maps).
- [x] 17:50 Stage 3a: body cut to head+neck (bisect z=1.372) and hands (wrist planes); eyes kept, blue irises #5A8DA3 added; skin #E8B796 (total 12906 triangles) -> stage3_dressed.blend
- [x] 17:50 Stage 3b: hoodie shell (torso, sleeves, hood, collar, front pocket, drawstrings) teal #1B98A6 (total 14258 triangles) -> stage3_dressed.blend
- [x] 17:50 Stage 3c: straight-leg jeans denim #435F82 (hips + two legs, wash/seams to be painted later) (total 14590 triangles) -> stage3_dressed.blend
- [x] 17:50 Stage 3d: low sneakers lilac #BBA6DD with white soles (total 15070 triangles) -> stage3_dressed.blend
- [x] 17:50 Stage 3e: honey-blonde #B98A64 hair cap, messy high bun, two face-framing pieces, lilac hair tie (total 16426 triangles) -> stage3_dressed.blend
- [x] 17:53 Previews (Workbench): previews/v2/comparison_turnaround.png, comparison_face.png. Total 16,426 triangles.
- [x] 17:58 Stage 3f: rough fixes. Hair cap rebuilt from the scalp with a proper hairline, bigger bun, shorter face-framing pieces; jeans hips blended into legs; sneakers stretched into low-shoe shape (total 19474 triangles) -> stage3_dressed.blend
- [x] 18:02 Stage 3g: hair cap hairline cut with clean planes (removed jagged edge); Hair cap rebuilt from the scalp with a proper hairline, bigger bun, shorter face-framing pieces; jeans hips blended into legs; sneakers stretched into low-shoe shape (total 16482 triangles) -> stage3_dressed.blend
- [x] 18:10 Stage 3h: front hairline lowered to cover the forehead (back/nape unchanged); jeans hip block made shallower and tapered; Hair cap rebuilt from the scalp with a proper hairline, bigger bun, shorter face-framing pieces; jeans hips blended into legs; sneakers stretched into low-shoe shape (total 17950 triangles) -> stage3_dressed.blend
- Next: hood needs pulling up behind the neck (side view shows it as a ball on the upper back), shoulder gaps between sleeves and torso, jagged front hairline, jeans hip block is still a visible rectangle, sneakers are plain blobs. Scripts: v2/s3/. Earlier passes kept in v2/scratch/stage3_*.blend.
- [x] 19:04 Stage 4a: MPFB2 v2.0.18 (GPL add-on) installed headless from extensions.blender.org into v2/mpfb/bl_user. Asset packs extracted: makehuman_system_assets (CC0), Shirts 02 (CC-BY), Pants 02 (CC-BY), Shoes 02 (CC-BY), Hair 01 (CC0). Created young female basemesh + low-poly proxy female1605 (CC0) -> stage4_mpfb.blend
- [x] 19:19 Stage 4b: young adult female basemesh (age 0.5, slim), face targets (bigger eyes, smaller nose, fuller lips, rounder cheeks, shorter chin), low-poly proxy female1605, low-poly eyes, eyebrow001, eyelashes01, hoodie elvs_hooded_sweat_jacket1 (Shirts 02, CC-BY), jeans elvs_jeans_straight_leg (Pants 02, CC-BY), sneakers punkduck_comfortable_sneakers (Shoes 02, CC-BY), bun rehmanpolanski_hair_bun_brown (Hair 01, CC0) -> stage4_mpfb.blend
- [x] 19:32 Stage 4c: MPFB licence table added to LICENSE_NOTES.md. Bun hair has a conflict: pack page says CC0, file header says AGPL3.
