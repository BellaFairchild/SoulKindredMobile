from PIL import Image
import numpy as np, cv2, sys
from scipy import ndimage as ndi
src=np.array(Image.open("edit-turn.jpg").convert("RGB")).astype(np.float32)/255.
hsv=cv2.cvtColor(src,cv2.COLOR_RGB2HSV);H,S=hsv[...,0],hsv[...,1]
core=(S>0.15)&(H>170)&(H<205)&(np.arange(src.shape[0])[:,None]<345)
lbl,n=ndi.label(core);sz=ndi.sum(core,lbl,range(1,n+1))
big=[i+1 for i in np.argsort(-sz)[:3]]
comp=np.isin(lbl,big)
reg=ndi.binary_dilation(comp,iterations=4)
reg[345:]=False
loose=(S>0.06)&(H>165)&(H<210)
mask=(reg&loose)
mask=ndi.binary_closing(mask,iterations=2)&reg
w=cv2.GaussianBlur(mask.astype(np.float32),(0,0),0.8)
lab=cv2.cvtColor(src,cv2.COLOR_RGB2Lab)
def tolab(hexs):
    rgb=np.array([[[int(hexs[i:i+2],16)/255 for i in (1,3,5)]]],np.float32);return cv2.cvtColor(rgb,cv2.COLOR_RGB2Lab)[0,0]
t=tolab("#1B98A6");L,a,b=lab[...,0],lab[...,1],lab[...,2]
mm=mask
L0=np.median(L[mm]);C=np.hypot(a,b);C0=np.median(C[mm])
nL=t[0]+(L-L0)*0.95
ratio=np.clip(C/C0,0.4,1.6)
ta=np.hypot(t[1],t[2]);nC=ta*ratio
hh=np.arctan2(t[2],t[1])
new=np.stack([nL,nC*np.cos(hh),nC*np.sin(hh)],-1).astype(np.float32)
rgb=np.clip(cv2.cvtColor(new,cv2.COLOR_Lab2RGB),0,1)
out=src*(1-w[...,None])+rgb*w[...,None]
o=(out*255+.5).astype(np.uint8);Image.fromarray(o).save("turnaround.png")
core2=core
print("mask px",int(mask.sum()),"median","#%02X%02X%02X"%tuple(np.median(o[mask],axis=0).astype(int)))
Image.fromarray((mask*255).astype(np.uint8)).save("/tmp/mask.png")
