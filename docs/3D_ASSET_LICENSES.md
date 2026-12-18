# 3D asset licences

**Status: draft. These assets are not yet shipped in the app.**

This page copies the licence notes for the Lilac avatar build in `art-source/avatar/build/v2/`. The source notes are `art-source/avatar/build/v2/LICENSE_NOTES.md`. The model files are works in progress. Do not put them in the app until the flag in the next section is resolved.

The v0 and v1 drafts are not covered here. Those models are built only by our scripts, with no outside meshes. Original work on this avatar is credited to Geekett.

## Do not ship the bun hair

**The bun hair asset must not ship until this conflict is resolved.**

| | |
|---|---|
| Asset | `rehmanpolanski_hair_bun_brown` |
| Pack | Hair 01 (`hair01_cc0.zip`), author listed as RehmanPolanski |
| Pack page | Says **CC0**. https://static.makehumancommunity.org/assets/assetpacks/hair01.html |
| File header | Says **AGPL-3.0** ("license AGPL3") |
| Also noted | Adapted from the system ponytail01, which is CC0. The item page http://www.makehumancommunity.org/node/2477 returned an error when this was checked. |

The pack page and the file header name different licences. CC0 and AGPL-3.0 do not mean the same thing. Until someone confirms which licence actually applies, this hair must stay out of the app. If it is AGPL-3.0, shipping it would put share-alike duties on the app. Do not guess. Do not include the hair "just for now".

## Blender Studio base mesh (stages 1 to 3)

| Item | Value |
|---|---|
| Source | Blender Studio Human Base Meshes, version 1.4.1 (bundle file `human-base-meshes-bundle-v1.4.1.zip`) |
| Author | Blender Studio and community contributions |
| Official listing | https://www.blender.org/download/demo-files/ (card says "Human Base Meshes v1.4.1 ... 49 MB – CC0") |
| Direct download | https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip |
| Downloaded | Dec 7, 2026, 3:19 PM Pacific time |
| Licence | CC0 1.0 Universal (public domain dedication). Commercial use allowed, modification allowed, no credit required, no share-alike. |
| Part used | "GEO-body_female_realistic" (Body Female - Realistic), base level of the multires sculpt (10,582 vertices, 21,160 triangles). Eyes modelled by us. |

The zip itself was not committed. Download it again from the direct link above if you need it.

Stage 4 does **not** use this Blender Studio base. `stage4_mpfb.blend` uses the MPFB base mesh and the low-poly proxy `female1605`. The stage 3 file (`stage3_dressed.blend`) still contains the Blender Studio base.

## Stage 4: MakeHuman MPFB2 assets

Checked Dec 7, 2026, about 7:30 PM Pacific time.

| Item | Pack / version | Author (as listed) | Licence | Source page | Credit needed? |
|---|---|---|---|---|---|
| MPFB2 add-on | v2.0.18 (extensions.blender.org) | MakeHuman Community | GPL-3.0-or-later. It is a tool only; its code is not part of the exported model. | https://extensions.blender.org/add-ons/mpfb/ and https://static.makehumancommunity.org/about/license.html ("The source code of MPFB is shared under GPL ... All core assets are shared under Creative Commons, CC0") | No |
| Base mesh | MPFB built-in | MakeHuman Community | CC0 (licence page above) | https://static.makehumancommunity.org/about/license.html | No |
| Low-poly proxy female1605, low-poly eyes, eyebrow001, eyelashes01, skins | MakeHuman system assets (`makehuman_system_assets_cc0.zip`) | makehuman_system | CC0 (pack page and file headers: "explicitly released as CC0 in september 2020") | https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html | No |
| Bun hair: rehmanpolanski_hair_bun_brown | Hair 01 (`hair01_cc0.zip`) | RehmanPolanski | **Listed CC0 on the pack page, but the file header says "license AGPL3".** Adapted from the system ponytail01, which is CC0. **Do not ship. See the flag at the top of this page.** | https://static.makehumancommunity.org/assets/assetpacks/hair01.html (item link http://www.makehumancommunity.org/node/2477 returned an error) | Unresolved. None if it is really CC0. Do not ship while the file header says AGPL-3.0. |
| Hoodie: elvs_hooded_sweat_jacket1 | Shirts 02 (`shirts02_ccby.zip`) | Elvaerwyn | CC-BY (file header "CC_by") | https://static.makehumancommunity.org/assets/assetpacks/shirts02.html (item http://www.makehumancommunity.org/node/1450) | Yes |
| Jeans: elvs_jeans_straight_leg | Pants 02 (`pants02_ccby.zip`) | Elvaerwyn | CC-BY (file header "CC_by") | https://static.makehumancommunity.org/assets/assetpacks/pants02.html (item http://www.makehumancommunity.org/node/1802) | Yes |
| Sneakers: punkduck_comfortable_sneakers | Shoes 02 (`shoes02_ccby.zip`) | punkduck | CC BY 3.0 (file header) | https://static.makehumancommunity.org/assets/assetpacks/shoes02.html (item http://www.makehumancommunity.org/node/438) | Yes |

The asset-pack zips were not committed. Download them again from the pack pages above.

CC-BY allows commercial use and changes, with no share-alike, but requires credit. The MakeHuman wiki page that explains how to credit CC-BY assets could not be loaded (the site returned an error), so the lines below follow the standard CC-BY form: title, author, licence, source.

Suggested credit lines, for an in-app credits screen or the docs, if these clothes are ever shipped:

- "Hoodie model: elvs_hooded_sweat_jacket1 by Elvaerwyn, CC-BY, via MakeHuman asset packs (Shirts 02), https://static.makehumancommunity.org/assets/assetpacks/shirts02.html"
- "Jeans model: elvs_jeans_straight_leg by Elvaerwyn, CC-BY, via MakeHuman asset packs (Pants 02), https://static.makehumancommunity.org/assets/assetpacks/pants02.html"
- "Sneakers model: punkduck_comfortable_sneakers by punkduck, CC BY 3.0, via MakeHuman asset packs (Shoes 02), https://static.makehumancommunity.org/assets/assetpacks/shoes02.html"

Hair tie torus: made by us.
