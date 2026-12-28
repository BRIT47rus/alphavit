"""blender -b --factory-startup --disable-autoexec ../catroom3d/blender/kitten.blend --python scripts/render-story-cat.py"""
import bpy
from pathlib import Path
from mathutils import Vector, Matrix
from math import pi,cos,sin
out=Path(__file__).resolve().parents[1]/'src/assets/logogames/story'
out.mkdir(exist_ok=True)
sc=bpy.context.scene
rig=bpy.data.objects['CatRig']
rig.animation_data_clear()
for bone in rig.pose.bones: bone.matrix_basis.identity()
mesh=bpy.data.objects['CatMesh']
keys=mesh.data.shape_keys
keys.animation_data_clear()
for k in keys.key_blocks[1:]: k.value=0
sc.render.engine='CYCLES'
sc.cycles.samples=10
sc.cycles.max_bounces=3
sc.cycles.use_denoising=True
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=320
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=94
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Studio')
sc.world.color=(.57,.51,.47)
def aim(o,at):
    o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(.132,-6,1.35))
cam=sc.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=2.06
aim(cam,(.132,-.22,.128))
for pos,color,power,size in [((-3,-4,4),(1,.83,.68),425,4),((3,-2,2),(.72,.86,1),220,3),((1,1.5,2.4),(1,.76,.44),360,2)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.size=size
    lamp.data.color=color
    aim(lamp,(0,0,.25))
def render(name):
    sc.render.filepath=str(out/(name+'.webp'))
    bpy.ops.render.render(write_still=True)
keys.key_blocks['Smile'].value=.32
render('guide')
