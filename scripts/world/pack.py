"""Pack the baked grids into one file the game loads: public/world/earth.bin.gz
Format: 'STE1', u32 headerLen, JSON header {arrays: [{name, dtype, shape, offset, scale}], grids, sources}, then raw arrays (little endian).
Usage: pack.py height.npz landcover.npz power_clim.npz out.bin.gz"""
import sys, json, gzip, numpy as np
h = np.load(sys.argv[1]); lc = np.load(sys.argv[2]); cl = np.load(sys.argv[3])
arrs = []
def add(name, a, scale=1, grid="fine"):
    arrs.append((name, np.ascontiguousarray(a), scale, grid))
add("height", h["height"].astype("<i2"))
add("relief", np.clip(h["relief"] // 4, 0, 255).astype(np.uint8), 4)
for k in ["cls", "tree", "water", "bare", "snow", "crop", "built"]: add(k, lc[k].astype(np.uint8))
# climate: months 1..12 only, rows from 90N down so it matches the fine grid's order
flip = lambda a: a[:12, ::-1, :]
add("t2m", np.round(flip(cl["T2M"]) * 10).astype("<i2"), 0.1, "clim")
add("tmax", np.round(flip(cl["T2M_MAX"]) * 10).astype("<i2"), 0.1, "clim")
add("tmin", np.round(flip(cl["T2M_MIN"]) * 10).astype("<i2"), 0.1, "clim")
add("prec", np.clip(np.round(flip(cl["PRECTOTCORR"]) * 100), 0, 65535).astype("<u2"), 0.01, "clim")
add("rh", np.clip(np.round(flip(cl["RH2M"])), 0, 100).astype(np.uint8), 1, "clim")
add("wind", np.clip(np.round(flip(cl["WS10M"]) * 10), 0, 255).astype(np.uint8), 0.1, "clim")
add("frost", np.clip(np.round(flip(cl["FROST_DAYS"])), 0, 31).astype(np.uint8), 1, "clim")
add("snowdp", np.clip(np.round(np.nan_to_num(flip(cl["SNODP"]))), 0, 65535).astype("<u2"), 1, "clim")
# mean land height of each climate point's cell (0.5 x 0.625 degrees, sea counted as 0), so the game can
# correct temperatures to the real height of a spot with the standard lapse rate
hh = np.maximum(h["height"].astype(np.float32), 0)
pad = np.concatenate([hh[:, -3:], hh, hh[:, :3]], 1)  # wrap east-west
ce = np.zeros((361, 576), np.float32)
for r in range(361):
    lat = 90 - r * 0.5; r0 = int(max(0, (90 - (lat + 0.25)) * 10)); r1 = int(min(1800, (90 - (lat - 0.25)) * 10))
    if r1 <= r0: r1 = r0 + 1
    rows = pad[r0:r1]
    for c in range(576):
        lon = -180 + c * 0.625; c0 = int((lon - 0.3125 + 180) * 10) + 3; c1 = int((lon + 0.3125 + 180) * 10) + 3
        ce[r, c] = rows[:, c0:c1].mean()
add("celev", np.round(ce).astype("<i2"), 1, "clim")
header = {"grids": {"fine": {"rows": 1800, "cols": 3600, "lat0": 90, "lon0": -180, "step": 0.1, "note": "cell centres at lat0 - (r+0.5)*step, lon0 + (c+0.5)*step"},
                    "clim": {"rows": 361, "cols": 576, "lat0": 90, "lon0": -180, "dlat": 0.5, "dlon": 0.625, "note": "points at lat0 - r*dlat, lon0 + c*dlon; 12 months first"}},
          "sources": ["Height: AWS Terrain Tiles (Mapzen terrarium; SRTM, ETOPO1, GMTED2010 and others)", "Land cover: ESA WorldCover 2021 v200, CC BY 4.0", "Climate: NASA POWER (MERRA-2) 2001-2020 monthly climatology", "Rivers and lakes: OpenStreetMap contributors (ODbL), via geo-maps"],
          "arrays": []}
off = 0
for name, a, scale, grid in arrs:
    header["arrays"].append({"name": name, "dtype": a.dtype.str, "shape": list(a.shape), "offset": off, "scale": scale, "grid": grid})
    off += a.nbytes
    off += (-off) % 4
hj = json.dumps(header).encode(); hj += b" " * ((-len(hj)) % 4)
with gzip.open(sys.argv[4], "wb", compresslevel=9) as f:
    f.write(b"STE1" + np.uint32(len(hj)).tobytes() + hj)
    pos = 0
    for name, a, scale, grid in arrs:
        f.write(a.tobytes()); pos += a.nbytes
        pad = (-pos) % 4; f.write(b"\0" * pad); pos += pad
print("raw", off)
