import numpy as np, cv2, os
from PIL import Image
def load(i):
    A=np.asarray(Image.open(f'expr/{i:02d}.png').crop((242,56,782,746)).resize((470,600),Image.LANCZOS)).astype(np.float32)
    a=A[...,3]/255
    # pull edge colour from solid pixels inside (removes the light background fringe)
    solid=(a>.97).astype(np.float32)
    k=(25,25)
    num=cv2.blur(A[...,:3]*solid[...,None],k); den=cv2.blur(solid,k)[...,None]
    inner=num/np.maximum(den,1e-3)
    w=np.clip((a-.6)/.37,0,1)[...,None]  # keep the real colour where nearly opaque
    edge=(a<.97)[...,None]
    rgb=np.where(edge, inner*(1-w)+A[...,:3]*w, A[...,:3])
    # darken toward inner beard tone; tighten alpha slightly
    a2=np.clip((a-.12)/.88,0,1)
    return np.dstack([rgb, a2*255])
X0,Y0,W,H=100,196,272,404
m=np.ones((H,W),np.float32); f=22
for i in range(f):
    v=(i+.5)/f; v=v*v*(3-2*v)
    m[i,:]=np.minimum(m[i,:],v); m[:,i]=np.minimum(m[:,i],v); m[:,W-1-i]=np.minimum(m[:,W-1-i],v)
rest=load(0).round().clip(0,255).astype(np.uint8)
Image.fromarray(rest).save('out2_rest.webp',quality=86,method=6); Image.fromarray(rest).save('out2_rest.png',optimize=True)
sheet=np.zeros((H*3,W*5,4),np.float32)
for j,k in enumerate([2,1,3,28,29,24,25,8,9,10,11,12,13,14,15]):
    A=load(k)[Y0:Y0+H,X0:X0+W].copy(); A[...,3]*=m
    r,c=divmod(j,5); sheet[r*H:(r+1)*H,c*W:(c+1)*W]=A
Image.fromarray(sheet.round().clip(0,255).astype(np.uint8)).save('out2_sheet.webp',quality=82,method=6)
sheet=np.zeros((H*4,W*5,4),np.float32)
for j,k in enumerate([16,17,18,19,20,21,22,23,26,27,30,31,32,33,34,35]):
    A=load(k)[Y0:Y0+H,X0:X0+W].copy(); A[...,3]*=m
    r,c=divmod(j,5); sheet[r*H:(r+1)*H,c*W:(c+1)*W]=A
Image.fromarray(sheet.round().clip(0,255).astype(np.uint8)).save('out2_sheet2.webp',quality=82,method=6)
sheet=np.zeros((H*5,W*5,4),np.float32)
for j,k in enumerate(list(range(36,53))+[53,54,55,56]):
    A=load(k)[Y0:Y0+H,X0:X0+W].copy(); A[...,3]*=m
    r,c=divmod(j,5); sheet[r*H:(r+1)*H,c*W:(c+1)*W]=A
Image.fromarray(sheet.round().clip(0,255).astype(np.uint8)).save('out2_sheet3.webp',quality=82,method=6)
for f_ in ['out2_rest.webp','out2_sheet.webp','out2_sheet2.webp','out2_sheet3.webp','out2_rest.png']: print(f_,os.path.getsize(f_)//1024)
