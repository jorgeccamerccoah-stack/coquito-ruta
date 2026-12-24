from gente import *
luces()
def una(f,w,h,px,py,out,n=60):
    antes=set(bpy.data.objects);cam_celda(w,h,px,py);f();bpy.context.view_layer.update();im=pasar(foto('/tmp/c.png'),None,n);im.save(out)
    for o in set(bpy.data.objects)-antes:bpy.data.objects.remove(o)
_b_=__import__('base')._b
for kg in(10,):una(lambda:balon(0,0,0,kg),24,40,12,34,f'b{kg}.png',24)
def camion():
    W=M('#F1F3F8',.4);P=M('#7A33C4',.4);K=M('#23273C',.5);V=M('#8FE3F0',.15);Y=M('#FFD84A',.4)
    rcaja(0,.05,.3,3.5,1.45,.14,.1,K,.03)
    for x in(.62,2.75):
        for y in(.1,1.5):
            o=cil(x,y,.0,.31,.2,K,.03,24);o.rotation_euler[0]=math.pi/2;o.location=(x,-y,.31);o=cil(x,y,0,.15,.22,W,.02,16);o.rotation_euler[0]=math.pi/2;o.location=(x,-y,.31)
    rcaja(0,0,.42,2.2,1.55,.12,.1,W,.03)
    for i in range(4):
        for j in range(3):balon(.3+i*.52,.3+j*.48,.54,10)
    for y in(.02,1.5):
        for z in(.72,.95):caja(.03,y,z,2.15,.04,.05,Y,.01)
        for x in(.03,.75,1.45,2.13):caja(x,y,.5,.05,.05,.5,Y,.01)
    caja(.0,.03,.72,.04,1.5,.05,Y,.01);caja(.0,.03,.95,.04,1.5,.05,Y,.01)
    rcaja(2.25,.0,.4,1.3,1.55,.62,.22,P,.06);rcaja(2.28,.05,.98,1.05,1.45,.72,.2,W,.09);rcaja(2.42,1.46,1.08,.62,.06,.46,.03,V,.02);caja(3.26,.2,1.08,.09,1.15,.46,V,.03)
    for y in(.14,1.16):caja(3.52,y,.62,.05,.26,.14,M('#FFF3B0',.3),.02)
    caja(3.52,.5,.5,.04,.56,.1,W,.01);l=obj(llama_me(.4),M('#FFFFFF',.5));l.location=(2.9,-1.57,.74);l.rotation_euler[2]=-math.pi/2
una(camion,170,150,60,72,'camion.png',90)
def moto():
    R=M('#E5483B',.35);B=M('#2A5FC4',.4);K=M('#23273C',.5);W=M('#F1F3F8',.4);V=M('#BFEDF2',.12,alfa=.5);Y=M('#FFD33D',.4)
    for x,y in((.42,.02),(.42,1.12),(2.25,.57)):
        o=cil(x,y,0,.27,.16,K,.03,24);o.rotation_euler[0]=math.pi/2;o.location=(x,-(y+.08),.27);o=cil(x,y,0,.12,.18,W,.02,14);o.rotation_euler[0]=math.pi/2;o.location=(x,-(y+.08),.27)
    rcaja(0,0,.32,1.55,1.32,.42,.14,R,.05);rcaja(.02,.04,.42,.1,1.24,.8,.04,R,.03);caja(.05,1.3,.42,1.3,.03,.1,Y,.01)
    rcaja(.15,.12,.72,.5,1.08,.14,.08,K,.03);rcaja(.1,.12,.8,.14,1.08,.45,.05,K,.03)
    rcaja(-.05,-.04,1.42,1.95,1.4,.12,.18,B,.05);caja(-.02,1.33,1.38,1.85,.03,.08,Y,.01)
    for x,y in((.04,.02),(.04,1.24),(1.45,.02),(1.45,1.24)):caja(x,y,.7,.05,.05,.75,W,.01)
    caja(1.5,.1,.74,.03,1.12,.62,V,0)
    rcaja(1.55,.45,.42,.75,.4,.3,.12,R,.05);rcaja(1.6,.48,.72,.45,.34,.1,.08,K,.03);cil(2.2,.65,.55,.05,.42,W,.01,10);caja(2.1,.3,.95,.05,.72,.05,K,.01);esf(2.36,.65,.78,.09,.11,.11,M('#FFF3B0',.3),14)
    # chofer
    esf(1.75,.65,1.02,.17,.2,.26,M('#2FA36B',.8));esf(1.78,.65,1.4,.2,.21,.2,M('#D9A07A',.8));esf(1.75,.65,1.48,.22,.23,.17,M('#FFD33D',.5));l=obj(llama_me(.3),M('#FFFFFF',.5));l.location=(.75,-1.335,.52);l.rotation_euler[2]=-math.pi/2
una(moto,120,112,42,62,'moto.png',80)
