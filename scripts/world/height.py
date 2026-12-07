"""Bake Mapzen/AWS Terrain Tiles (terrarium, zoom 6: SRTM, ETOPO1, GMTED and others, ~2.4 km pixels)
into 0.1-degree cells: mean height (m, sea floor negative) and relief (std dev within the cell, m).
Usage: height.py <dir of 6_x_y.png> <out.npz>"""
import sys, numpy as np
from PIL import Image
d, out = sys.argv[1], sys.argv[2]
N = 64 * 256
m = np.zeros((N, N), np.float32)
for x in range(64):
    for y in range(64):
        a = np.asarray(Image.open(f"{d}/6_{x}_{y}.png").convert("RGB")).astype(np.float32)
        m[y * 256:(y + 1) * 256, x * 256:(x + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
# sample 4x4 points inside each 0.1-degree cell, in web mercator
sub = 4
lat = 90 - (np.arange(1800 * sub) + 0.5) / (10 * sub)
lon = -180 + (np.arange(3600 * sub) + 0.5) / (10 * sub)
latc = np.clip(lat, -85.05, 85.05)
py = (1 - np.log(np.tan(np.radians(latc)) + 1 / np.cos(np.radians(latc))) / np.pi) / 2 * N
px = (lon + 180) / 360 * N
yi = np.clip(py.astype(int), 0, N - 1); xi = np.clip(px.astype(int), 0, N - 1)
s = m[yi][:, xi].reshape(1800, sub, 3600, sub)
mean = s.mean((1, 3)); std = s.std((1, 3))
np.savez_compressed(out, height=np.round(mean).astype(np.int16), relief=np.clip(np.round(std), 0, 65535).astype(np.uint16))
for name, la, lo in [("Athens", 37.98, 23.73), ("Everest", 27.99, 86.93), ("Dead Sea", 31.5, 35.5), ("Mariana", 11.35, 142.2), ("Kansas City", 39.1, -94.58), ("Cusco", -13.53, -71.97)]:
    r, c = int((90 - la) * 10), int((lo + 180) * 10)
    print(name, mean[r, c], std[r, c])
