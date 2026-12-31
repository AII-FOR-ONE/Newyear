"""Blender 4.3+ • blender -b -t 2 -P art/build.py"""
from pathlib import Path
from math import pi, sin, cos
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / "dist/assets"
# Globe in y-up glTF. UV longitude seam is on the back meridian.
bpy.ops.mesh.primitive_uv_sphere_add(segments=112, ring_count=64, radius=1)
earth = bpy.context.object
earth.name = "Earth"
bpy.ops.object.shade_smooth()
def mesh(name, verts, faces, smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces)
    m.update()
    ob=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(ob)
    for p in m.polygons: p.use_smooth=smooth
    return ob
# Stationery in local x,z. Vertex grid provides enough subdivisions for two
# travelling waves and a bend following the leading edge in the flight shader.
nx,ny=32,38
verts=[(x/nx-.5,0,(y/ny-.5)*1.17) for y in range(ny+1) for x in range(nx+1)]
quads=[(i,i+1,i+nx+2,i+nx+1) for i in range((nx+1)*ny) if i%(nx+1)<nx]
sheet=mesh("Page",verts,quads)
uv=sheet.data.uv_layers.new()
for loop in sheet.data.loops:
    v=verts[loop.vertex_index]
    uv.data[loop.index].uv=(v[0]+.5,v[2]/1.17+.5)
# Black lacquer pen with turned grip, inset gold bands and tapered nib
def lathe(name,profile):
    vs=[(r*cos(2*pi*i/32),r*sin(2*pi*i/32),z) for z,r in profile for i in range(32)]
    fs=[(i+j,i+(j+1)%32,i+(j+1)%32+32,i+j+32) for i in range(0,len(vs)-32,32) for j in range(32)]
    mesh(name,vs,fs)
lathe("Pen",[(.075,.021),(.083,.025),(.12,.021),(.18,.024),(.205,.029),(.23,.028),(.76,.025),(.82,.012),(.825,0)])
lathe("Gold",[(.071,.022),(.078,.026),(.085,.025),(.085,.002),(.185,.002),(.185,.028),(.19,.029),(.19,.002),(.199,.002),(.199,.031),(.216,.031),(.216,.002),(.731,.002),(.731,.026),(.743,.026),(.743,.001)])
lathe("Nib",[(0,.0018),(.01,.003),(.052,.019),(.066,.02),(.075,.018)])
# The MPFB files are CC0 core assets. Nothing is fetched by a visitor.
import sys,os
sys.path.insert(0,str(Path(__file__).parent))
os.chdir(os.environ.get('CAST_PATH','/tmp/cast'))
from cast import P,F,j,np,json
weights=json.load(open("weights.mixamo.json"))['weights']
def model(name,pts,faces):
    pts=np.asarray(pts); faces=np.asarray(faces)
    keep,idx=np.unique(faces.ravel(),return_inverse=True)
    pts=pts[keep]
    return mesh(name,[(a,-c,b) for a,b,c in pts.tolist()],idx.reshape(faces.shape).tolist())
def unit(v):return v/np.linalg.norm(v)
def basis(a,b):
    n=unit(np.cross(a,b))
    return np.column_stack([unit(a),np.cross(n,unit(a)),n])
def align(a,b):
    a,b=unit(a),unit(b)
    x,y,z=np.cross(a,b);K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
    return np.eye(3)+K+K@K/(1+np.dot(a,b)+.00001)
w=j('hand')
body=np.asarray(F['body'])
centers=P[body].mean(1)
hand=body[(centers[:,0]<-.385)&(centers[:,2]>.150)&(centers[:,1]<.21)]
# Orient the palm and fit three articulated phalanges per digit to the nib.
orig=[[j('finger-%d-%d'%(a,b)) for b in range(1,5)] for a in range(1,6)]
def pose(name,anchors,goals):
    R=basis(anchors[0],anchors[1])@basis(orig[1][0]-w,orig[4][0]-w).T
    palm=(P-w)@R.T
    Q=palm.copy()
    for finger,k in enumerate(('Thumb','Index','Middle','Ring','Pinky')):
        start=orig[finger]
        h=R@(start[0]-w)
        for b in range(3):
            a=start[b];v=R@(start[b+1]-a); end=np.array(goals[finger][b])*.001
            rot=align(v,end-h)@R
            vals=np.array(weights['mixamorig:RightHand'+k+str(b+1)])
            ix=vals[:,0].astype(int)
            Q[ix]+=((P[ix]-a)@rot.T+h-palm[ix])*vals[:,1,None]
            h=end
    model(name,Q,hand[Q[hand].mean(1)[:,2]<.022])
# nib at (-.123,-.046,-.078) from wrist
pose('Grip',[[-.097,.024,-.063],[-.054,-.044,-.061]],[
[[-67,3,-8],[-101,-9,-32],[-113,-13,-62]],
[[-106,24,-71],[-109,5,-85],[-111,-15,-79]],
[[-104,-18,-84],[-105,-35,-71],[-93,-33,-49]],
[[-86,-33,-70],[-85,-41,-48],[-67,-40,-34]],
[[-64,-41,-60],[-62,-42,-45],[-49,-38,-31]]])
# open relaxed hand with fingers along local -Z
R=basis([.036,.004,-.107],[-.045,-.01,-.088])@basis(orig[1][0]-w,orig[4][0]-w).T
Q=(P-w)@R.T
Q[:,1]*=.78
model('Palm',Q,hand[Q[hand].mean(1)[:,2]<.027])
head=body[(centers[:,1]>.525)&(abs(centers[:,0])<.152)]
model('Portrait',P-[0,.605,.01],head)
# Build short tousled hair on a scalp shell by tapering swept locks.
import random
rand=random.Random(81)
pts=[];faces=[]
def patch(rows):
    n=len(rows[0]);o=len(pts)
    for row in rows:pts.extend(row)
    for y in range(len(rows)-1):
        for x in range(n-1):
            i=o+y*n+x;faces.append([i,i+n,i+n+1,i+1])
def scalp(u,v,d=0):
    return np.array([(.087+d)*sin(u)*sin(v),.099+(.119+d)*cos(v),.009+(.11+d)*cos(u)*sin(v)])
def hairline(u):return 1.97-.71*cos(u)-.34*max(0,cos(u))**6
patch([[scalp(x*pi/24,hairline(x*pi/24)*y/14,.005) for x in range(49)] for y in range(15)])
for i in range(470):
    a=rand.random()*2*pi; b=rand.uniform(.22,.98)*hairline(a)
    rows=[];wid=rand.uniform(.036,.17); span=rand.uniform(.28,.63)
    for t in [0,.32,.69,1]:
        u=a-.32*t+.17*t*sin(a)
        v=min(b+t*span,hairline(u)+.13*t)
        rows.append([scalp(u+q*wid*(1-t*.995),v,.004+.009*sin(t*pi)+(.005 if q==0 else 0)+.003*sin(a*14)) for q in [-1,0,1]])
    patch(rows)
model('Hair',pts,faces)
# Patterned weatherproof coats. Ribbed collars, shaped shoulders and cuffs.
def tailor(name,profile,freq):
    pts=[];faces=[];N=48
    for k,(height,width,thick,offset) in enumerate(profile):
        for i in range(N):
            u=i*pi*2/N;d=1+.018*cos(freq*u+height*18)+.009*cos(15*u+height*26)
            pts.append([width*sin(u)*d,height,thick*cos(u)*d+offset])
            if k:
                a=k*N+i;b=k*N+(i+1)%N
                faces.append([a-N,b-N,b,a])
    model(name,pts,faces)
tailor('Trench',[(-.99,.25,.157,.02),(-.55,.23,.153,.012),(-.23,.218,.154,.008),(.02,.22,.142,.0),(.11,.206,.143,0),(.18,.211,.14,0),(.20,.213,.134,.001),(.29,.223,.155,.003),(.38,.236,.151,.003),(.46,.246,.124,.009),(.49,.22,.115,.01),(.51,.194,.112,.01),(.532,.127,.102,.01),(.537,.069,.073,.01)],8)
tailor('Hood',[(.428,.165,.122,.042),(.47,.177,.146,.051),(.51,.176,.136,.042),(.545,.145,.128,.04),(.57,.145,.114,.02),(.59,.13,.101,.02),(.585,.088,.081,.023),(.54,.068,.068,.01)],5)
tailor('Sleeve',[(0,.001,.001,0),(0,.046,.046,0),(.05,.046,.046,0),(.068,.054,.054,0),(.10,.054,.054,0),(.123,.049,.048,0),(.15,.061,.062,.003),(.34,.067,.068,.005),(.48,.071,.073,.005),(.50,.07,.07,.008),(.56,.078,.076,.004),(.65,.075,.078,.002),(.72,.081,.082,0),(.8,.084,.083,0),(.95,.082,.089,0),(1.04,.078,.077,0),(1.13,.061,.061,0),(1.21,.036,.036,0),(1.24,.001,.001,0)],7)
bpy.ops.export_scene.gltf(filepath=str(out/"stage.glb"),export_format="GLB",export_yup=True,export_texcoords=True,export_normals=True)
