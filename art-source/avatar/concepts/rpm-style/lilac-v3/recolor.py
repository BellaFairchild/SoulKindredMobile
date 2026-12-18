from PIL import Image
import numpy as np, cv2, sys
from scipy import ndimage as ndi
src=np.array(Image.open("../lilac-v2/turnaround.png").convert("RGB")).astype(np.float32)/255.
hsv=cv2.cvtColor(src,cv2.COLOR_RGB2HSV);H,S=hsv[...,0],hsv[...,1]
core=(S>0.10)&(H>230)&(H<310);lbl,n=ndi.label(core);sz=ndi.sum(core,lbl,range(1,n+1))
big=[i+1 for i in np.argsort(-sz)[:3]]
comp=np.isin(lbl,big)
reg=ndi.binary_dilation(comp,iterations=4)
reg[:100]=False;reg[350:]=False
loose=(S>0.035)&(H>225)&(H<320)
mask=(reg&loose)
mask=ndi.binary_closing(mask,iterations=2)&reg
w=cv2.GaussianBlur(mask.astype(np.float32),(0,0),0.8)
lab=cv2.cvtColor(src,cv2.COLOR_RGB2Lab)
def tolab(hexs):
    rgb=np.array([[[int(hexs[i:i+2],16)/255. for i in (1,3,5)]]],np.float32);return cv2.cvtColor(rgb,cv2.COLOR_RGB2Lab)[0,0]
def recolor(hexs,out,k=0.95):
    t=tolab(hexs);L,a,b=lab[...,0],lab[...,1],lab[...,2]
    mm=mask
    L0=np.median(L[mm]);C=np.hypot(a,b);C0=np.median(C[mm]);
    # shift so median lands on target; keep shading
    nL=t[0]+(L-L0)*k
    ratio=np.clip(C/C0,0.4,1.6)
    ta=np.hypot(t[1],t[2]);nC=ta*ratio
    # reduce chroma in highlights to avoid clipping
    hh=np.arctan2(t[2],t[1])
    na=nC*np.cos(hh);nb=nC*np.sin(hh)
    new=np.stack([nL,na,nb],-1).astype(np.float32)
    rgb=np.clip(cv2.cvtColor(new,cv2.COLOR_Lab2RGB),0,1)
    outim=src*(1-w[...,None])+rgb*w[...,None]
    o=(outim*255+.5).astype(np.uint8);Image.fromarray(o).save(out)
    vals=np.array(Image.open(out))[mask]
    med=np.median(vals,axis=0).astype(int);print(out,hexs,"mask median","#%02X%02X%02X"%tuple(med),"mask px",int(mask.sum()))
    return o
if __name__=="__main__":
    recolor(sys.argv[1],sys.argv[2])
