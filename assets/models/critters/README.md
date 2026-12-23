# SoulKindred · Kindred Critters / Cozy Pets
Five static, textured Meshy 3D models, created from the approved concept direction. The revised French Bulldog uses the approved sploot pose. Pip uses the approved blue-and-green parrot design on a cedar perch.

| Pet | Model | Behavior direction |
|---|---|---|
| Ember | Ginger tabby | Quiet sleeping companion |
| Gizmo | Fawn French Bulldog, sploot | Relaxed, friendly |
| Willow | Lop-eared rabbit | Gentle and calm |
| Scout | Golden retriever | Warm and loyal |
| Pip | Blue-green parrot | Curious, slightly sassy; head tilts and occasional quiet feather fluff |

These GLBs contain the actual Meshy geometry and three existing texture maps. Mobile copies keep the same triangle geometry and UVs. Texture resolution was reduced (1024 px color, 512 px metallic/roughness, 512–1024 px normal) and approximate real-world scale established; the bottom of each mesh is grounded. The bird's perch is part of the same model; set its scene placement relative to the perch, not its tail. Exact sizes, geometry counts and file hashes are in asset-manifest.json.

The original full-resolution exports remain untouched. All five model files are under 2 MB each. Scout and Pip are slightly above the provisional six-thousand-triangle target. Test on Android with one pet visible at a time and with low-memory fallbacks before release. No behavior, rig, animation, sound or app integration is included yet. The original approved concept images and full-resolution GLBs are separately retained.

Keep pets optional: no feeding chores, guilt, streak loss, loud sounds or demands for attention. No companion AI behavior is implied by a static model. The character name and personality are design directions, not a claim of implemented interaction.

## Repository placement and release status

- Models and the integrity manifest live here; individual rendered JPEG previews are in [assets/images/critters](../../images/critters/). These are actual Blender renders of the mobile GLBs, not live app screenshots.
- These assets are staged for future integration. No scene registration, app import, unlock rules, or automatic download is enabled by this change. Full-resolution source exports remain outside the repository.
- Import via the active sanctuary renderer after the Android baseline gate. Start with one optional pet, no animation required, and keep the normal scene usable if the pet fails to load. Use the still image as the pet's static preview.
- See the [3D asset provenance record](../../../docs/3D_ASSET_LICENSES.md#kindred-critters-meshy-models) for source and usage notes. Do not treat public repository access as a separate permission to reuse these assets.
