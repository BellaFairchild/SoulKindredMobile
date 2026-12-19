# 3D Asset Licenses

This file records bundled sanctuary meshes used by the SoulKindred 3D runtime. Keep owner names to the public name only.

## `assets/models/sanctuaries/cozy_cabin_baked_jpeg_v2.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom cozy cabin scene commissioned via Fiverr artist with commercial rights owned by Geekett; baked and optimized in Blender 5.0.1 + gltf-transform (1.97 MB, 17,497 tris, 9 draw calls, JPEG/PNG textures). |
| Runtime notes | Unlit baked JPEG textures plus a 256×512 PNG flame card. No Draco/KTX2, so the file loads with standard `useGLTF` on `expo-gl`. |
| Credit review | Some furniture/prop sub-meshes originally included by the Fiverr artist came from Sketchfab/ArtStation with original authors unlisted; flagged for CC-BY credit review if the artist supplies a source list. |

## `assets/models/sanctuaries/worry_fire_camping_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 1.52 MB, 22,061 triangles, 7 draw calls. |
| Runtime notes | Worry Fire camping night sanctuary. JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. |

## `assets/models/sanctuaries/reflection_lake_logcabin_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 2.54 MB, 27,447 triangles, 11 draw calls. |
| Runtime notes | Reflection Lake log-cabin deck sanctuary. JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. |

## `assets/models/sanctuaries/resting_room_porch_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 2.15 MB, 8,906 triangles, 10 draw calls. |
| Runtime notes | Resting Room beach-porch sanctuary. JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. |

## Distribution and sound assets (growth plan)

The tiny-first-download target ships only the optimized Cabin and static fallback; validate rights before bundling or hosting any additional world. Obtain a source/credit list for the flagged third-party props before public distribution; if rights cannot be confirmed, replace or remove those components. Track source, creator, permission/license, attribution, asset hash, compressed bytes, triangles/draw calls and fallback for each new asset. No unsupported claims of ownership.

**Soft Ember Glow** is Geekett's approved *sound reference*, not an integrated asset: soft fireplace, faint window rain, no sharp pops. Candidate source credits: [Davor — Fire crackling in fireplace](https://freesound.org/people/Davor/sounds/382616/) and [nicoproson — RAIN on glass window](https://freesound.org/people/nicoproson/sounds/648529/) (CC0 as recorded during audition; reconfirm and retain provenance when importing). Do not imply the preview itself is a seamless production loop. Confirm rights and actual encoded loop, opt-in volume, interruption and device playback. Use only licensed artwork/audio in store screenshots and preview footage; no invented UI.
