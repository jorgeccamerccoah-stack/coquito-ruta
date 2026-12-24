import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont
random.seed(4)
TW,TH=32,16; GX,GY=23,19; OX,OY=644,300; WW,WH=1416,1052; PPU=TW*math.sqrt(2); D=2
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'; S.cycles.device='CPU'; S.render.threads_mode='AUTO'
S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.max_bounces=5; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False
S.render.film_transparent=True; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
def lin(h):
    h=h.lstrip('#'); f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
MT={}; EM=[]
def M(c,r=.45,metal=0,e=None,alfa=1,key=None):
    k=key or (c,r,metal,e,alfa)
    if k in MT:return MT[k]
    m=bpy.data.materials.new(str(k)); 
    if not m.node_tree: m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(c); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    if alfa<1:b.inputs['Alpha'].default_value=alfa
    if e: b.inputs['Emission Color'].default_value=lin(c); EM.append((b,e)); b.inputs['Emission Strength'].default_value=e[0]
    MT[k]=m; return m
def tex(img,e,r=.25):
    im=bpy.data.images.load(img); m=bpy.data.materials.new(img)
    if not m.node_tree: m.use_nodes=True
    nt=m.node_tree;b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');t=nt.nodes.new('ShaderNodeTexImage');t.image=im
    nt.links.new(t.outputs['Color'],b.inputs['Base Color']);nt.links.new(t.outputs['Color'],b.inputs['Emission Color']);b.inputs['Roughness'].default_value=r;EM.append((b,e));return m
def obj(me,mat,par=None,suave=False):
    o=bpy.data.objects.new('o',me); S.collection.objects.link(o)
    if mat: me.materials.clear(); me.materials.append(mat)
    if suave:
        for p in me.polygons:p.use_smooth=True
    if par:o.parent=par
    return o
def bisel(o,w,s=3,ang=40):
    if w>0:
        m=o.modifiers.new('b','BEVEL');m.width=w;m.segments=s;m.limit_method='ANGLE';m.angle_limit=math.radians(ang)
    return o
# coordenadas de casillas: x hacia abajo-derecha, y hacia abajo-izquierda
def prisma(P,z0,z1,mat,b=.03,s=3,suave=True):
    bm=bmesh.new(); vs=[bm.verts.new((x,-y,z0)) for x,y in P]; f=bm.faces.new(vs); r=bmesh.ops.extrude_face_region(bm,geom=[f])
    for v in [g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]: v.co.z=z1
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    o=obj(me,mat); 
    if suave:
        for p in me.polygons:p.use_smooth=len(p.vertices)==4
    return bisel(o,b,s)
def caja(x,y,z,w,d,h,mat,b=.03,s=3): return prisma([(x,y),(x+w,y),(x+w,y+d),(x,y+d)],z,z+h,mat,b,s,False)
def redondo(P,R,n=10):
    out=[]; N=len(P); R=R if isinstance(R,(list,tuple)) else [R]*N
    for i in range(N):
        p,a,b=Vector(P[i]),Vector(P[i-1]),Vector(P[(i+1)%N]); r=R[i]
        if r<=0: out.append(tuple(p)); continue
        u=(a-p).normalized(); v=(b-p).normalized(); A=p+u*r; B=p+v*r
        for k in range(n+1):
            t=k/n*math.pi/2; c=p+u*r+v*r; out.append(tuple(c-v*r*math.cos(t)*1 - u*r*math.sin(t) if False else c - v*r*math.cos(t) - u*r*math.sin(t)))
    # quitar repetidos
    q=[out[0]]
    for z in out[1:]:
        if (Vector(z)-Vector(q[-1])).length>1e-4:q.append(z)
    return q
def rcaja(x,y,z,w,d,h,r,mat,b=.04): return prisma(redondo([(x,y),(x+w,y),(x+w,y+d),(x,y+d)],r),z,z+h,mat,b)
def cil(x,y,z,r,h,mat,b=.02,n=32,r2=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h); me=bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free()
    for p in me.polygons:p.use_smooth=len(p.vertices)==4
    o=obj(me,mat); o.location=(x,-y,z+h/2); return bisel(o,b,2,50)
def esf(x,y,z,rx,ry,rz,mat,n=24):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=n//2+2,radius=1); me=bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free()
    o=obj(me,mat,suave=True); o.location=(x,-y,z); o.scale=(rx,ry,rz); return o
def torno(perfil,mat,n=36):
    bm=bmesh.new(); an=[]
    for r,z in perfil: an.append([bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)] if r>0 else [bm.verts.new((0,0,z))])
    for a,b in zip(an,an[1:]):
        for i in range(n):
            j=(i+1)%n
            if len(a)==1: bm.faces.new((a[0],b[j],b[i]))
            elif len(b)==1: bm.faces.new((a[i],a[j],b[0]))
            else: bm.faces.new((a[i],a[j],b[j],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); return me
def cuadro(x,y,z,w,h,mat,eje='y'):
    """panel con textura: eje 'y' = pared que mira a +y; 'x' = pared que mira a +x (izquierda de la imagen = y mayor)"""
    P=[(x,-y,z),(x+w,-y,z),(x+w,-y,z+h),(x,-y,z+h)] if eje=='y' else [(x,-(y+w),z),(x,-y,z),(x,-y,z+h),(x,-(y+w),z+h)]
    me=bpy.data.meshes.new('q'); me.from_pydata(P,[],[(0,1,2,3)]); uv=me.uv_layers.new()
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
    return obj(me,mat)
# ---- balón de gas: 5, 10 y 45 kg, morado, con cuello, válvula dorada y llama
MOR='#7A28C4'
_b={}
def llama_me(s):
    P=[(0,-.5),(.24,-.42),(.36,-.18),(.33,.06),(.17,.3),(.02,.56),(-.03,.36),(-.2,.17),(-.35,-.06),(-.34,-.28),(-.2,-.45)]
    Q=[(.02,-.4),(.13,-.32),(.16,-.17),(.08,-.02),(-.0,.12),(-.08,-.0),(-.15,-.17),(-.1,-.33)]
    bm=bmesh.new(); a=[bm.verts.new((0,x*s,y*s)) for x,y in P]; b=[bm.verts.new((0,x*s,y*s)) for x,y in Q]
    e=[bm.edges.new((v[i],v[(i+1)%len(v)])) for v in(a,b) for i in range(len(v))]; bmesh.ops.triangle_fill(bm,edges=e,use_beauty=True,use_dissolve=False)
    me=bpy.data.meshes.new('l'); bm.to_mesh(me); bm.free(); return me
def balon(x,y,z,kg,giro=0,color=MOR):
    r,h,cu={5:(.2,.44,.17),10:(.23,.62,.2),45:(.27,1.42,.24)}[kg]; key=(kg,color)
    if key not in _b:
        m=M(color,.28); pf=[(0,.03),(r*.8,.03),(r*.93,.07),(r,.16),(r,h*.5-.008),(r*1.015,h*.5),(r,h*.5+.008),(r,h-.16),(r*.95,h-.08),(r*.8,h-.02),(r*.5,h+.02),(0,h+.03)]
        cu2=[]; n=40; ab=math.radians(52); ri,re=r*.62,r*.7
        bm=bmesh.new(); an=[]
        for i in range(n+1):
            t=ab+(2*math.pi-2*ab)*i/n; hz=cu*(1 if .12<i/n<.88 else .72+.28*min(1,min(i/n,1-i/n)/.12)); c,s=math.cos(t),math.sin(t)
            an.append([bm.verts.new(p) for p in((ri*c,ri*s,h-.03),(re*c,re*s,h-.03),(re*c,re*s,h+hz),(ri*c,ri*s,h+hz))])
        for a,b in zip(an,an[1:]):
            for k in range(4): bm.faces.new((a[k],a[(k+1)%4],b[(k+1)%4],b[k]))
        bm.faces.new(an[0]); bm.faces.new(an[-1][::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); cm=bpy.data.meshes.new('cu'); bm.to_mesh(cm); bm.free()
        for p in cm.polygons:p.use_smooth=True
        _b[key]=(torno(pf,m),cm,torno([(r*.72,0),(r*.86,0),(r*.86,.07),(r*.72,.07)],M(color,.4)),llama_me(r*.95),m)
    cp,cm,an,ll,m=_b[key]; e=bpy.data.objects.new('B',None); S.collection.objects.link(e)
    for me,mat in((cp,m),(cm,m),(an,M(color,.4))): o=obj(me,None,e,me is not cm); o.data.materials.clear() if not o.data.materials else None; o.data.materials.append(mat) if not o.data.materials else None; me is cm and bisel(o,.012,2)
    l=obj(ll,None,e); 
    if not ll.materials: ll.materials.append(M('#FFFFFF',.5,e=(.25,.5)))
    l.location=(r+.012,0,h*.62 if kg<45 else h*.7)
    v=cil(0,0,h,.035,.1,M('#E0A82E',.25,.9),.008,12); v.parent=e; w=cil(0,0,h+.09,.055,.035,M('#F2C04A',.25,.9),.008,12); w.parent=e
    e.location=(x,-y,z); e.rotation_euler[2]=math.radians(-45+giro); return e
def mata(x,y,z,rx,ry,rz,n=60,cs=('#5C8F3A','#79AE4A','#3F6E2E','#9CC65A'),t=.11):
    """follaje: muchos copos chicos, como en las maquetas"""
    for ci,c in enumerate(cs):
        bm=bmesh.new()
        for i in range(max(1,n//len(cs))):
            u=random.uniform(-.35,1); a=random.uniform(0,2*math.pi); k=math.sqrt(max(0,1-u*u)); q=random.uniform(.55,1)
            p=Vector((rx*k*math.cos(a)*q,ry*k*math.sin(a)*q,rz*u*q)); s=t*random.uniform(.6,1.25)
            bmesh.ops.create_icosphere(bm,subdivisions=1,radius=s,matrix=Matrix.Translation(p)@Matrix.Rotation(random.random()*6,4,'X')@Matrix.Rotation(random.random()*6,4,'Z')@Matrix.Diagonal((1,.8,.62,1)))
        me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o=obj(me,M(c,.7)); o.location=(x,-y,z)
def camara(cx,cy,w,h,d=D):
    """encuadre: (cx,cy) punto de la imagen lógica al centro; w,h en puntos lógicos"""
    a=(cx-OX)/TW; b=(cy-OY)/TH; x,y=(a+b)/2,(b-a)/2
    ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=max(w,h)/PPU; ca.clip_end=200; o=bpy.data.objects.new('c',ca); S.collection.objects.link(o)
    dr=Vector((math.sin(math.radians(60))*math.cos(math.radians(45)),-math.sin(math.radians(60))*math.sin(math.radians(45)),math.cos(math.radians(60))))
    o.location=Vector((x,-y,0))+dr*60; o.rotation_euler=(math.radians(60),0,math.radians(45)); S.camera=o; S.render.resolution_x=round(w*d); S.render.resolution_y=round(h*d); S.render.resolution_percentage=100
LZ=[]
def luz(t,loc,e,c='#ffffff',s=1,rot=None):
    l=bpy.data.lights.new('l',t); l.energy=e; l.color=lin(c)[:3]
    if t=='SUN':l.angle=math.radians(s)
    elif t=='AREA':l.size=s
    else:l.shadow_soft_size=s
    o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=(loc[0],-loc[1],loc[2]) 
    if rot:o.rotation_euler=[math.radians(v) for v in rot]
    LZ.append(o); return o
def mundo(c,e):
    w=bpy.data.worlds.new('w'); S.world=w
    if not w.node_tree: w.use_nodes=True
    b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=lin(c); b.inputs[1].default_value=e
def modo(noche):
    for o in LZ: bpy.data.objects.remove(o)
    LZ.clear()
    for b,e in EM:b.inputs['Emission Strength'].default_value=e[1 if noche else 0]
    if noche:
        mundo('#343A7A',.8); luz('SUN',(0,0,20),.55,'#8FA0FF',12,(48,8,100))
    else:
        mundo('#DCE8F8',.62); luz('SUN',(0,0,20),2.7,'#FFF0DC',9,(46,6,82))
