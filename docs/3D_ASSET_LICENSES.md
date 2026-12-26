# 3D Asset Licenses

This file records bundled sanctuary meshes used by the SoulKindred 3D runtime. Keep owner names to the public name only.

## `assets/models/sanctuaries/cozy_cabin_baked_jpeg_v3.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom cozy cabin scene commissioned via Fiverr artist with commercial rights owned by Geekett; baked and optimized in Blender 5.0.1 + gltf-transform (2.39 MiB / 2,507,056 bytes, 18,065 tris, 10 draw calls, JPEG/PNG textures). |
| Layout notes | Focus Hearth V1: armchair turned to face the camera beside the fireplace, square coffee table removed, round wooden table restored from the same cabin source on the front-left of the rug. Includes `SK_PhoneCam` and `SK_FocusHearthCam`. |
| Mantel shelf | Custom rustic timber mantel shelf with two round log brackets, modeled for the cabin under Geekett and centered above the fireplace. |
| Window backdrop | Approved mountain lake view. Outdoor mountain lake scenes for dawn, day, dusk, and night are AI-generated from Geekett's reference image. The dusk mountain lake view is embedded in this GLB as a crisp 1024×1024 JPEG window texture. |
| Runtime notes | Unlit baked JPEG textures plus a 256×512 PNG flame card. No Draco/meshopt/KTX2/WebP, so the file loads with standard `useGLTF` on `expo-gl`. Gentle runtime flame flicker, a single-draw-call ember effect, and a localized hearth glow are added in the app, not inside this GLB. The fireplace mantel mesh stays still. |
| Credit review | Some furniture/prop sub-meshes originally included by the Fiverr artist came from Sketchfab/ArtStation with original authors unlisted; flagged for CC-BY credit review if the artist supplies a source list. |

## `assets/models/sanctuaries/worry_fire_camping_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 1.52 MB, 22,061 triangles, 7 draw calls. |
| Runtime notes | Worry Fire camping night sanctuary. JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. Gentle runtime flame flicker and a single-draw-call ember effect are added in the app, not inside this GLB. |

## Worry Fire stills (`assets/images/sanctuaries/worry-fire/`)

| Field | Record |
| :--- | :--- |
| Files | `worry_fire_dawn.jpg`, `worry_fire_day.jpg`, `worry_fire_dusk.jpg`, `worry_fire_night.jpg` |
| Owner / public name | Geekett |
| Source | 1080×1920 portrait JPEG stills of the Worry Fire camping scene. Commercial rights owned by Geekett. Dawn, day, and dusk were derived by recolouring the Fiverr artist's original camping scene sky texture. Night is unchanged from that original scene. No AI art used. |
| Runtime notes | Time-of-day 2D fallbacks for weak phones, reduced motion, web, and WebGL error recovery. No companion, journal, mood, or account data is present in the stills. |

## `assets/models/sanctuaries/reflection_lake_logcabin_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 2.54 MB, 27,447 triangles, 11 draw calls. |
| Runtime notes | Legacy Lake Cabin log-cabin deck model (previously mapped incorrectly to Reflection Lake; excluded from current live registry). JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. |

## `assets/models/sanctuaries/resting_room_porch_jpeg.glb`

| Field | Record |
| :--- | :--- |
| Owner / public name | Geekett |
| Source | Custom 3D scenes commissioned via Fiverr artist with commercial rights owned by Geekett; baked lighting from artist source GLBs, optimized with `gltf-transform` + JPEG/PNG textures (no Draco/KTX2/WebP). 2.15 MB, 8,906 triangles, 10 draw calls. |
| Runtime notes | Legacy Beach Bungalow beach-porch model (previously mapped incorrectly to Resting Room; excluded from current live registry). JPEG for opaque maps, PNG for maps with real transparency; all 1024×1024. Loads with standard `useGLTF` on `expo-gl`. |

## Focus Hearth stills (`assets/images/sanctuaries/focus-hearth/`)

| Field | Record |
| :--- | :--- |
| Files | `focus_hearth_dawn.jpg`, `focus_hearth_day.jpg`, `focus_hearth_dusk.jpg`, `focus_hearth_night.jpg` |
| Owner / public name | Geekett |
| Source | 1080×1920 portrait JPEG stills rendered from `cozy_cabin_baked_jpeg_v3.glb` using the Focus Hearth camera (`SK_FocusHearthCam`). Derived from the same Fiverr-commissioned cabin; commercial rights owned by Geekett. |
| Window backdrop | Each still shows the approved mountain lake window view for that time of day. Dawn, day, dusk, and night outdoor mountain lake scenes are AI-generated from Geekett's reference image. The dusk view is the same backdrop embedded in `cozy_cabin_baked_jpeg_v3.glb`. |
| Mantel shelf | Each still includes the approved rustic timber mantel shelf with two round log brackets centered above the fireplace. |
| Runtime notes | Time-of-day 2D fallbacks and privacy-safe Focus Hearth share-card artwork. No companion, journal, mood, or account data is present in the stills. |

## Private local overlay (`assets/private-local/`)

Optional private models, starting with Gizmo, Warm Hearth Ember, and Aria, stay on Geekett's machine in `assets/private-local/`. Public GitHub keeps only the README and `manifest.json` stub. Private GLBs, archives, credentials, and download locations are gitignored and must not be committed. Missing files skip safely in CI and public `expo export` builds. Warm Hearth Ember uses the gitignored local file `warm_hearth_ember.glb` and appears on the Cabin mantel only after confirmed account ownership of `warm_ember_ash`. Aria uses the gitignored local file `aria_cabin.glb`, stays hidden until Show Aria is chosen, and sits in the approved Cabin armchair without moving the chair, mantel, or camera.

## Distribution and sound assets (growth plan)

The tiny-first-download target ships only the optimized Cabin and static fallback; validate rights before bundling or hosting any additional world. Obtain a source/credit list for the flagged third-party props before public distribution; if rights cannot be confirmed, replace or remove those components. Track source, creator, permission/license, attribution, asset hash, compressed bytes, triangles/draw calls and fallback for each new asset. No unsupported claims of ownership.

**Soft Ember Glow** remains Geekett's approved *sound reference* for fireplace plus faint window rain. The four owner-approved CC0 sanctuary loops now bundled under `assets/audio/sanctuaries/` are recorded in [INVENTORY.md](../assets/audio/sanctuaries/INVENTORY.md): Focus Hearth cabin fire, Worry Fire Lakeside Embers v3, Reflection Lake Quiet Dock, and Cozy Desk / Rainlight Study rain. Playback is local, opt-in, off by default, and stops on scene exit, Get Help, background, and sign-out. Real-device speaker and headphone listening is still required before claiming loop quality. Use only licensed artwork/audio in store screenshots and preview footage; no invented UI.

## Illustrated sanctuary artwork

The seven sets under `assets/images/sanctuaries/artwork/` are AI-generated illustrations created for Soul Kindred from Geekett Studio's approved art direction, with no interface baked into the pixels. They are illustrations, not screenshots or replacements for a 3D world, its camera, or the selected companion. Keep this distinction in marketing and in the app.

Each world has a 1280 × 720 hero, 640 × 360 desktop card and 480 × 600 mobile card. The local, URL-free JPEGs total approximately 2.25 MB. Home uses Cabin and Journey cover art; World Map shows all seven sets and opens each hero. Moonflower Nook, Rainlight Study, Beach Bungalow, and Lake Cabin appear as artwork only, without new live entry points. Existing 3D scene files and static fallback posters are unchanged.
