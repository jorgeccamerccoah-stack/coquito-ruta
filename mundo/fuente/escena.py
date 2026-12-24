from base import *
F='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
def fon(n):return ImageFont.truetype(F,n)
# ---- pantallas
def llamaD(d,cx,cy,s,c,c2):
    P=[(0,.5),(.24,.42),(.36,.18),(.33,-.06),(.17,-.3),(.02,-.56),(-.03,-.36),(-.2,-.17),(-.35,.06),(-.34,.28),(-.2,.45)];Q=[(.02,.4),(.13,.32),(.16,.17),(.08,.02),(0,-.12),(-.08,0),(-.15,.17),(-.1,.33)]
    d.polygon([(cx+x*s,cy+y*s) for x,y in P],fill=c);d.polygon([(cx+x*s,cy+y*s) for x,y in Q],fill=c2)
def fondo(w,h):
    im=Image.new('RGB',(w,h));p=im.load()
    for y in range(h):
        for x in range(w):
            k=x/w*.5+(1-y/h)*.5;p[x,y]=(int(8+12*k),int(46+60*k),int(62+66*k))
    d=ImageDraw.Draw(im)
    for x in range(0,w,24):d.line([(x,0),(x,h)],fill=(14,78,92))
    for y in range(0,h,24):d.line([(0,y),(w,y)],fill=(14,78,92))
    return im,d
T='#5FF2E4'
im,d=fondo(1800,216);d.text((300,108),'COQUITO',font=fon(170),fill='#F2FFFD',anchor='lm');llamaD(d,180,108,170,T,(12,70,84))
for i,v in enumerate([40,66,52,88,74,108,96,130]):d.rounded_rectangle([1190+i*32,176-v,1212+i*32,176],6,fill=T if i>4 else '#2BB5B0')
for i in range(3):d.rounded_rectangle([1500,46+i*48,1500+[230,170,200][i],64+i*48],9,fill=['#BFFFF7','#3CCFC6','#3CCFC6'][i])
im.save('p_a.png')
im,d=fondo(2000,216)
for i in range(40):
    a=i*2.4;r=18+i*1.5;d.rectangle([110+r*math.cos(a)-6,108+r*math.sin(a)-6,110+r*math.cos(a)+6,108+r*math.sin(a)+6],fill=[T,'#2BB5B0','#BFFFF7'][i%3])
im.save('p_b.png')
im,d=fondo(520,360)
pts=[(60,280),(130,190),(210,240),(300,120),(380,170),(460,70)];d.line(pts,fill=T,width=8)
for i,q in enumerate(pts):d.ellipse([q[0]-15,q[1]-15,q[0]+15,q[1]+15],fill=['#FFD84A','#B678FF','#5FF2E4'][i%3])
d.line([(210,240),(260,320),(420,300)],fill='#B678FF',width=7);d.ellipse([405,285,435,315],fill='#FFD84A');im.save('p_map.png')
im,d=fondo(300,200)
for i in range(4):d.rounded_rectangle([30,34+i*38,30+[220,150,190,110][i],52+i*38],8,fill=[T,'#BFFFF7','#2BB5B0','#B678FF'][i])
im.save('p_pc.png')
im=Image.new('RGB',(420,560),'#101630');d=ImageDraw.Draw(im)
for i in range(4):
    for j in range(4):d.rounded_rectangle([34+j*92,40+i*122,104+j*92,132+i*122],14,fill=['#FFD84A','#B678FF','#5FF2E4','#FF7AA8','#7FE08A'][(i*3+j)%5])
im.save('p_maq.png')
for kg in(5,10,45):
    im=Image.new('RGB',(360,130),'#F4F1FA');d=ImageDraw.Draw(im);d.rounded_rectangle([24,14,336,116],51,fill='#FFD33D');d.text((180,64),f'{kg} kg',font=fon(74),fill='#4A1580',anchor='mm');im.save(f'p_{kg}.png')

BL=M('#EEF1F6',.38);BL2=M('#D5DBE6',.45);GR=M('#8B94A8',.5);OS=M('#232840',.4);TEAL=M('#37E0D2',.4,e=(1.2,7));CAL=M('#FFC98A',.5,e=(1.0,9));MAD=M('#C98F5C',.55);MAD2=M('#8A5A3A',.55);MORC=M('#8E3FD0',.4);VID=M('#BFEDF2',.08,alfa=.22)
SINCLAVE=[]
# ---- base
prisma(redondo([(-.35,-.35),(GX+.3,-.35),(GX+.3,GY+.3),(-.35,GY+.3)],[.3,1.1,1.1,1.1]),-.75,-.03,BL,.09,4)
prisma(redondo([(-.36,GY-6),(GX+.31,GY-6),(GX+.31,GY+.31),(-.36,GY+.31)],[0,0,1.1,1.1]),-.5,-.44,TEAL,0)
# ---- pisos
def losas(f,cs,sep=.03,alt=.02,b=.02):
    G={}
    for x in range(GX):
        for y in range(GY):
            if f(x,y):G.setdefault(random.choice(cs),[]).append((x,y))
    for c,L in G.items():
        bm=bmesh.new()
        for x,y in L:
            h=random.uniform(0,alt); bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation((x+.5,-y-.5,-.05+h/2))@Matrix.Diagonal((1-sep,1-sep,.1+h,1)))
        me=bpy.data.meshes.new('s');bm.to_mesh(me);bm.free();bisel(obj(me,M(c,.6)),b,2)
caj=lambda x,y:x<6 and y<6
rut=lambda x,y:6<=x<12 and y<6
dep=lambda x,y:x<6 and 6<=y<13
pat=lambda x,y:x>=12 and y<8
losas(rut,['#DDE6EA','#D3DEE3','#E4ECEF']);losas(dep,['#C9CEDA','#C2C8D5','#D0D5DF'])
for i in range(24):caja(random.choice([0]),i*.25,-.05,6,.235,.06,M(['#D9A06A','#CF945C','#E0AC78','#C88B54'][i%4],.5),.008,1)
prisma(redondo([(12,0),(17.2,0),(17.2,8),(12,8)],[0,1.05,0,0]),-.05,.005,M('#4A5068',.7),.02)
for y in(1.0,3.98,7.0):
    for x in range(12,17):caja(x+.2,y-.04,0,.6,.08,.02,TEAL,0)
jard=lambda x,y:(x>=12 and y>=8 and not(12<=x<=16 and 8<=y<=8)) or (x<6 and y>=13)
losas(lambda x,y:(x,y)!=(0,0) and not(caj(x,y)or rut(x,y)or dep(x,y)or pat(x,y)or jard(x,y)),['#D8C6A6','#CDB994','#E0D0B2','#C4B08C','#D3C2A4'],.07,.05,.03)
prisma(redondo([(0,0),(GX,0),(GX,GY),(0,GY)],[0,.9,.9,.9]),-.12,-.04,M('#7E9A55',.9),0)
bm=0
for (x0,y0,x1,y1) in[(12,9,17,15),(0,13,6,15)]:
    prisma(redondo([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],[.2,.2,.9 if x1==17 else .2,.9 if x0==0 else .2]),-.06,.02,M('#86AE58',.9),.03)
for i in range(120):
    x,y=random.choice([(random.uniform(12.1,16.8),random.uniform(9.1,14.8)),(random.uniform(.1,5.8),random.uniform(13.1,14.8))]);mata(x,y,.03,.12,.12,.06,4,t=.05)
for i in range(34):  # musgo entre losas
    x,y=random.uniform(6,12),random.randint(9,14);mata(x,y,.01,.16,.05,.03,4,t=.045)
# caminito al jardín
for x,y in[(12.4,9.4),(13.1,9.7),(12.4,10.6),(12.5,11.6),(12.6,12.5),(13.4,12.4)]:cil(x,y,-.02,.3,.07,M('#D9CDB8',.6),.03,9)
# ---- paredes de abajo
H=2.4
caja(-.3,-.3,-.03,.3,13.3,H,BL,.03);caja(-.3,-.3,-.03,12.3,.3,H,BL,.03)
caja(0,0,0,.05,13,.14,M('#2A5FC4',.4),.01);caja(0,0,0,12,.05,.14,M('#2A5FC4',.4),.01)
def tab(x,y,w,d):caja(x,y,0,w,d,.85,BL,.05);caja(x+.04,y+.04,.85,w-.08,d-.08,.02,TEAL,0)
tab(5.92,0,.16,3.95);tab(0,5.92,3.95,.16);tab(11.92,0,.16,2.95)
# franja de luz cálida bajo el alero
caja(.1,.12,H-.12,11.6,.1,.05,CAL,0);caja(.12,.1,H-.12,.1,12.6,.05,CAL,0)
# puertas-ventana y nichos
for x in(1.05,):caja(x,-.02,.95,1.6,.06,.95,OS,.03);caja(x+.07,.03,1.02,1.46,.02,.81,M('#9FE4F2',.15,e=(.5,1.6)),.02)
for y in(3.1,):caja(-.02,y,.95,.06,1.6,.95,OS,.03);caja(.03,y+.07,1.02,.02,1.46,.81,M('#9FE4F2',.15,e=(.5,1.6)),.02)
caja(6.8,-.02,.7,3.1,.08,1.35,OS,.06);cuadro(6.88,.075,.77,2.94,1.21,tex('p_map.png',(.9,2.2)))
caja(10.5,-.02,.55,1.0,.06,1.35,OS,.03);caja(10.57,.03,.62,.86,.02,1.21,M('#9FE4F2',.15,e=(.5,1.6)),.02)
# ---- segundo piso en L, con pantallas grandes
L=redondo([(-1.9,-1.9),(12.6,-1.9),(12.6,.5),(.5,.5),(.5,13.4),(-1.9,13.4)],[.6,.75,.75,.35,.75,.75],12)
Zc,Zt=H,H+1.62
prisma(L,Zc,Zc+.14,BL,.05,4);prisma(L,Zt-.14,Zt,BL,.05,4)
Li=redondo([(-1.8,-1.8),(12.5,-1.8),(12.5,.4),(.4,.4),(.4,13.3),(-1.8,13.3)],[.5,.65,.65,.35,.65,.65],12);prisma(Li,Zc+.1,Zt-.1,M('#E3E8F0',.4),.0)
def pant(x,y,w,img,eje,e):
    if eje=='y':rcaja(x-.08,y-.05,Zc+.2,w+.16,.1,1.2,.04,OS,.05);cuadro(x,y+.056,Zc+.27,w,1.06,tex(img,e),'y')
    else:rcaja(x-.05,y-.08,Zc+.2,.1,w+.16,1.2,.04,OS,.05);cuadro(x+.056,y,Zc+.27,w,1.06,tex(img,e),'x')
pant(1.2,.43,8.8,'p_a.png','y',(.85,2.0));pant(.43,1.6,9.8,'p_b.png','x',(.85,2.0))
caja(10.5,.36,Zc+.3,1.2,.06,1.0,M('#FFD9A0',.3,e=(.7,3.2)),.03);caja(.36,11.9,Zc+.3,.06,1.0,1.0,M('#FFD9A0',.3,e=(.7,3.2)),.03)
# terraza
prisma(redondo([(-1.65,-1.65),(12.35,-1.65),(12.35,.25),(.25,.25),(.25,13.15),(-1.65,13.15)],[.4,.55,.55,.3,.55,.55],10),Zt,Zt+.012,M('#C99A6E',.6),0)
def baranda(P):
    for a,b in zip(P,P[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1]);n=max(1,round(l/1.1))
        for i in range(n+1):t=i/n;cil(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Zt,.025,.42,OS,0,8)
        w,dd=abs(b[0]-a[0]),abs(b[1]-a[1]);SINCLAVE.append(caja(min(a[0],b[0])-.02,min(a[1],b[1])-.02,Zt+.4,w+.04,dd+.04,.045,OS,.01))
baranda([(12.3,.2),(.2,.2),(.2,13.1)])
cil(-.75,-.75,Zt,.62,.34,M('#B98363',.5),.06,40);cil(-.75,-.75,Zt+.3,.52,.06,M('#5A4032',.9),0,40);cil(-.75,-.75,Zt+.3,.08,.9,MAD2,.01,10,.05);mata(-.75,-.75,Zt+1.5,.85,.85,.6,210,t=.13)
for x,w in((2,1.7),(7.3,1.9)):rcaja(x,-1.35,Zt,w,1.0,.24,.2,BL,.06);rcaja(x+.15,-1.22,Zt+.24,w-.3,.74,.02,.12,M('#1E6E7C',.2,e=(.5,1.2)),0)
rcaja(-1.35,3.2,Zt,1.0,1.9,.24,.2,BL,.06);rcaja(-1.22,3.35,Zt+.24,.74,1.6,.02,.12,M('#1E6E7C',.2,e=(.5,1.2)),0)
def jardinera(x,y,z,w,d,n=50,fl=True):
    rcaja(x,y,z,w,d,.26,.1,BL2,.04);mata(x+w/2,y+d/2,z+.33,w*.48,d*.5,.2,n,t=.1)
    if fl:mata(x+w/2,y+d/2,z+.45,w*.4,d*.4,.1,7,('#D77BE8','#FFC94D'),.06)
jardinera(4.6,-1.4,Zt,1.6,.5);jardinera(10.0,-1.2,Zt,1.7,.6);jardinera(-1.4,6.2,Zt,.5,2.2,60);jardinera(-1.3,11.2,Zt,.7,1.4)
for x,y,t in((11.7,-.6,1.0),(-.7,9.9,1.1)):cil(x,y,Zt,.2,.25,M('#8E5AA8',.5),.03);cil(x,y,Zt+.2,.04,t*.6,MAD2,0,8);mata(x,y,Zt+.35+t*.6,.38,.38,.36,70,('#6FA544','#8CC157','#4F8237'),.1)
# enredaderas que cuelgan
for x in(12.25,):mata(x,.5,Zt-.45,.14,.1,.6,34,t=.09)
mata(.5,13.0,Zt-.5,.1,.14,.65,36,t=.09)
# ---- CAJA
def mesa(x,y,mat,w=2):rcaja(x,y+.03,.56,w,.94,.1,.14,mat,.03);[caja(x+a,y+.42,0,.12,.16,.56,OS,.02) for a in(.2,w-.32)];caja(x+.2,y+.46,.1,w-.4,.08,.36,BL2,.02)
def pc(x,y,z=.66):rcaja(x+.12,y+.12,z,.3,.24,.03,.05,OS,.01);caja(x+.24,y+.2,z,.07,.07,.16,OS,.01);rcaja(x-.05,y+.18,z+.12,.66,.07,.46,.02,OS,.03);cuadro(x-.0,y+.255,z+.17,.56,.36,tex('p_pc.png',(1,2.4)))
rcaja(.08,.75,0,.85,1.35,1.3,.1,M('#59647F',.35,.3),.06);caja(.9,.86,.1,.05,1.12,1.1,M('#79859F',.35,.3),.04);cil(.98,1.42,.55,.0,.0001,OS,0,3)
o=cil(1.0,1.42,.65,.17,.06,M('#F2C04A',.25,.9),.01,24);o.rotation_euler[1]=math.pi/2;caja(.95,1.75,.5,.06,.06,.36,M('#F2C04A',.25,.9),.01)
mesa(2,2,MAD);pc(2.3,2.15)
for i,(x,y) in enumerate([(3.05,2.35),(3.25,2.5),(3.2,2.25),(3.45,2.38),(3.62,2.55)]):
    for k in range([4,6,3,7,2][i]):cil(x,y,.66+k*.035,.075,.03,M('#FFC83D',.3,.7),.006,16)
caja(3.15,2.68,.66,.36,.2,.07,M('#7CC48C',.6),.01)
rcaja(3.35,.04,0,1.85,.55,1.6,.05,MAD2,.03)
for z in(.12,.6,1.08):
    caja(3.43,.5,z,1.69,.11,.4,M('#4A2F22',.7),.01);x=3.47
    while x<5.0:w=random.uniform(.09,.16);h=random.uniform(.26,.37);caja(x,.5,z+.02,w,.14,h,M(random.choice(['#D9483B','#2F6FD6','#F2B93D','#2FA36B','#F1EDE2','#8E3FD0','#37B7C4']),.5),.012);x+=w+.012
def maceta(x,y,s=1):cil(x,y,0,.2*s,.34*s,M('#8E5AA8',.45),.04,24,.26*s);mata(x,y,.62*s,.32*s,.32*s,.36*s,56,t=.1*s)
maceta(1.5,5.45);maceta(5.5,.5,1.15)
# alfombra
rcaja(1.5,3.3,.02,3.2,2.0,.02,.3,M('#7B3FA8',.9),.01);rcaja(1.7,3.5,.035,2.8,1.6,.015,.22,M('#E9C46A',.9),.005);rcaja(1.82,3.62,.045,2.56,1.36,.012,.18,M('#7B3FA8',.9),.004)
# ---- RUTAS
mesa(8,2,BL2);rcaja(8.2,2.3,.66,.6,.34,.34,.06,OS,.03);caja(8.27,2.63,.76,.24,.02,.14,TEAL,0);cil(8.3,2.36,.95,.012,.8,GR,0,8);esf(8.3,2.36,1.78,.05,.05,.05,M('#FF4D4D',.4,e=(1,6)));rcaja(9.05,2.25,.66,.62,.5,.012,.04,M('#F0E2C2',.8),0);cil(9.76,2.68,.66,.07,.13,M('#D9489B',.4),.01,16)
rcaja(6.2,.75,0,.95,1.6,.34,.2,M('#5A4B8C',.8),.07);rcaja(6.12,.7,.1,.32,1.7,.72,.12,M('#6B5AA3',.8),.07);rcaja(6.5,.95,.34,.6,.55,.12,.12,M('#7A69B5',.8),.05);rcaja(6.5,1.6,.34,.6,.55,.12,.12,M('#7A69B5',.8),.05)
rcaja(6.9,3.2,.02,3.6,2.1,.02,.4,M('#2F8C94',.9),.01);rcaja(7.05,3.35,.035,3.3,1.8,.014,.32,M('#BFE3E0',.9),.004);rcaja(7.2,3.5,.044,3.0,1.5,.012,.26,M('#2F8C94',.9),.004)
maceta(11.45,1.5)
# ---- DEPÓSITO: estante en orden 5 y 10 kg; 45 kg en fila
for z in(.06,.98):rcaja(.06,7,z,.9,3.96,.08,.06,BL2,.02);caja(.93,7.02,z+.02,.03,3.92,.04,TEAL,0)
for y in(7.02,8.94,10.88):caja(.1,y,0,.08,.08,1.85,OS,.01);caja(.82,y,0,.08,.08,1.02,OS,.01)
for i in range(7):balon(.52,7.33+i*.55,.14,10)
for i in range(8):balon(.52,7.28+i*.485,1.06,5)
rcaja(.1,11.05,0,.95,1.85,.1,.08,BL2,.03)
for i in range(3):balon(.57,11.38+i*.6,.1,45)
mesa(2,8,BL2);pc(2.95,8.2);rcaja(2.2,8.35,.66,.5,.38,.012,.03,M('#FFFFFF',.7),0);cil(3.72,8.66,.66,.07,.14,M('#F2B93D',.4),.01,16)
rcaja(4.1,9.1,0,.82,.82,.16,.12,OS,.04);rcaja(4.17,9.17,.16,.68,.68,.03,.1,M('#AEB8CC',.3,.6),.01);caja(4.16,9.12,.1,.07,.07,1.0,GR,.01);rcaja(4.05,9.06,1.05,.5,.1,.28,.03,OS,.03);caja(4.1,9.165,1.11,.4,.01,.16,TEAL,0);balon(4.56,9.58,.19,10)
# vitrina: los tres tamaños en orden
rcaja(2.55,11.55,0,3.0,1.15,.24,.2,BL,.05);caja(2.75,12.71,.02,2.6,.02,.03,TEAL,0)
for i,kg in enumerate((5,10,45)):
    x=3.05+i;cil(x,12.05,.24,.38,.07,BL2,.02,40);cil(x,12.05,.225,.41,.03,TEAL,0,40);balon(x,12.05,.31,kg);cuadro(x-.32,12.712,.05,.64,.18,tex(f'p_{kg}.png',(.5,.7)))
# paleta para los vacíos del día
rcaja(1.0,13.05,.02,2.0,1.75,.1,.06,MAD,.02);[caja(1.05+i*.4,13.1,.12,.3,1.65,.03,MAD,.01) for i in range(5)]
# ---- TABLERO
for x in(7.1,9.75):caja(x,6.06,0,.12,.14,1.7,OS,.02)
rcaja(6.95,6.03,.55,3.1,.18,1.25,.05,BL,.06);caja(7.07,6.2,.65,2.86,.03,1.05,M('#123A4C',.25,e=(.3,.5)),.02)
# alfombra andina del centro
for m,c in((0,'#7B2D8E'),(.16,'#F2B93D'),(.3,'#1F8C94'),(.52,'#B3336E'),(.66,'#F2E3C6')):rcaja(6.95+m,6.75+m*.55,.03+m*.03,3.1-2*m,1.6-m*1.1,.02,.12,M(c,.9),.004)
# ---- patio: fogata, bancas, espejo de agua, mesa con banquitos, máquina
cil(11.5,10.5,0,.46,.2,M('#5F657A',.6),.05,28);cil(11.5,10.5,.17,.37,.05,M('#1B1420',.9),0,28);[caja(11.3+i*.14,10.32,.2,.1,.36,.08,MAD2,.02) for i in range(3)];cil(11.5,10.5,.21,.2,.03,M('#FF8A2B',.6,e=(3,14)),0,14)
rcaja(9.15,11.25,0,.55,1.45,.34,.14,MAD,.05);rcaja(13.25,10.1,0,.6,.75,.34,.14,MAD,.05)
AG=M('#2BA6A0',.06,e=(.12,.45))
rcaja(7.9,12.75,-.02,2.9,1.75,.16,.45,BL,.05);rcaja(8.05,12.9,.0,2.6,1.45,.145,.36,AG,.0);[esf(8.5+i*.62,13.3+(i%2)*.55,.15,.17,.17,.012,M('#5C9A48',.6),14) for i in range(4)];esf(9.12,13.86,.2,.07,.07,.06,M('#F08AC0',.5))
cil(14.6,13.3,.62,.56,.06,M('#5A3FA0',.35),.02,36);cil(14.6,13.3,0,.05,.62,OS,0,10);cil(14.6,13.3,0,.26,.04,OS,.01,24)
for x,y in((13.75,13.5),(15.4,13.0),(14.9,14.15)):cil(x,y,.36,.22,.1,M('#C05AD8',.5),.04,24);cil(x,y,0,.03,.36,OS,0,8);cil(x,y,0,.15,.03,OS,0,18)
cil(14.45,13.2,.68,.06,.12,M('#F2B93D',.4),.01,14);cil(14.75,13.42,.68,.06,.12,M('#37B7C4',.4),.01,14)
rcaja(11.05,13.2,0,.75,.95,1.55,.1,M('#5A3FA0',.4),.06);SI=cuadro(11.815,13.32,.45,.71,.95,tex('p_maq.png',(.7,2.6)),'x');caja(11.79,13.32,.15,.03,.71,.18,OS,.01);caja(11.13,13.27,1.5,.6,.8,.05,TEAL,.01)
# árbol de Navidad, regalos y muñeco
cil(14.7,10.8,0,.12,.4,MAD2,.01,12)
for i,(r,z) in enumerate(((.92,.55),(.74,1.0),(.55,1.42),(.35,1.8))):cil(14.7,10.8,z-.2,r,.66,M('#1F6B45',.8),0,24,r*.35);mata(14.7,10.8,z,r*.92,r*.92,.2,90-i*16,('#2C8A57','#1F6B45','#3BA36A'),.11)
random.seed(9)
for i in range(34):
    t=i/34;a=i*2.4;r=.98*(1-t)+.1;esf(14.7+r*math.cos(a),10.8+r*math.sin(a),.5+t*1.75,.06,.06,.06,M(['#FF5A6A','#FFD04A','#5FD8FF','#D98BFF'][i%4],.3,e=(.8,9)),10)
esf(14.7,10.8,2.42,.1,.1,.14,M('#FFD23D',.3,e=(2,12)),8)
for x,y,s,c,l in((13.75,11.55,.42,'#D9483B','#FFD04A'),(14.3,11.95,.34,'#2F6FD6','#FFFFFF'),(15.35,11.75,.38,'#8E3FD0','#FFD04A')):caja(x,y,0,s,s,s*.8,M(c,.5),.03);caja(x+s*.4,y-.005,0,s*.2,s+.01,s*.81,M(l,.5),.005);caja(x-.005,y+s*.4,0,s+.01,s*.2,s*.81,M(l,.5),.005)
BN=M('#F5F9FF',.7);cil(16.2,11.5,0,.0001,.0001,BN,0,3);esf(16.2,11.5,.3,.36,.36,.33,BN);esf(16.2,11.5,.82,.26,.26,.25,BN);cil(16.2,11.5,1.02,.24,.03,OS,0,20);cil(16.2,11.5,1.04,.16,.22,OS,.01,20);cil(16.2,11.5,.6,.24,.08,M('#D9483B',.6),.03,20)
[esf(16.2+.22,11.5+q,.88,.03,.03,.03,OS,8) for q in(-.02,.17)];esf(16.2+.22,11.72,.8,.05,.05,.04,M('#F28C28',.5),8)
# faroles redondos
for x,y in((6.5,12.2),(12.45,8.5),(16.5,8.5)):cil(x,y,0,.13,.08,OS,.02,20);cil(x,y,0,.035,1.75,OS,0,10);esf(x,y,1.88,.17,.17,.17,M('#FFE3AE',.3,e=(1.1,11)));cil(x,y,2.02,.12,.05,OS,.01,18)
# plantas del borde
for x,y,s in((16.4,14.3,1.0),(12.5,14.5,.8),(16.5,9.6,.7),(.5,14.4,.9),(4.6,14.3,.8),(5.4,13.6,.6)):mata(x,y,.2*s,.42*s,.42*s,.38*s,60,t=.11*s)
for x,y,h in((3.7,14.4,1.3),(16.55,13.2,1.5)):cil(x,y,0,.045,h,MAD2,0,8);mata(x,y,h+.15,.42,.42,.4,90,('#8CC157','#A9D16A','#6FA544'),.11)
# baranda de vidrio al frente
def vid(x,y,w,d):SINCLAVE.append(caja(x,y,.0,w,d,.5,VID,.01));SINCLAVE.append(caja(x-.01,y-.01,.5,w+.02,d+.02,.03,BL,.01))
vid(12.2,14.92,3.7,.03);vid(.8,14.92,4.6,.03);vid(16.92,9.3,.03,4.6)
if __name__=='__main__':
    q=sys.argv[1]; d=float(sys.argv[2]); s=int(sys.argv[3]); camara(WW/2,WH/2,WW,WH,d); S.cycles.samples=s; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.03
    if q in('dia','noche'):
        # sombra suave sobre el fondo
        if q=='dia':
            pl=caja(-30,-30,-.8,80,80,.01,M('#ffffff',.9),0);pl.is_shadow_catcher=True
        modo(q=='noche')
        if q=='noche':
            luz('POINT',(11.5,10.5,.9),70,'#FF9A4A',.25);luz('POINT',(3,3.3,2.0),55,'#FFC38A',.5);luz('POINT',(9,3.6,2.0),45,'#FFD2A6',.5);luz('POINT',(2.6,9.6,2.0),55,'#D9C8FF',.5);luz('POINT',(14.8,4,2.5),40,'#8FD8FF',.5);luz('AREA',(19,16,6),260,'#B45CFF',5,(60,0,45))
            for x,y in((6.5,12.2),(12.45,8.5),(16.5,8.5)):luz('POINT',(x,y,1.75),28,'#FFD08A',.2)
        S.render.filepath=f'/home/claude/work/m3/{q}.png'; bpy.ops.render.render(write_still=True)
    if q=='clave':
        for o in SINCLAVE:o.hide_render=True
        m=bpy.data.materials.new('k'); 
        if not m.node_tree: m.use_nodes=True
        nt=m.node_tree; nt.nodes.clear(); g=nt.nodes.new('ShaderNodeNewGeometry'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'],sp.inputs[0])
        def ma(op,a,b):
            n=nt.nodes.new('ShaderNodeMath');n.operation=op
            for i,v in enumerate((a,b)):
                if isinstance(v,(int,float)):n.inputs[i].default_value=v
                else:nt.links.new(v,n.inputs[i])
            return n.outputs[0]
        k=ma('MULTIPLY',ma('DIVIDE',ma('ADD',ma('SUBTRACT',sp.outputs[0],sp.outputs[1]),1),34),ma('GREATER_THAN',sp.outputs[2],.075))
        e=nt.nodes.new('ShaderNodeEmission');nt.links.new(k,e.inputs['Color']);out=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(e.outputs[0],out.inputs[0])
        bpy.context.view_layer.material_override=m; S.view_settings.view_transform='Raw'; S.cycles.samples=1; S.cycles.use_denoising=False; S.cycles.use_adaptive_sampling=False; S.cycles.pixel_filter_type='BOX'; S.cycles.filter_width=.01; mundo('#000000',0); S.render.film_transparent=False
        S.render.image_settings.color_mode='BW'; S.render.dither_intensity=0; S.render.filepath='/home/claude/work/m3/clave.png'; bpy.ops.render.render(write_still=True)
