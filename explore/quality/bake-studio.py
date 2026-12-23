"""Original studio lighting. Run offline with NumPy and Pillow to rebuild the lookup."""
from pathlib import Path
import numpy as np
from PIL import Image

# View-space normal disk, with the rim extended one texel for linear sampling.
y, x = (np.indices((256, 256)) + .5) / 128 - 1
r = np.maximum(1, np.hypot(x, y))
x, y = x/r, y/r
z = np.sqrt(np.maximum(0, 1-x*x-y*y))
a, b, c = 2*x*z, 2*y*z, 2*z*z-1
rgb = ((.5+.5*b)**3)[..., None]*[.48,.68,1.] + [.035,.05,.075]

def panel(axis, width, height, intensity):
    # Rectangular soft boxes facing the subject, with feathered barn doors.
    w = np.array(axis)/np.linalg.norm(axis)
    u = np.cross([0,1,0],w)
    u /= np.linalg.norm(u)
    v = np.cross(w,u)
    def dot(t):
        return t[0]*a+t[1]*b+t[2]*c
    d = np.maximum(.001,dot(w))
    mask = np.clip((1.12-np.maximum(abs(dot(u))/width,abs(dot(v))/height)/d)*4,0,1)
    rgb[:] += (mask*mask*(3-2*mask)*(dot(w)>0))[...,None]*intensity

panel([-.6,.95,.4], .83,.28,[12,10,8])
panel([-.8,.8,.5], .8,.6,[1.4,1.2,.95])
panel([.95,.16,-.25], .15,1.6,[2,4,7])
panel([-.7,-.18,-.65], .18,1.1,[5,3,1.8])
panel([.3,-.8,.1], .96,.08,[.45,.84,1.4])
panel([.15,.8,-1], 2,.15,[5,7,9])
# Square-root encoding with 16x headroom. Alpha carries independent stone grain.
grain = np.random.default_rng(13).normal(127,42,x.shape)
rgba = np.dstack([np.sqrt(rgb)*63.75,grain])
Image.fromarray(np.uint8(np.clip(rgba,0,255))).save(Path(__file__).parents[1]/'studio/softbox.png')
