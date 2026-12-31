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
bpy.ops.export_scene.gltf(filepath=str(out/"orbit.glb"),export_format="GLB",export_yup=True,export_texcoords=True,export_normals=True)
