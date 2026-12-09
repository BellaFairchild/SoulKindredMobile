# Soul Kindred companion avatar: character brief and 3 concepts

Prepared by Dez (design director) for Cleo (3D) and Bella (final pick). Date: Dec 7, 2026.
Status: concept art only. Nothing has been sent to anyone. Bella picks one.

## Files
- concept-1-hearth.png, concept-2-moss.png, concept-3-dusk.png (front view left, side view right, plain light background, no text)
- overview.png (all three side by side, labels added afterwards)

## 1. Who the companion is
A calm, kind, cozy friend who lives in the cabin with you. Quiet, patient, a good listener. It never rushes you, never performs, never startles. Think of a soft toy that happens to be good company.

Personality words: calm, gentle, warm, attentive, a little sleepy, never pushy.
Gender: neutral on purpose. No curves, no broad shoulders, no gendered hair or clothing cues. Each concept has a neutral option (see notes). Skin tone, hair colour and clothing colours are swappable by using separate colour regions in the texture (see section 5).

## 2. Shape language
- Soft, round and toy-like (clay or vinyl toy feel). No sharp corners anywhere.
- Big rounded head (about 1/3 to 1/4 of total height), short soft limbs, mitten-like hands, rounded boots.
- Matte surfaces, no shine, no glossy skin.
- Silhouette must read from far away: three different outlines (straight sweater, long cardigan, bell-shaped poncho).
- Relaxed neutral standing pose in a gentle A-pose (arms about 30 to 40 degrees away from the body), feet about shoulder width. No flashy poses.

## 3. Colour palette (HEX)
Matched to the app. The cabin art is warm wood, firelight, forest green and stone. The app UI is deep night navy with teal and lavender glows. So the avatar uses warm cabin neutrals, plus one accent that echoes the app (teal or lavender).

App colours (from src/theme/colors.ts, for reference): background #050A16, aurora teal #26C7D9, aurora cyan #73F4FF, aurora lavender #C588FF, navy #0A1F2E, text #F6FBFF.

Concept colours below were read from the concept images, so treat them as targets to match by eye, not exact. Cleo can adjust in the texture.

| Concept | Main | Second | Accent | Hair | Skin (option) |
|---|---|---|---|---|---|
| 1 Hearth | Sweater cream #EEDAC1 | Trousers warm brown #956E51 | Boots oat #E6CEB2 | Chestnut #A17254 | Light warm #E5C8AA |
| 2 Moss | Cardigan forest green #657159 | Trousers oatmeal #DBCAB0, tee #F2E1CD | Slippers brown #8B664B | Espresso #35271E | Deep brown #8B603E |
| 3 Dusk | Poncho lavender #B5A3BD | Trousers slate blue #596E8D | Beanie teal #5FBABF, socks cream #EFDAC5 | Charcoal brown #635E5A | Light peach #FFDDC7 |

Shared: cream #F4E9D8 for knit, face feature colour dark brown #3B2A22 (eyes, mouth). Aim for the avatar to feel warm against the cabin's brown wood and cool against the app's navy.

## 4. Concepts

### 1 Hearth
Chunky cream cable-knit sweater with a soft rolled collar, warm brown rounded trousers, round oat boots. Smooth bowl-cut hair as one rounded shape. About 4 heads tall, straight and sturdy silhouette. Mood: warm, fireside, the most "classic cozy".
Neutral option: swap hair to a slightly longer rounded bob, same shape budget. Change skin and hair colours freely.
Note for Cleo: the cable pattern is texture only (paint or normal-free colour variation). Do not model the cables. Sweater is one smooth shell with a rolled collar and cuffs as simple rounded rings.

### 2 Moss
Long soft forest-green open cardigan with two big round patch pockets, plain oatmeal tee, loose cream trousers, soft round slippers. Curly cloud hair with a round bun, built as a few big fused lumps, no strands. About 5 heads tall, slightly taller and softer, A-line silhouette. Mood: grounded, forest, gentle and wise.
Neutral option: drop the bun for a plain rounded cloud shape. Cardigan reads as a simple open robe-like shape.
Note for Cleo: hair is the riskiest part for the budget. Keep it to about 6 to 10 big lumps and limit the lump count in the final model (see section 5). Pockets can be painted on instead of modelled to save triangles.

### 3 Dusk
Slouchy teal beanie with a round pom, dusty lavender poncho-style knit with a wide rounded hem, short slate trousers, chunky cream socks with soft shoes. Hair only shows as a small smooth edge under the hat. About 3.5 heads tall, very round bean shape. Mood: sleepy, twilight, the most playful and the most "app-aligned" colour story (teal and lavender).
Neutral option: skin and hair colours swappable. The hat hides most hair, which makes this the cheapest in the budget and the easiest for gender-neutral reading.
Note for Cleo: the poncho is a bell shape that hides the arm joints and hips, which makes rigging easier, but the hem will clip with the arms in some animations. Keep arms narrow and the hem stiff, or keep the hem short.

## 5. Modeling notes for Cleo

### Triangle budget (target 12k to 20k total, hard limit 30k)
Suggested split for a 16k model:
| Part | Triangles |
|---|---|
| Head and face (skull, ears, nose, eye sockets, mouth) | 3,000 to 4,000 |
| Hair (or hat) | 1,500 to 3,000 (concept 2 closer to 3,000; concept 3 uses the hat) |
| Torso and sweater or cardigan or poncho | 3,000 to 4,500 |
| Arms and hands | 1,800 to 2,400 |
| Legs and trousers | 1,800 to 2,400 |
| Feet, boots or slippers | 800 to 1,200 |
| Spare for fixes and small shapes (collar, pockets, pom) | 700 to 1,500 |

Spend more on the head, the shoulders, the elbows and knees (the bend areas), and the hands. Spend less on the lower legs and the back.
Keep one body mesh plus separate hair and clothing meshes only if they share the atlas, as in the avatar pipeline skill. About 40 bones, never above 65.

### Texture layout (1 or 2 maps, 1024 px)
- Map 1 (1024): body atlas. Skin, face, hands in the top-left quarter, with the face getting the biggest block. Clothing colours and simple knit patterns in the rest. Everything is flat colour blocks, with a light painted cable or knit pattern for concept 1, fabric tint for the others.
- Map 2 (optional, 512 or 1024): hair and hat, or leave out and use flat vertex colours for hair.
- Keep hair, skin and clothes in separate colour regions so the app can swap tones later without a new model.
- Skip normal, roughness and AO maps. Use plain matte colour with soft painted shading baked in.
- JPEG for colour maps. Keep the avatar GLB under 3 MB, hard limit 5 MB (budget skill).

### Hair and clothing
- Hair is solid sculpted shapes only. Never use hair cards or strands. Use a few fused rounded blobs.
- Clothes are modelled as simple shells over the body: no layers under layers. Cardigan on tee (concept 2) can be one shell with the tee painted on the torso.
- Cuffs, rolled collars and hems are simple rounded tubes. Pockets and knit patterns are texture, not geometry.
- Keep loops around elbows, knees, shoulders and neck tidy so the rig bends cleanly.

### Face
- Two simple dot eyes (small, dark, widely spaced), a very small soft nose bump, a tiny soft smile. No eyebrows needed, or two very small soft ones painted on.
- Eyes as simple separate round shapes or flat painted discs, so blink is easy (scale the eyelid, or a blendshape that squashes the eye).
- Blendshapes to keep: blink, soft smile, a gentle "listening" brow lift if brows are painted, and a few mouth shapes only if voice returns later. Keep to what the app uses.
- Soft neutral expression by default. Nothing uncanny: no pupils with shine, no realistic lips or teeth.

### Rig and pose
- Humanoid skeleton, gentle A-pose, clean T-to-A relationship for Mixamo or Rigify.
- No fingers needed beyond a mitten and a thumb. If the thumb causes trouble, skip it.

## 6. Limits and cautions
- These sheets were made with an image tool, not drawn on a grid. Front and side views are the same character at about the same size, but they do not line up exactly, so do not trace them. Treat them as a style and proportion guide. Check proportions in Blender with a blockout, then confirm with Dez.
- The side views are a close profile, not a perfect 90 degrees. The face in the side view is slightly turned. Back view is not included.
- Hair and cable-knit show some fine detail. This is a rendering look. The model should use big simple shapes plus texture.
- Colours are approximate (read from the pictures).
- Concept art only. Not checked for trademark or look-alike issues. Final choice is Bella's.

---

# Ready Player Me-style update (Dec 7, 2026)

Bella liked the first set but wants the look closer to the Ready Player Me style: adult, natural proportions, semi-realistic friendly faces, real eyes, modern casual clothes. These three are new original characters in that general style. They are not copies of any Ready Player Me character, and nothing carries its name or logo. Concept art only, nothing sent to anyone.

Files are in `rpm-style/`: concept-1-ember.png, concept-2-timber.png, concept-3-lilac.png (front left, side right, plain light background, no text) and overview.png (labelled).

## Style rules for this set
- Adults, about 6.5 to 7 heads tall, natural proportions, slightly stylized and friendly.
- Semi-realistic faces with real eyes (coloured irises, eyelids), natural brows, soft closed-mouth smile.
- Hair as sculpted solid shells, no strands or hair cards.
- Modern casual clothes, one simple layer each, matte fabric.
- Relaxed neutral stance, gentle A-pose (arm angle looks a bit different in each sheet; Cleo should rebuild it to one standard A-pose of about 35 degrees).
- Mix of looks: feminine, masculine, androgynous, with varied skin tones.

## Palette (HEX)
The cabin gives warm wood, cream and forest green. The app gives a touch of teal and lavender. Colours were read from the images, so they are approximate targets.

| Concept | Clothes | Hair | Skin | Eyes | Accent |
|---|---|---|---|---|---|
| 1 Ember (feminine) | Hoodie forest green #4F6B4A (renders darker, about #3F5238), tee cream #EEDDC8, jeans blue-grey #535A61 | Chestnut #4A2E1C (#2F2014 in the shadows) | Warm tan #C5835A | Brown #4A2F1E | Sneakers cream and tan #D3BDA5 |
| 2 Timber (masculine) | Chore jacket warm tan-brown #795737, sweater cream #E6D6C4, jeans dark indigo #1D232F | Near black #241E18 | Deep brown #6C452F | Hazel-green #6B6A3C | Boots leather brown #704E37 |
| 3 Lilac (androgynous) | Hoodie dusty lavender #B9ADCC (app lavender is #C588FF, kept softer on purpose), trousers khaki cream #D3BDA5 | Lilac-silver #9A92BE | Fair warm #DEA68B | Grey-blue #7D93AE | Teal cuff stripe and sneaker soles #2FA7B8 (app teal #26C7D9) |

Shared: soft lips #B9695B to #C98A78, brows a shade lighter than the hair, shoe laces and zips simplified to texture.

## Notes for each concept
1. **Ember (feminine).** Adult woman in her early 30s, about 7 heads tall. Shoulder-length wavy chestnut bob, forest-green zip hoodie worn open over a cream tee, blue-grey jeans, cream low sneakers. Most "cabin" feeling. Hair: build it as 5 or 6 big wave shells with the waves painted on the texture. Hood is a simple rolled ring behind the neck.
2. **Timber (masculine).** Adult man in his late 20s to 30s, about 6.5 to 7 heads tall, light stubble on the chin. Short rounded curly top with tapered sides, tan canvas chore jacket with buttons over a cream sweater, dark jeans, brown boots. Hair: one rounded cap shell with a bumpy edge, curls painted not modelled. Stubble is texture only. Buttons, pockets and seams are texture only.
3. **Lilac (androgynous).** Adult in their late 20s, slim neutral build, about 7 heads tall. Short swept lilac-silver pixie cut, oversized lavender hoodie with hood down and teal cuff stripes, khaki trousers, white sneakers with teal soles. Gender-neutral on purpose: loose hoodie hides body shape. Hair: a cap shell plus 3 or 4 swept chunks. The hoodie is the cheapest clothing of the three, and this concept is the closest match to the app's teal and lavender.

## Modeling notes for this style (target 16k to 20k triangles, hard limit 30k)

### Triangle split (example for 18k)
| Part | Triangles | Notes |
|---|---|---|
| Head and face | 4,500 to 5,500 | Skull, ears, nose, lips, eye sockets, inner mouth, eyelids. Most of the budget goes here because the face carries the personality. |
| Body (neck, torso, arms, hands, legs) | 4,000 to 5,000 | Hands about 600 to 800 each with simple fingers. Extra loops at shoulders, elbows, knees. |
| Hair | 1,500 to 2,500 | Solid shells (see below). |
| Clothes (top, bottoms) | 3,500 to 4,500 | One shell per piece. Can hide the body under the clothes: delete body polygons that are covered, saves 1,000 or more. |
| Shoes | 1,000 to 1,500 | Simple soles and uppers, laces are texture. |
| Spare | 500 to 1,000 | Hood, collar, cuffs, small fixes. |

Aim for 16k to 18k so there is room to add things. One body mesh, separate hair and clothes meshes that share the atlas. Under 40 bones for the body, more only if needed, never above 65.

### Eyes and blinking
- Build the eyes as separate eyeball meshes (a sphere with a flat iris disc or painted iris and a dark pupil) inside real eye sockets. Slightly recessed, with a clear cornea shell only if it does not cost much (skip it if it does).
- Eyelids are part of the face mesh, with upper and lower lids shaped around the eyeball.
- Blink with a blendshape (morph target) that closes the upper lid over the eyeball, and a second one for a half-closed sleepy look. Use one blendshape per eye (blink left and blink right) so winks and uneven blinks are possible, plus one that closes both.
- Look direction: rotate the eyeball bones (2 bones) or use a tiny eye-direction texture offset. Keep it small and slow, no darting.
- Keep irises matte and a little smaller than a toy eye so they look friendly, not wide or staring.

### Face blendshapes (keep to what the app uses)
Blink left, blink right, blink both (the blink pair is the must-have), half blink, soft smile, mouth open small (for voice later), brows up (listening), brows soft down (care). Maybe a "jaw open" for voice. Eight shapes is plenty. Keep a neutral resting face that already looks slightly smiling.

### Texture atlas plan (1 or 2 maps, 1024 px)
- Map 1, 1024 x 1024: body atlas. Face and head skin in the top half with the face as the biggest block, hands and arms next, then neck and legs. Eyes get a small tile (iris, sclera, pupil). Teeth and tongue are tiny tiles.
- Map 2, 1024 x 1024 (optional): clothes, shoes and hair. Clothes get flat fabric colour with a soft painted seam and fold shading. Hair gets a soft gradient and painted wave lines. Knit, denim and seams are painted, not modelled.
- If you only use one map, shrink each part to fit, with the head still at least 40 percent of the sheet.
- No normal, roughness or AO maps. Bake soft shading into the colour. Keep colour regions (skin, hair, clothes) separated so the app can swap skin, hair or hoodie colour later.
- JPEG for colour maps. Avatar file under 3 MB, hard limit 5 MB.

### Hair as solid shells
- Hair is a few closed mesh shells that sit on the head, with a smooth sculpted silhouette. No cards, no strands, no alpha cut-outs.
- Cap shell for the scalp, plus chunk shells for waves, curls or swept pieces (4 to 8 chunks). Overlap them for a layered look without extra polygons.
- Paint strand lines on the texture, not geometry.
- Keep the hair as a separate mesh (and separate material if needed) so colour can change and styles can be swapped later.
- Keep hair from poking through the hood or collar. Pose-check hoodies against hair in the A-pose and in walking poses.

### Clothes
- One layer each, matte, modest wrinkles painted only. A loose hoodie, jacket or sweater can be one shell over the torso. The tee under a jacket can be painted onto the torso shell to avoid a second layer.
- Delete the body triangles hidden under clothes, but keep the neck, hands and ankles.
- Test clothes with the idle, wave and sit animations to check for clipping, especially the oversized lilac hoodie and the long tan jacket.

## Limits and cautions for this set
- Made with an image tool, so the front and side views are close but not exact. Do not trace them. Use them for proportions and style, and confirm with a blockout in Blender.
- Side views are profile but not perfectly 90 degrees. There is no back view.
- Pose angle and arm spacing differ slightly between concepts, so rebuild all of them to one standard A-pose.
- The faces and hair look more detailed than the model can be. They are a target for the paint, not for the geometry.
- Colours are approximate. Concept 1 and 3 were each regenerated once because the first faces looked too young. The versions saved here read as adults.
- These are original designs in a general avatar style. Not checked for look-alike or trademark problems.

---

# Lilac v2 (Dec 7, 2026)

Bella picked Lilac and asked for it in the style of her reference picture (soft 3D animated-film look). This is an original young adult woman inspired by the reference, not a copy. Files: `rpm-style/lilac-v2/turnaround.png` (front, side, back), `face-closeup.png`, `overview.png`. Concept art only, nothing sent.

## The look
Young woman about 22. About 6 to 6.5 heads tall with slightly long limbs. Longer oval face, soft defined jaw and chin, big warm brown eyes (smaller than a child character), rosy cheeks, sweet soft smile. Brown hair in a messy high bun with a lilac hair tie and two short face-framing pieces. Lilac hoodie with drawstrings and a front pocket, hood down. White joggers with cuffed ankles. Lilac sneakers with white laces and soles. Relaxed A-pose, arms about 35 degrees from the body.

## HEX colours (read from the images, approximate)
| Part | HEX |
|---|---|
| Hoodie lilac | #BBA6DD (looks #B9ADCC in shade) |
| Sneakers lilac | #BBA6DD (read #CFB9D5 in light) |
| Joggers white | #F2EDE8 (shade #E5DDD6) |
| Laces and soles | #FFFFFF |
| Hair brown | #654531 (light parts #7A5239) |
| Eyes (iris) brown | #6B3F1F with a darker ring #422312 |
| Skin | #DB9471 (light parts #E8A98A) |
| Cheeks | #CB7F60 |
| Lips | #C46953 |
| Brows | #4A3022 |
| Optional touch of app teal | #2FA7B8 on the hair tie or sneaker heel tab, only if it looks natural. Not in the pictures. |

## Eyes and eyelids (for blinking)
- Two separate eyeball meshes (sphere with a painted brown iris, dark pupil and a small soft highlight), sitting slightly in the eye sockets.
- Upper and lower eyelids are part of the face mesh, shaped around the eyeball with a soft lid crease.
- Blendshapes: blink left, blink right, blink both (upper lid closes over the eyeball), half blink, soft smile. Optional: brows up, brows soft down, mouth open small.
- Look direction by rotating the two eyeball bones, small and slow. Keep lashes painted on the texture, not as geometry.

## Hair as solid shells
- Bun: one rounded shell, plus a small ring shell for the hair tie. Top knot made of 2 or 3 big overlapping lumps.
- Scalp: one smooth cap shell with a centre-part line painted on.
- Face-framing: 2 short chunky pieces beside the cheeks, thick and rounded at the ends (not thin wisps).
- No strands, no hair cards, no see-through cut-outs. Paint the strand lines and highlights on the texture. Keep hair as its own mesh so colour can change later.
- The few loose wisps seen in the pictures are for style only. Do not model them.

## Suggested triangle split (about 18k)
| Part | Triangles |
|---|---|
| Head and face (with eyelids, mouth, ears) | 4,800 |
| Eyeballs (2) | 400 |
| Body (neck, torso, arms, hands, legs) | 4,200 |
| Hair (bun, cap, face pieces) | 1,800 |
| Hoodie, drawstrings and pocket | 2,800 |
| Joggers | 2,000 |
| Sneakers (pair) | 1,200 |
| Spare | 800 |

Total about 18,000. Delete body triangles hidden under the hoodie and joggers to save more. Drawstrings are two thin rounded tubes (about 100 each) or just painted. Bones: about 40, never above 65.

## Texture plan (1 or 2 maps at 1024 px)
- Map 1, 1024 x 1024: skin atlas. Face about 45 percent of the sheet, with the eyeball tile, eyelid area, lips and a tiny teeth and tongue tile. Then hands, arms, neck and legs. Paint cheeks, lashes, brows and freckles here.
- Map 2, 1024 x 1024: hair, hoodie, joggers and sneakers. Hair gradient with painted strand lines, hoodie and joggers as soft fabric colour with painted folds and seams, sneaker soles and laces painted.
- No normal, roughness or AO maps. Bake the soft shading into the colour. JPEG for colour maps, avatar file under 3 MB (hard limit 5 MB).
- Keep skin, hair and clothes in separate colour regions so the app can recolour them later.

## Limits
- Made by an image tool. The three views were made in one picture and their heights match within about 2 percent, but they are not a true engineering turnaround. Do not trace. Use it for proportions and style, then confirm in a Blender blockout.
- The face close-up is a separate picture made from a crop of the turnaround as a reference. It matches the character closely, but small details (hair-tie shape, the bun's twist) are slightly different. Treat the turnaround as the master for the body and hair, and the close-up as the master for the eyes and eyelids.
- Faces and hair show more detail than the model can hold. Paint it on, don't model it.
- Colours are approximate. Not checked for look-alike or trademark problems.

---

# Lilac v3: hoodie in app brand colours (Dec 7, 2026)

Bella liked Lilac v2 and asked for the hoodie in Soul Kindred's own brand green and brand blue. Files: `rpm-style/lilac-v3/turnaround-green.png`, `turnaround-blue.png`, `overview.png` (and `recolor.py`, the script that made them). Concept art only, nothing sent.

## Where the colours came from
Checked the repo copy at /workspace/soulkindred-work (branch signup-wording) and this project's GitHub repo on main. The shared values are identical. The GitHub main version of `src/theme/colors.ts` has a few extra tokens (panel, glow and so on) but no new green or blue. Theme files looked at: `src/theme/colors.ts`, `src/styles/colors.js`, `src/context/AppTheme.tsx` (Brand Colors block), `src/constants/theme.ts`, app.json.

- **Blue = `primary` #38BDF8** in `src/context/AppTheme.tsx` (the "Brand Colors" block, same in light and dark themes). This is a true sky blue. Its text-safe version on light backgrounds is `primaryText` #0369A1 (not used).
- **Green = `colors.success` #4BE3B5** in `src/theme/colors.ts` (also `success` in `src/styles/colors.js`). The app has NO true brand green. This is the only named green token, a mint green used for success states, so it is the closest brand token and not a main brand colour. Other greens in the code (#22C55E, #10B981) are typed straight into screens, not tokens, so I did not use them.
- The earlier "aurora teal #26C7D9 and aurora cyan #73F4FF" are teal and cyan, not green or blue. They were not used as the hoodie colour.
- Please ask Bella to confirm that mint (#4BE3B5) is what she means by brand green. If she wants a deeper or truer green, it should become a new brand token first.

## What changed
Only the hoodie was recoloured, with a masked colour shift of lilac v2 (same character, pose, views and shading). The middle tone of the hoodie lands on the target within 1 to 2 steps per channel: green median #4AE2B5 vs target #4BE3B5, blue median #36BDF8 vs target #38BDF8. Light and shadow areas are slightly lighter and darker, as expected. Changes were checked to stay inside the hoodie (nothing below the hoodie hem changed).

## Sneakers and hair tie: kept lilac
Both stay lilac (sneakers about #BBA6DD, same as v2). Reasons: the brand has its own lavender, `auroraLavender` #C588FF, so lilac accents still read as part of the brand. On the blue hoodie, lilac sits next to blue, which is a calm neighbour pairing. On the mint hoodie, lilac is a soft contrast that looks fresh, not clashing. The white joggers and white soles keep it clean. Optional later: nudge the lilac to #C588FF in the texture so the accent is an exact brand colour. That is stronger and more saturated than the current pastel, so it should be shown to Bella first.

## Modeling note
No change to triangles or textures from Lilac v2. For the app, keep the hoodie in its own colour region on texture map 2 so Cleo can tint the hoodie to #4BE3B5 or #38BDF8 (or a third colour) without repainting the shading.

**Lilac v3 teal options (Dec 7, 2026):** Bella asked to try a more teal hoodie (she had picked blue #38BDF8). Made with the same masked recolour of lilac v2 (`recolor.py`): `rpm-style/lilac-v3/turnaround-teal.png` uses the brand token `auroraTeal` #26C7D9 (`src/theme/colors.ts`, also on GitHub main), and `turnaround-teal-deep.png` uses #1B98A6, a SUGGESTION and not an app token (same hue as auroraTeal, darker and calmer). The closest existing deeper token is `secondaryText` #0E7490 in AppTheme.tsx, but it is a text colour on light screens and leans blue, so it was not used. Hoodie middle tones measured #25C7D9 and #1A98A6. Lilac sneakers and hair tie kept, no clash. Compare all three in `overview-teal.png`.

---

# Lilac v4: blonde hair, blue eyes, blue jeans (Dec 7, 2026)

Bella picked the deeper teal hoodie #1B98A6 (lilac-v3/turnaround-teal-deep.png). Cleo passed on Bella's request for blonde hair and blue eyes, and Bella asked for blue jeans instead of the white joggers. Files in `rpm-style/lilac-v4/`: turnaround.png, face-closeup.png, overview.png. Working files kept: edit-turn.jpg and edit-face.jpg (the raw image-tool edits before hoodie correction), front-head.png (reference crop) and correct_hoodie.py. Concept art only, nothing sent.

## What changed
Made by editing lilac-v3/turnaround-teal-deep.png with the image tool, then correcting the hoodie colour:
- Jeans: classic mid-blue denim, relaxed straight fit, hems sit cleanly on the lilac sneakers. Seams and back pockets are painted, not modelled.
- Hair: warm honey-blonde, same messy high bun, same lilac hair tie, same short face-framing pieces. Solid shapes, no strands in the model (a few fine wisps in the pictures are for style only).
- Eyes: clear blue.
Unchanged: character, pose, three views, scale, hoodie #1B98A6, lilac sneakers and hair tie.

## HEX values
| Part | HEX | Note |
|---|---|---|
| Hoodie | #1B98A6 | Bella's pick, a suggested deeper teal, not an app token. Measured median of the corrected turnaround #1798A6 (v3 deep was #1A98A6). |
| Jeans | #435F82 | Read from the picture, mid-tone. Lighter wash about #4F6C8F, shadow about #344D6C. |
| Hair | #B98A64 | Read from the picture, honey-blonde, approximate. Shadows about #9B6C47. |
| Eyes | #5A8DA3 | Bright part of the blue iris in the close-up, approximate. |
| Sneakers and tie | #BBA6DD target | Rendered lilac reads about #C7B0CC. Unchanged from v2 and v3. |

## Hoodie colour check
The image tool's edit drifted the hoodie to about #2D8EA5. I re-ran the masked recolour (correct_hoodie.py, same method as recolor.py) on the hoodie only and it now measures #1798A6, within 1 to 4 steps per channel of #1B98A6. The close-up was corrected the same way (measured #1B97A6). Only the hoodie changed in that step.

## Sneakers and hair tie
Kept lilac. They still work: lilac is a soft cool accent next to teal, blue denim and honey-blonde hair, and the white soles and laces keep it clean. No clash, no change suggested.

## Age check
She still reads as a young adult woman of about 22: longer oval face, soft defined jaw and chin, adult proportions. The blonde hair does not make her look younger.

## Modeling note
No change to triangles or textures from Lilac v2. Jeans are one simple shell, seams and wash painted on texture map 2. Put the jeans, hair and eye colours in separate colour regions so they can be recoloured later.
