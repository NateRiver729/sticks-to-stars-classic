"""Bake ESA WorldCover 2021 (10 m, CC-BY 4.0) into 0.1-degree cells: dominant class plus tree, water,
built and bare fractions. Reads only each tile's smallest overview over HTTP range requests.
Output: landcover.npz with arrays (1800 rows from 90N, 3600 cols from 180W)."""
import re, sys, urllib.request, numpy as np, rasterio
from rasterio.enums import Resampling
from multiprocessing import Pool
B = "https://esa-worldcover.s3.amazonaws.com"
CLASSES = [10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100]  # tree shrub grass crop built bare snow water wetland mangrove moss

def keys():
    out, token = [], None
    while True:
        u = f"{B}/?list-type=2&prefix=v200/2021/map/" + (f"&continuation-token={urllib.parse.quote(token)}" if token else "")
        d = urllib.request.urlopen(u).read().decode()
        out += re.findall(r"<Key>([^<]*_Map\.tif)</Key>", d)
        m = re.search(r"<NextContinuationToken>([^<]*)<", d)
        if not m: return out
        token = m.group(1)

def one(key):
    m = re.search(r"_([NS])(\d\d)([EW])(\d\d\d)_Map", key)
    lat = int(m.group(2)) * (1 if m.group(1) == "N" else -1)
    lon = int(m.group(4)) * (1 if m.group(3) == "E" else -1)
    for attempt in range(3):
        try:
            with rasterio.open(f"{B}/{key}") as r:
                a = r.read(1, out_shape=(600, 600), resampling=Resampling.nearest)
            break
        except Exception as e:
            if attempt == 2: print("fail", key, e, file=sys.stderr); return None
    blk = a.reshape(30, 20, 30, 20).transpose(0, 2, 1, 3).reshape(30, 30, 400)
    counts = np.stack([(blk == c).sum(-1) for c in CLASSES], -1)  # 30x30x11
    return lat, lon, counts.astype(np.uint16)

if __name__ == "__main__":
    import urllib.parse
    ks = keys(); print(len(ks), "tiles", flush=True)
    cls = np.zeros((1800, 3600), np.uint8)      # index into CLASSES + 1, 0 = no data (open sea)
    frac = np.zeros((1800, 3600, 11), np.uint16)
    with Pool(48) as p:
        for i, res in enumerate(p.imap_unordered(one, ks)):
            if res is None: continue
            lat, lon, c = res
            r0 = int(round((90 - (lat + 3)) * 10)); c0 = int(round((lon + 180) * 10))
            frac[r0:r0 + 30, c0:c0 + 30] = c
            if i % 200 == 0: print(i, flush=True)
    tot = frac.sum(-1)
    cls = np.where(tot > 0, frac.argmax(-1) + 1, 0).astype(np.uint8)
    pct = lambda k: np.where(tot > 0, frac[..., k] * 100 // np.maximum(tot, 1), 0).astype(np.uint8)
    np.savez_compressed(sys.argv[1] if len(sys.argv) > 1 else "landcover.npz", cls=cls, tree=pct(0), water=pct(7), built=pct(4), bare=pct(5), crop=pct(3), snow=pct(6), classes=np.array(CLASSES))
