"""Transparent walk cycle for the map. Render from kitten.blend, never save the rig."""
from mathutils import Vector
from pathlib import Path
import bpy
import sys

out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
rig = bpy.data.objects['CatRig']
rig.animation_data_clear()
anim = rig.animation_data_create()
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.use_persistent_data = True
scene.render.film_transparent = True
scene.render.resolution_percentage = 100
scene.render.resolution_x = scene.render.resolution_y = 160
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Morning')
scene.world.color = (.57,.51,.47)

def aim(o, at):
    o.rotation_euler = (Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()

for pos,color,power,size in [((-3,-4,4),(1,.83,.68),425,4),
                            ((3,-2,2),(.72,.86,1),220,3),
                            ((1,1.5,2.4),(1,.76,.44),360,2)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.size=size
    lamp.data.color=color
    aim(lamp,(0,0,.25))

bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=2.44
for clip, count, pos in [('Walk',12,(-4.65,-3.6,2.15)),('Idle',1,(0,-6,2.15))]:
    anim.action=bpy.data.actions[clip]
    anim.action_slot=anim.action.slots[0]
    cam.location=pos
    aim(cam,(0,0,.02))
    for i in range(count):
        scene.frame_set(1+i*2)
        scene.render.filepath=str(out/(clip.lower()+'%02d.png'%i))
        bpy.ops.render.render(write_still=True)
