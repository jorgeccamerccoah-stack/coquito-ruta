from PIL import Image, ImageFilter
import numpy as np,sys
def pix(src,cl,out,W=1260,H=743,n=110,forma=None):
    im=Image.open(src).convert('RGBA')
    if forma:im.putalpha(Image.open(forma).convert('RGBA').getchannel('A'));a=np.asarray(im).astype(float)
    al=a[...,3:]/255;pm=np.dstack([a[...,:3]*al,a[...,3:]]).astype('uint8');s=np.asarray(Image.fromarray(pm,'RGBA').resize((W,H),Image.BOX)).astype(float)
    A=s[...,3:]/255;rgb=np.where(A>0,s[...,:3]/np.maximum(A,1e-3),0).clip(0,255)
    k=np.asarray(Image.open(cl).convert('L').resize((W,H),Image.NEAREST)).astype(float)
    # borde: donde el objeto de adelante tapa algo de más atrás
    e=np.zeros((H,W),bool)
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        q=np.roll(k,(dy,dx),(0,1));e|=(k-q>5)&(k>8)
    rgb[e]*=.62
    q=Image.fromarray(rgb.astype('uint8')).filter(ImageFilter.UnsharpMask(.8,70,2)).quantize(n,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB')
    o=np.dstack([np.asarray(q),np.where(A[...,0]>.5,255,(A[...,0]*255)).astype('uint8')]);Image.fromarray(o,'RGBA').save(out)
if __name__=='__main__':
    for m in('dia','noche'):
        pix(m+'.png','clave.png',m+'_p.png')
    a=Image.open('noche_p.png');bg=Image.new('RGBA',a.size,'#141a2e');bg.alpha_composite(a);bg.crop((60,150,440,420)).resize((1140,810),Image.NEAREST).save('pz.png')
