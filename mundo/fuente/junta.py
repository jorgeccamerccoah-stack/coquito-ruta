from pix import pix
from PIL import Image
import os
O='/home/claude/coquito-ruta/mundo/';os.makedirs(O,exist_ok=True)
Image.open('clave.png').convert('L').resize((1260,743),Image.NEAREST).save(O+'clave.png',optimize=True)
for m in('dia','noche'):
    pix(m+'.png','clave.png',m+'_p.png',n=240,forma='noche.png');Image.open(m+'_p.png').save(O+m+'.webp',lossless=True,quality=100,method=6)
for a,b in(('camion','camion'),('b10','balon'),('moto','moto'),('gente','gente')):Image.open(a+'.png').save(O+b+'.webp',lossless=True,quality=100,method=6)
