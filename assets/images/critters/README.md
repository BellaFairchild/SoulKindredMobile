# Kindred Critters / Cozy Pets — asset guide

These are Blender-rendered previews of five approved, static, textured Meshy models, not app screenshots. The downloadable models are held in the owner's private asset archive, **SoulKindred-Kindred-Critters-Meshy-Mobile.zip**. This change adds JPEGs and guidance to the public repository, not model files. No model is loaded into the app.

| Pet | Preview | Private model filename | File size | Triangles | Design |
|---|---|---|---:|---:|---|
| Ember | [JPEG](Ember_Ginger_Tabby.jpg) | `Ember_Ginger_Tabby.glb` | 1.87 MB | 5,440 | Curled sleeping ginger tabby; calm presence |
| Gizmo | [JPEG](Gizmo_French_Bulldog_Sploot.jpg) | `Gizmo_French_Bulldog_Sploot.glb` | 1.31 MB | 2,804 | Fawn French Bulldog in the approved revised sploot pose |
| Willow | [JPEG](Willow_Lop_Eared_Rabbit.jpg) | `Willow_Lop_Eared_Rabbit.glb` | 1.74 MB | 5,360 | Gentle lop-eared rabbit |
| Scout | [JPEG](Scout_Golden_Retriever.jpg) | `Scout_Golden_Retriever.glb` | 1.69 MB | 6,908 | Relaxed golden retriever |
| Pip | [JPEG](Pip_Blue_Green_Parrot.jpg) | `Pip_Blue_Green_Parrot.glb` | 1.89 MB | 6,644 | Blue-green parrot on a cedar twig; curious, slightly sassy |

## Integration before release

- Keep original Meshy exports and mobile GLBs private, with checksums and exact dimensions in the archive's `asset-manifest.json`. Don't put private archive links, credentials, model files, or downloadable asset bundles in this public repository.
- Obtain authorized model copies through the project owner for development and select an approved private distribution approach before app integration. Client-downloaded or packaged assets are not impossible to extract; don't promise absolute secrecy.
- After the Android baseline gate, start with one optional static pet at a time and an image fallback. Scout and Pip exceed the provisional 6,000-triangle target slightly; check the actual device before shipping. Pip's perch is part of the asset and its scene placement must account for the perch.
- No rig, animation, sound, ownership, unlocks, or live behavior is implemented by these previews. No chores, guilt, streak loss, loud sounds, or demands for attention. Retain all free safety and privacy controls.
- Source and rights: [3D asset provenance](../../../docs/3D_ASSET_LICENSES.md#kindred-critters-meshy-models).

## Future private asset policy

Store new 3D source files and optimized distributable models for SoulKindred (pets, keepsakes, props, companions, and sanctuaries) in owner-controlled private storage. Public GitHub changes should contain only approved static previews and build documentation unless Geekett separately approves a particular model's public distribution. Existing tracked models are not automatically removed by this policy.
