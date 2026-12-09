from PIL import Image, ImageDraw, ImageFont
P = '/workspace/soulkindred/avatar-build/previews'; REF = '/workspace/soulkindred/avatar-concepts/rpm-style'
BG = (242, 240, 238)
def font(sz):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', sz)
    except Exception: return ImageFont.load_default()
ref = Image.open(f'{REF}/lilac-v3/turnaround-teal-deep.png').convert('RGB')
W, H = ref.size; out = Image.new('RGB', (W, H*2 + 80), BG); out.paste(ref, (0, 40))
d = ImageDraw.Draw(out)
d.text((12, 8), 'Concept (turnaround, deep teal hoodie)', fill=(60, 60, 60), font=font(22))
d.text((12, H + 48), 'Blender draft v0 (blonde hair, blue eyes)', fill=(60, 60, 60), font=font(22))
# reference: ground at y=543, ~329 px per metre. Render: 1000 px = 1.8 m, centre z = 0.84
f = W/1024.0; ppm_ref = 329.0*f; ppm_r = 1000/1.8; k = ppm_ref/ppm_r
for name, cx in (('front', 205*f), ('side', 500*f), ('back', 810*f)):
    im = Image.open(f'{P}/{name}.png').convert('RGBA'); im = im.resize((int(im.width*k), int(im.height*k)), Image.LANCZOS)
    ground_y = (500 + 0.84*ppm_r)*k  # z=0 row after scaling
    out.paste(im, (int(cx - im.width/2), int(H + 80 + 543*f - ground_y)), im)
out.save(f'{P}/comparison_turnaround.png')
fr = Image.open(f'{REF}/lilac-v2/face-closeup.png').convert('RGB').resize((600, 600))
fm = Image.open(f'{P}/face_closeup.png').convert('RGBA').resize((600, 600))
o2 = Image.new('RGB', (1220, 650), BG); o2.paste(fr, (0, 50)); o2.paste(fm, (620, 50), fm)
d = ImageDraw.Draw(o2); d.text((10, 10), 'Concept face (v2 colours)', fill=(60, 60, 60), font=font(22)); d.text((630, 10), 'Blender draft v0', fill=(60, 60, 60), font=font(22))
o2.save(f'{P}/comparison_face.png'); print('ok')
