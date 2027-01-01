from base import *
import numpy as np, os
from pix import *
DP=730/1096
CW,CH=76,92; PX0,PY0=38,80   # celda en píxeles del mundo y punto de los pies
def V(*a):return Vector(a)
class Fig:
    def __init__(s,ang):
        s.e=bpy.data.objects.new('F',None);S.collection.objects.link(s.e);s.e.rotation_euler[2]=ang;s.ang=ang;s.ojos=[];s.p=s.e
        s.h=bpy.data.objects.new('H',None);S.collection.objects.link(s.h);s.h.parent=s.e
    def _(s,o):o.parent=s.p;return o
    def S(s,x,y,z,a,b,c,col,rot=None):
        o=s._(esf(x,-y,z,a,b,c,M(col,.8),18))
        if rot:o.rotation_euler=[math.radians(v) for v in rot]
        return o
    def cap(s,p,q,r,col,r2=None):
        p,q=V(*p),V(*q);d=q-p;o=s._(cil(0,0,0,r,max(d.length,.001),M(col,.8),0,14,r2));o.location=(p+q)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y')
        s.S(*p,r,r,r,col);k=r2 or r;s.S(*q,k,k,k,col);return o
    def cono(s,p,q,r,col):
        p,q=V(*p),V(*q);d=q-p;o=s._(cil(0,0,0,r,d.length,M(col,.8),0,10,.005));o.location=(p+q)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');return o
    def aro(s,z,rx,ry,g,h,col,x=0):
        o=s._(obj(torno([(1-g,-h/2),(1,-h/2),(1,h/2),(1-g,h/2),(1-g,-h/2)],M(col,.8),28),M(col,.8),None,True));o.location=(x,0,z);o.scale=(rx,ry,1);return o
def persona(k,atras,pose,q,cosa):
    F=Fig(math.pi/2 if atras else 0); an=pose=='anda'; f=[0,1,0,-1][q] if an else 0; b=-.03 if an and f else 0; sen=pose=='sienta'; b=-.2 if sen else b
    C=dict(uku=dict(piel='#D9A07A',pan='#6B2FB3',cam='#6B2FB3',man='#4A4F66',bot='#5A3A26',gua='#F2B93D',pel='#2A1F28',an=.36,h=1.0),
           cen=dict(piel='#F6C8A4',pan='#2F3350',cam='#F4F1F7',man='#F4F1F7',bot='#4A2A5E',gua='#F0B88E',pel='#D9682C',an=.29,h=.93),
           hue=dict(piel='#E3AC82',pan='#3C4468',cam='#FF9A2E',man='#7A33C4',bot='#8A5230',gua='#D99A6C',pel='#F3E6CC',an=.29,h=1.0),
           zor=dict(piel='#C8693A',pan='#33283F',cam='#7B3FA0',man='#C8693A',bot='#5B3323',gua='#9C4A26',pel='#C8693A',an=.27,h=.93),
           kun=dict(piel='#D39A72',pan='#23243A',cam='#2A2B45',man='#2A2B45',bot='#15162A',gua='#F4F1F7',pel='#B9BDCB',an=.33,h=1.0),
           cha=dict(piel='#C98A5E',pan='#E8D5B0',cam='#D9365A',man='#F4E6C8',bot='#A8683A',gua='#C98A5E',pel='#241A24',an=.28,h=.95),
           qor=dict(piel='#E3AC82',pan='#3C4468',cam='#1F6FB8',man='#1F6FB8',bot='#6B4423',gua='#F2B93D',pel='#3A2028',an=.29,h=.96),
           pum=dict(piel='#D9A07A',pan='#2B2D45',cam='#5A6175',man='#5A6175',bot='#1A1B2A',gua='#2B2D45',pel='#4A3020',an=.35,h=1.0),
           tue=dict(piel='#C98A5E',pan='#1C8C9B',cam='#F4E6C8',man='#F4E6C8',bot='#3A2A22',gua='#3D4466',pel='#2A1A20',an=.3,h=.96),
           # vecinos que vienen a comprar (personas inventadas)
           v1=dict(piel='#C98A5E',pan='#C98A5E',cam='#2FA36B',man='#2FA36B',bot='#3A2A22',gua='#C98A5E',pel='#1E1620',an=.31,h=.95),
           v2=dict(piel='#D9A07A',pan='#3B5B8C',cam='#F2F2F2',man='#E5483B',bot='#EDEBE4',gua='#D9A07A',pel='#241A24',an=.3,h=1.0),
           v3=dict(piel='#B9784E',pan='#4A3A35',cam='#8A5A3A',man='#EFE3C8',bot='#5A3A26',gua='#B9784E',pel='#8E8A92',an=.33,h=1.0),
           v4=dict(piel='#E3AC82',pan='#31485A',cam='#37A3AB',man='#37A3AB',bot='#6B4423',gua='#E3AC82',pel='#4A2A20',an=.28,h=.95))[k]
    A=C['an'];E=1.0
    # piernas y botas
    for sd,g in((1,f),(-1,-f)):
        y=.17*sd;hx,fx=0,.21*g;lz=.13 if g<0 else 0
        if sen:
            F.cap((.02,y,.5),(.33,y,.5),.14 if k=='uku' else .125,C['pan']);F.cap((.33,y,.47),(.35,y,.17),.115,C['pan']);F.cap((.35,y,.24),(.35,y,.13),.13,C['bot']);F.S(.44,y,.09,.19,.12,.095,C['bot']);F.S(.41,y,.03,.19,.13,.035,'#2A2230');continue
        F.cap((hx,y,.66+b),(fx*.9,y,.3+lz),.145 if k=='uku' else .125,C['pan'])
        F.cap((fx,y,.26+lz),(fx,y,.13+lz),.14,C['bot']);F.S(fx+.09,y,.09+lz,.2,.12,.095,C['bot']);F.S(fx+.06,y,.03+lz,.2,.13,.035,'#2A2230')
        if k=='uku':F.aro(.44+lz*.6,.165,.165,.25,.06,'#FFE14A',fx*.6).location[1]=y
        if k=='hue':F.aro(.32+lz,.15,.15,.25,.05,'#F3E6CC',fx).location[1]=y
    # torso
    F.S(0,0,.8+b,.24,A*.92,.24,C['pan'] if k!='hue' else C['cam']);F.S(0,0,1.06+b,.25,A,.3,C['cam'])
    if k=='uku':
        F.aro(.98+b,.265,A*1.03,.15,.07,'#FFE14A');F.S(0,0,1.25+b,.2,A*.9,.13,'#4A4F66')
        for y in(.17,-.17):F.cap((.2,y,1.0+b),(.1,y,1.34+b),.05,'#4F1F8C');F.cap((-.2,y,1.0+b),(-.08,y,1.34+b),.05,'#4F1F8C')
        F.S(.25,0,1.12+b,.03,.1,.12,'#FFFFFF');F.S(.275,0,1.1+b,.02,.045,.06,'#8E3FD0');F.aro(.8+b,.26,A,.15,.09,'#3A2A22');F.cap((.1,-A-.03,.8+b),(.1,-A-.03,.55+b),.035,'#B9C4D6')
    if k=='cen':
        F.S(-.01,0,1.02+b,.262,A*1.03,.27,'#7A33C4');F.S(.12,0,1.12+b,.155,.1,.22,'#F4F1F7');F.cap((.265,0,1.24+b),(.285,0,.95+b),.035,'#FFC83D');F.aro(.79+b,.25,A*.97,.15,.06,'#FFC83D')
        F.cap((.16,A*.9,1.28+b),(.12,-A,.8+b),.028,'#6B4423');F.S(.06,-A-.06,.72+b,.16,.09,.14,'#8A5A30');F.S(.14,-A-.1,.75+b,.05,.05,.05,'#FFD84A')
    if k=='hue':
        F.S(0,0,.98+b,.262,A*1.04,.3,'#FF9A2E');F.aro(.92+b,.272,A*1.07,.12,.07,'#FFF3A0');F.S(.2,0,1.05+b,.07,.045,.28,'#7A33C4');F.S(.22,.15,1.12+b,.05,.06,.07,'#FFFFFF')
        for z,c in((1.33,'#D9365A'),(1.27,'#2FB5A8'),(1.22,'#FFC83D')):F.aro(z+b,.23,.26,.5,.07,c)
        F.cap((.2,.13,1.24+b),(.24,.15,.95+b),.055,'#D9365A');F.cap((-.27,-.3,.85+b),(-.27,.24,1.5+b),.085,'#A8683A');F.S(-.27,.26,1.52+b,.09,.09,.06,'#E9C48A')
    if k=='zor':
        F.S(.16,0,1.0+b,.13,.16,.24,'#F6E7CF');F.aro(1.3+b,.24,.26,.5,.13,'#7B3FA0');F.cap((-.2,.1,1.3+b),(-.42,.16+.06*f,.95+b),.07,'#9B5DC4')
        F.cap((-.2,0,.7+b),(-.5,.05*f,.75+b),.1,'#C8693A',.17);F.S(-.62,.06*f,.92+b,.17,.15,.22,'#C8693A');F.S(-.66,.06*f,1.12+b,.1,.1,.12,'#F6E7CF')
    if k=='kun':  # el jefe: abrigo oscuro, cuello de plumón blanco como el cóndor y corbata morada
        F.S(0,0,.72+b,.27,A*1.0,.3,'#23243A');F.S(.17,0,1.12+b,.12,.1,.2,'#F4F1F7');F.cap((.29,0,1.22+b),(.3,0,.92+b),.035,'#8E3FD0');F.aro(.86+b,.29,A*1.06,.12,.06,'#E9C46A')
        for i in range(12):
            t=i*math.pi/6;F.S(.25*math.cos(t),.31*math.sin(t),1.35+b,.11,.12,.09,'#FFFFFF' if i%2 else '#E2E5F0')
        F.S(.24,.17,1.1+b,.04,.05,.05,'#FFD84A')
    if k=='cha':  # el mensajero: poncho corto andino, chuspa y caracola
        F.S(0,0,1.02+b,.29,A*1.2,.3,'#D9365A')
        for z,c in((1.12,'#2FB5A8'),(1.03,'#FFC83D'),(.93,'#7A33C4'),(.83,'#FFF3D0')):F.aro(z+b,.3,A*1.22*(1 if z>.9 else .97),.12,.06,c)
        F.cap((.2,A,1.3+b),(.1,-A-.05,.8+b),.03,'#7A33C4');F.S(.08,-A-.12,.72+b,.13,.08,.14,'#7A33C4');F.S(.1,-A-.17,.72+b,.08,.05,.05,'#FFC83D');F.S(-.2,.3,.95+b,.11,.1,.13,'#F6E3C4')
        for sd in(1,-1):F.aro(.36,.13,.13,.3,.06,'#D9365A').location[1]=.17*sd
    if k=='qor':  # logística de la planta: chaleco amarillo reflectivo sobre camisa azul
        F.S(0,0,1.0+b,.265,A*1.05,.3,'#F2C21E');F.aro(.93+b,.275,A*1.08,.12,.06,'#F4F6FB');F.aro(1.13+b,.262,A*1.04,.12,.06,'#F4F6FB');F.S(.2,0,1.08+b,.075,.05,.26,'#1F6FB8');F.S(.24,.15,1.02+b,.04,.07,.08,'#7A33C4')
        F.aro(.76+b,.25,A*.97,.15,.08,'#3A2A22')
    if k=='pum':  # el vigilante: uniforme, chaleco, placa y radio
        F.S(0,0,1.03+b,.27,A*1.03,.3,'#2B2D45');F.S(.26,.15,1.14+b,.04,.06,.07,'#FFD84A');F.S(.26,-.14,1.1+b,.05,.05,.11,'#11121F');F.cap((.28,-.14,1.18+b),(.28,-.14,1.34+b),.015,'#11121F');F.aro(.8+b,.27,A*1.0,.15,.09,'#11121F');F.S(.27,0,.8+b,.03,.06,.05,'#D9B45A')
        for y in(.2,-.2):F.S(0,y*1.7,1.3+b,.1,.1,.05,'#FFD84A')
    if k=='tue':  # la mecánica: overol turquesa con pechera, cinturón de herramientas y trapo rojo
        F.S(0,0,.86+b,.262,A*1.03,.24,'#1C8C9B');F.S(.12,0,1.1+b,.17,.19,.2,'#1C8C9B');F.S(.285,0,1.12+b,.03,.09,.07,'#12616E')
        for y in(.18,-.18):F.cap((.21,y,1.16+b),(.03,y*1.05,1.36+b),.042,'#12616E');F.cap((-.2,y,.95+b),(-.05,y,1.36+b),.042,'#12616E');F.S(.235,y,1.18+b,.035,.04,.04,'#FFC83D')
        F.aro(.8+b,.27,A*1.0,.15,.08,'#8A5230');F.S(.1,-A-.05,.72+b,.1,.07,.12,'#8A5230');F.cap((.13,-A-.06,.78+b),(.13,-A-.06,.98+b),.03,'#D5DCE8');F.cap((-.12,A*.9,.78+b),(-.16,A+.03,.52+b),.06,'#D9365A')
    if k=='v1':  # señora con pollera, manta y trenzas
        F.S(0,0,.62+b,.33,.37,.28,'#D9365A');F.S(.02,0,.5+b,.37,.41,.14,'#D9365A');F.aro(.46+b,.38,.42,.12,.07,'#FFC83D');F.aro(.56+b,.37,.405,.1,.05,'#7A33C4')
        F.S(-.05,0,1.16+b,.29,A*1.12,.2,'#F2B93D');F.aro(1.08+b,.3,A*1.16,.1,.05,'#D9365A',-.04);F.S(.24,0,1.2+b,.05,.05,.05,'#FFFFFF')
    if k=='v2':  # joven con casaca y mochila
        F.S(-.02,0,1.05+b,.265,A*1.06,.3,'#E5483B');F.S(.13,0,1.06+b,.155,.1,.27,'#F2F2F2');F.S(-.3,0,1.06+b,.14,.24,.27,'#2F6FD6');F.S(-.4,0,.98+b,.07,.16,.13,'#4C8AF0')
    if k=='v3':  # señor con poncho
        F.S(0,0,1.0+b,.31,A*1.22,.32,'#8A5A3A')
        for z,c in((1.1,'#EFE3C8'),(.98,'#D9483B'),(.88,'#EFE3C8'),(.79,'#33261F')):F.aro(z+b,.32,A*1.24*(1 if z>.9 else .96),.12,.05,c)
    if k=='v4':  # joven con falda, chompa y bolso
        F.S(0,0,.66+b,.29,.32,.22,'#31485A');F.S(0,0,1.05+b,.258,A*1.03,.3,'#37A3AB')
        for z in(1.12,1.0):F.aro(z+b,.262,A*1.05,.1,.05,'#FFF3D0')
        F.cap((.16,A*.9,1.28+b),(.1,-A-.02,.8+b),.025,'#8A5A30');F.S(.06,-A-.08,.72+b,.13,.08,.13,'#D9489B')
    # brazos
    ll=cosa in('balon','bolsa','rollo','hoja','tableta','linterna','llave')
    for sd in(1,-1):
        s0=(0,A*.98*sd,1.24+b)
        if ll and not(cosa=='hoja' and sd==1): el=(.16,(A+.1)*sd,1.0+b);ma=(.36,.2*sd,.98+b)
        elif sen and q==1 and sd==1: el=(.18,(A+.12)*sd,1.0+b);ma=(.4,.12*sd,1.3+b)
        elif sen: el=(.14,(A+.08)*sd,.98+b);ma=(.32,.2*sd,.78+b)
        elif pose=='hace': m=(q%2==0)==(sd>0);el=(.2,(A+.08)*sd,1.02);ma=(.42,.2*sd,1.18 if m else 1.0)
        elif pose=='nada' and k=='cen' and sd==-1: el=(.1,-(A+.13),1.02);ma=(.3,-.16,1.1)
        else: w=-f*sd*.2;el=(w*.5,(A+.1)*sd,.98+b);ma=(w+.05,(A+.1)*sd,.76+b)
        F.cap(s0,el,.095 if k=='uku' else .082,C['man']);F.cap(el,[u+(v-u)*.75 for u,v in zip(el,ma)],.085 if k=='uku' else .07,C['man'] if k!='uku' else C['piel']);F.S(*ma,.095,.095,.095,C['gua'])
        if k=='hue':F.S(*s0,.12,.1,.1,'#FF9A2E')
    # cabeza
    Z=1.72+b;x0=.03;F.p=F.h;zc=1.36+b;esc=1.2;F.h.scale=(esc,)*3;F.h.location=(0,0,zc-zc*esc);F.h.rotation_euler[2]=math.radians(-24 if not atras else 14)
    F.cap((0,0,1.3+b),(0,0,1.45+b),.1,C['piel']);F.S(x0,0,Z,.37,.38,.37,C['piel']);F.S(x0+.06,0,Z-.17,.28,.27,.2,C['piel'])
    if k!='zor':
        for y in(.37,-.37):F.S(0,y,Z-.06,.07,.05,.09,C['piel'])
    P=C['pel']
    if k=='uku':
        F.S(-.05,0,Z+.02,.36,.39,.36,P)
        for y in(.35,-.35):F.cono((.1,y,Z+.12),(.14,y*.98,Z-.2),.07,P)
        F.S(-.04,0,Z+.18,.38,.4,.3,'#7A4A2C');F.aro(Z+.19,.385,.41,.16,.12,'#5E3620',-.03)
        for y in(.29,-.29):F.S(-.02,y,Z+.42,.08,.13,.13,'#7A4A2C');F.S(.045,y,Z+.42,.03,.075,.075,'#E0A879')
        for y in(.12,.0,-.13):F.cono((.33,y,Z+.18),(.38,y*1.2,Z+.05),.07,P)
        F.S(.24,0,Z-.3,.13,.17,.08,P);F.S(.385,-.01,Z-.17,.03,.1,.022,P)
    if k=='cen':
        F.S(-.05,0,Z+.06,.4,.42,.38,P)
        for y in(.34,-.34):F.cap((-.02,y,Z+.05),(.04,y*1.08,Z-.27),.12,P,.08)
        for y in(-.26,-.09,.09,.26):F.cono((-.18,y,Z-.1),(-.27,y*1.2,Z-.42),.14,P)
        for y,z in((.24,-.02),(.1,.03),(-.05,.02),(-.2,-.02)):F.cono((.27,y,Z+.24),(.37,y*1.25,Z+z),.1,'#EE8540' if y>0 else P)
        F.aro(Z+.23,.41,.43,.12,.07,'#1E9E63',-.03);F.S(.36,0,Z+.25,.2,.3,.025,'#3FD08E');F.cap((.05,-.4,Z+.02),(-.25,-.42,Z+.12),.022,'#FFC83D')
    if k=='hue':
        F.S(-.05,0,Z+.03,.39,.41,.38,P)
        for y in(.33,-.33):F.cono((.12,y,Z+.12),(.2,y*1.02,Z-.24),.1,P)
        for y,z in((.2,-.0),(.05,.03),(-.12,-.01)):F.cono((.28,y,Z+.2),(.38,y*1.3,Z+z),.1,'#FFF6E2')
        for i in range(5):F.S(-.33-.03*math.sin(i),-.2-.02*i+.04*f,Z-.15-.16*i,.1-.008*i,.1-.008*i,.11,P if i%2 else '#DCC7A2')
        F.S(-.35,-.29+.04*f,Z-.95,.06,.06,.08,'#D9365A')
        F.S(-.04,0,Z+.2,.39,.41,.28,'#7A33C4');F.S(.33,0,Z+.22,.2,.27,.03,'#5B2399');F.S(.31,0,Z+.33,.05,.07,.08,'#FFFFFF')
        for y,c in((.24,'#D9365A'),(-.24,'#2FB5A8')):F.cap((-.03,y,Z+.4),(-.04,y*1.15,Z+.66),.07,'#F3E6CC',.045);F.S(-.0,y*1.35,Z+.42,.06,.06,.06,c)
    if k=='kun':
        F.S(-.06,0,Z+.03,.37,.39,.36,P)
        for y in(.35,-.35):F.cono((.08,y,Z+.12),(.12,y*.99,Z-.2),.07,P)
        F.S(-.02,0,Z+.18,.38,.4,.24,'#1E1F33');F.aro(Z+.2,.56,.58,.35,.05,'#1E1F33',.0);F.aro(Z+.26,.4,.42,.14,.09,'#FFFFFF',-.02);F.S(-.02,0,Z+.42,.3,.3,.12,'#1E1F33');F.cono((-.02,-.36,Z+.26),(-.14,-.46,Z+.62),.05,'#FFFFFF')
        F.S(.36,-.0,Z-.19,.05,.15,.035,P)
    if k=='cha':
        F.S(-.05,0,Z+.02,.37,.4,.36,P)
        for y in(.12,-.02,-.16):F.cono((.33,y,Z+.16),(.38,y*1.2,Z+.03),.07,P)
        F.S(-.04,0,Z+.19,.39,.41,.3,'#D9365A')
        for z,c in((.16,'#FFC83D'),(.25,'#2FB5A8'),(.33,'#FFF3D0')):F.aro(Z+z,.4-(z-.16)*.35,.42-(z-.16)*.35,.12,.055,c,-.03)
        F.S(-.05,0,Z+.53,.09,.09,.09,'#FFC83D')
        for y in(.39,-.39):F.S(.02,y,Z-.08,.12,.05,.2,'#D9365A');F.cap((.02,y*1.02,Z-.25),(.03,y*1.04,Z-.42),.022,'#FFC83D');F.S(.03,y*1.04,Z-.46,.055,.055,.055,'#2FB5A8')
    if k=='qor':
        F.S(-.05,0,Z+.03,.39,.41,.38,P)
        for y in(.33,-.33):F.cono((.1,y,Z+.12),(.18,y*1.02,Z-.26),.1,P)
        for y in(.18,.02,-.16):F.cono((.3,y,Z+.18),(.385,y*1.25,Z+.02),.08,P)
        F.S(-.4,0,Z-.06,.15,.16,.15,P);F.aro(Z-.02,.1,.1,.4,.05,'#FFC83D',-.32)
        F.S(-.03,0,Z+.2,.41,.43,.3,'#FFC01E');F.aro(Z+.2,.47,.48,.2,.05,'#E0A000',.02);F.S(.32,0,Z+.21,.2,.27,.03,'#E0A000');F.cap((-.3,0,Z+.42),(.25,0,Z+.44),.055,'#FFD84A');F.S(.36,0,Z+.33,.04,.07,.08,'#7A33C4')
    if k=='pum':
        F.S(-.05,0,Z+.02,.37,.4,.37,P)
        for y in(.36,-.36):F.cono((.1,y,Z+.1),(.13,y*.98,Z-.16),.06,P)
        F.S(-.04,0,Z+.22,.4,.42,.25,'#2B2D45');F.aro(Z+.17,.4,.42,.12,.08,'#11121F',-.02);F.S(.34,0,Z+.15,.17,.26,.03,'#11121F');F.S(.35,0,Z+.29,.04,.08,.08,'#FFD84A')
        for y in(.27,-.27):F.S(-.02,y,Z+.45,.07,.12,.12,'#C9874A');F.S(.04,y,Z+.45,.03,.07,.07,'#F2D3A6')
        F.S(.385,0,Z-.17,.03,.09,.018,P)
    if k=='tue':  # gorro gris con orejas largas de vizcacha y lentes de taller
        F.S(-.05,0,Z+.02,.38,.4,.37,P)
        for y in(.33,-.33):F.cap((0,y,Z-.08),(.05,y*1.08,Z-.42),.085,P,.045);F.S(.05,y*1.08,Z-.44,.055,.055,.05,'#FFC83D')
        for y in(.18,.03,-.13):F.cono((.31,y,Z+.18),(.385,y*1.25,Z+.03),.08,P)
        F.S(-.04,0,Z+.2,.395,.415,.29,'#A9A3B5');F.aro(Z+.17,.4,.42,.14,.1,'#7D7690',-.02)
        for y in(.2,-.2):F.cap((-.05,y,Z+.4),(-.1,y*1.45,Z+.8),.1,'#A9A3B5',.07);F.cap((.03,y,Z+.45),(-.02,y*1.42,Z+.76),.05,'#F0B9B0',.035)
        for y in(.15,-.15):F.S(.36,y,Z+.23,.05,.12,.085,'#2A2F45');F.S(.395,y,Z+.235,.03,.085,.055,'#7FE6F0')
    if k=='v1':
        F.S(-.05,0,Z+.02,.38,.4,.36,P)
        for y in(.3,-.3):F.cap((-.1,y,Z-.15),(-.2,y*1.05,Z-.62),.085,P,.05);F.S(-.21,y*1.05,Z-.68,.05,.05,.07,'#D9365A')
        for y in(.15,-.15):F.cono((.29,y,Z+.24),(.33,y*2,Z+.02),.09,P)
        F.S(-.02,0,Z+.24,.36,.38,.2,'#F4EFE2');F.aro(Z+.24,.52,.54,.3,.05,'#F4EFE2');F.aro(Z+.3,.37,.39,.14,.08,'#1E1620',-.02);F.S(-.02,0,Z+.44,.29,.31,.14,'#F4EFE2')
    if k=='v2':
        F.S(-.05,0,Z+.02,.37,.4,.36,P)
        for y in(.2,.05,-.1):F.cono((.3,y,Z+.2),(.38,y*1.2,Z+.05),.08,P)
        F.S(-.04,0,Z+.2,.39,.41,.27,'#2F6FD6');F.S(.33,0,Z+.2,.2,.27,.03,'#1F4E9C');F.S(.33,0,Z+.32,.04,.08,.07,'#FFFFFF')
    if k=='v3':
        F.S(-.06,0,Z+.02,.37,.39,.35,P);F.S(-.02,0,Z+.2,.37,.39,.22,'#6B4A2E');F.aro(Z+.2,.55,.57,.34,.05,'#6B4A2E');F.aro(Z+.27,.385,.405,.14,.07,'#E9C46A',-.02);F.S(-.02,0,Z+.4,.29,.3,.13,'#6B4A2E');F.S(.36,0,Z-.18,.05,.17,.04,P)
    if k=='v4':
        F.S(-.06,0,Z+.04,.4,.42,.39,P);F.S(-.22,0,Z-.28,.17,.3,.28,P)
        for y in(.3,-.3):F.cono((.12,y,Z+.12),(.16,y*1.08,Z-.34),.1,P)
        for y in(.22,.08,-.07):F.cono((.3,y,Z+.22),(.38,y*1.2,Z+.04),.09,P)
        F.aro(Z+.22,.4,.42,.12,.08,'#D9489B',-.03)
    if k=='zor':
        F.S(.27,0,Z-.12,.2,.17,.12,'#F6E7CF');F.S(.46,0,Z-.08,.05,.05,.04,'#1A1420');F.aro(Z+.05,.4,.41,.1,.17,'#33283F',x0)
        for y in(.24,-.24):F.cono((0,y,Z+.24),(-.02,y*1.25,Z+.66),.16,'#C8693A');F.cono((.05,y,Z+.26),(.04,y*1.2,Z+.54),.09,'#F6E7CF')
    if not atras:
        F.ojos=[(.36,.17,Z+.06),(.36,-.17,Z+.06)] if k=='zor' else [(.36,.17,Z-.07),(.36,-.18,Z-.07)]
    F.p=F.e
    if sen and q==1:F.p=F.e;F.cap((.46,.12,1.27+b),(.46,.12,1.37+b),.065,'#FFFFFF');F.S(.46,.12,1.385+b,.05,.05,.02,'#6B3F22')
    # lo que lleva
    if cosa=='balon':
        o=balon(0,0,0,10);o.parent=F.e;o.location=(.5,0,.72+b);o.rotation_euler[2]=-math.pi/4 if not atras else 0;o.scale=(.92,)*3
    if cosa=='bolsa':F.S(.47,0,.95+b,.17,.2,.18,'#C99A4B');F.S(.47,0,1.13+b,.09,.1,.05,'#8E6A2E');F.S(.63,0,.95+b,.02,.07,.08,'#FFE08A')
    if cosa=='rollo':F.cap((.47,.4,1.0+b),(.47,-.4,1.0+b),.08,'#F2E2BC')
    if cosa=='tableta':o=F._(caja(0,0,0,.03,.42,.3,M('#1E2340',.5),0));o.location=(.46,.2,.86+b);o=F._(caja(0,0,0,.01,.36,.24,M('#5FF2E4',.4,e=(1,1)),0));o.location=(.5,.17,.89+b)
    if cosa=='llave':F.cap((.45,.1,.86+b),(.5,.02,1.2+b),.045,'#C3CCDC');F.S(.51,.0,1.27+b,.05,.11,.1,'#DCE3EE');F.S(.55,.0,1.31+b,.04,.045,.05,'#2A2F45');F.S(.45,.11,.84+b,.05,.08,.07,'#DCE3EE')
    if cosa=='linterna':F.cap((.44,0,1.0+b),(.62,0,1.0+b),.05,'#11121F');F.S(.66,0,1.0+b,.03,.09,.09,'#FFF3A0')
    if cosa=='hoja':
        o=F._(caja(0,0,0,.02,.3,.38,M('#FFFFFF',.8),0));o.location=(.48,.03,.88+b)
    return F
def limpiar(F):
    H=[F.e];i=0
    while i<len(H):H+=list(H[i].children);i+=1
    for o in H:bpy.data.objects.remove(o)
def proy(F,p):
    X,Y,z=F.h.matrix_world@Vector((p[0],p[1],p[2]))
    return PX0+(X+Y)*TW*DP, PY0+(X-Y)*TH*DP-z*PPU*math.sqrt(3)/2*DP
SS=4
def pasar(img,F,ncol,ojos='#2A1B33',borde=True):
    a=np.asarray(img).astype(float);h,w=a.shape[0]//SS,a.shape[1]//SS;al=a[...,3:]/255
    s=(np.dstack([a[...,:3]*al,al*255])).reshape(h,SS,w,SS,4).mean((1,3));A=s[...,3]/255;rgb=np.where(A[...,None]>.01,s[...,:3]/np.maximum(A[...,None],.01),0).clip(0,255);m=A>.45
    r=np.zeros((h+2,w+2,4),'uint8')
    q=np.asarray(Image.fromarray(rgb.astype('uint8')).filter(ImageFilter.UnsharpMask(.7,90,0))).copy()
    if F and F.ojos:
        for p in F.ojos:
            x,y=proy(F,p);x,y=int(round(x)),int(round(y))
            if ojos=='#FFE27A':T_=[(i,j,ojos) for i in(-1,0) for j in(-1,0)]+[(0,0,'#1A1420')]
            else:T_=[(-1,-1,ojos),(0,-1,ojos),(1,-1,ojos),(-1,0,'#FFFFFF'),(0,0,'#6A3FC0'),(1,0,ojos),(-1,1,'#F4E9F4'),(0,1,'#3A2360'),(1,1,ojos)]
            for i,j,c in T_:q[y+j,x+i]=[int(c[1+2*n:3+2*n],16) for n in range(3)]
    g=np.dstack([q,(m*255).astype('uint8')])
    P=Image.fromarray(np.where(m[...,None],q,0).astype('uint8')).quantize(ncol,method=Image.MEDIANCUT,dither=Image.NONE).convert('RGB');q=np.asarray(P).copy()
    if borde:
        # contorno de color oscuro, como en los sprites clásicos
        M_=np.pad(m,1);Q=np.pad(q,((1,1),(1,1),(0,0)));out=np.zeros((h+2,w+2,4),'uint8');out[...,:3]=Q;out[...,3]=M_*255
        for y in range(h+2):
            for x in range(w+2):
                if not M_[y,x]:
                    v=[Q[y+j,x+i] for j,i in((0,1),(0,-1),(1,0),(-1,0)) if 0<=y+j<h+2 and 0<=x+i<w+2 and M_[y+j,x+i]]
                    if v:c=np.mean(v,0)*.24+np.array([22,14,34])*.8;out[y,x]=[*c.clip(0,255).astype('uint8'),255]
        return Image.fromarray(out[1:-1,1:-1],'RGBA')
    return Image.fromarray(np.dstack([q,(m*255).astype('uint8')]),'RGBA')
def cam_celda(w,h,px,py):
    # la cámara mira de modo que el punto (0,0,0) caiga en (px,py) de la celda
    cx=OX+(w/2-px)/DP;cy=OY+(h/2-py)/DP;camara(cx,cy,w/DP,h/DP,DP*SS)
def foto(n):S.render.filepath=n;bpy.ops.render.render(write_still=True);return Image.open(n).convert('RGBA')
def luces():
    mundo('#C9C2EC',.9);luz('SUN',(0,0,20),2.9,'#FFF1DC',4,(56,0,62))
    S.cycles.samples=20;S.cycles.use_denoising=True;S.cycles.max_bounces=2
LISTA=[('nada',0,'')]+[('anda',i,'') for i in range(4)]+[('hace',i,'') for i in range(2)]+[('anda',i,'E') for i in range(4)]+[('anda',i,'hoja') for i in range(4)]
NUEVOS=('kun','cha','qor','pum')
ESP=dict(kun='tableta',cha='bolsa',qor='balon',pum='linterna',tue='llave',uku='balon',cen='bolsa',hue='rollo',zor='balon')
VEC=('v1','v2','v3','v4')
if __name__=='__main__' and len(sys.argv)>1 and sys.argv[1]=='solo':
    # solo un personaje nuevo: agrega sus dos filas al final de gente.webp y su cara a caras.webp, sin tocar a los demás. python3 gente.py solo tue
    k=sys.argv[2];DIR='/home/claude/coquito-ruta/mundo/';luces();cam_celda(CW,CH,PX0,PY0);S.cycles.samples=16
    v=Image.open(DIR+'gente.webp').convert('RGBA');h=Image.new('RGBA',(v.width,v.height+CH*2));h.paste(v,(0,0))
    for at in(0,1):
        for j,(po,q,c) in enumerate(LISTA+[('sienta',0,''),('sienta',1,'')]):
            F=persona(k,at,po,q,ESP[k] if c=='E' else c);bpy.context.view_layer.update();h.paste(pasar(foto('/tmp/f.png'),F,40),(j*CW,v.height+at*CH));limpiar(F)
    h.save('gente.png')
elif __name__=='__main__':
    luces();cam_celda(CW,CH,PX0,PY0);S.cycles.samples=16
    ORD=['uku','cen','hue','zor','kun','cha','qor','pum']+list(VEC);prueba=len(sys.argv)>1
    vieja=Image.open('/home/claude/coquito-ruta/mundo/gente.webp').convert('RGBA').crop((0,0,CW*15,CH*16));hoja=Image.new('RGBA',(CW*17,CH*24));hoja.paste(vieja,(0,0))
    VL=[(0,LISTA[0]),(1,LISTA[1]),(2,LISTA[2]),(3,LISTA[3]),(4,LISTA[4]),(5,LISTA[5]),(6,LISTA[6]),(7,LISTA[7]),(8,LISTA[8]),(9,LISTA[9]),(10,LISTA[10])]
    for i,k in enumerate(ORD):
        if k=='zor' or (prueba and k not in(VEC+('uku','cen','kun'))):continue
        L=[(15,('sienta',0,'')),(16,('sienta',1,''))]+(VL if k in VEC else [])
        if prueba:L=[x for x in L if x[0] in(0,2,8,15,16)]
        for at in(0,1):
            for j,(po,q,c) in L:
                F=persona(k,at,po,q,'balon' if c=='E' else c);bpy.context.view_layer.update();im=pasar(foto('/tmp/f.png'),F,40);limpiar(F);hoja.paste(im,(j*CW,(i*2+at)*CH))
        print(k,flush=True)
    hoja.save('gente.png')
