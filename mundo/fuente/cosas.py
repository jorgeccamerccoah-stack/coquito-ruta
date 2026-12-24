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
