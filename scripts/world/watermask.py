"""Bake the open water of ESA WorldCover 2021 (CC BY 4.0) at about 133 m (overview level 3 of the 10 m
map: 2250 x 2250 pixels per 3-degree tile): sea along every coast, lakes and rivers wider than ~150 m.
Run-length coded per row. Usage: watermask.py out.bin
Format: 'STM1', u32 tileCount, then tileCount x (i16 lat0, i16 lon0, u32 offset, u32 length) index,
then per tile: 2250 rows of (u16 runCount, runCount x (u16 start, u16 length)); row 0 is the north edge."""
import re, sys, struct, urllib.request, urllib.parse, numpy as np, rasterio
from multiprocessing import Pool
B = "https://esa-worldcover.s3.amazonaws.com"
N = 2250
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
    lat = int(m.group(2)) * (1 if m.group(1) == "N" else -1); lon = int(m.group(4)) * (1 if m.group(3) == "E" else -1)
    for attempt in range(4):
        try:
            with rasterio.open(f"{B}/{key}", OVERVIEW_LEVEL=3) as r: a = r.read(1)
            break
        except Exception as e:
            if attempt == 3: print("fail", key, e, file=sys.stderr, flush=True); return None
    w = (a == 80) | (a == 0)  # open water, and no-data (open sea inside the tile)
    out = bytearray()
    for row in w:
        d = np.diff(np.concatenate([[0], row.view(np.int8), [0]]))
        s = np.flatnonzero(d == 1); e = np.flatnonzero(d == -1)
        out += struct.pack("<H", len(s))
        if len(s): out += np.stack([s, e - s], 1).astype("<u2").tobytes()
    return lat, lon, bytes(out)
if __name__ == "__main__":
    ks = keys(); print(len(ks), "tiles", flush=True)
    res = []
    with Pool(48) as p:
        for i, r in enumerate(p.imap_unordered(one, ks)):
            if r: res.append(r)
            if i % 200 == 0: print(i, flush=True)
    res.sort()
    head = bytearray(b"STM1") + struct.pack("<I", len(res))
    off = 8 + 12 * len(res); body = bytearray()
    for lat, lon, b in res:
        head += struct.pack("<hhII", lat, lon, off + len(body), len(b)); body += b
    open(sys.argv[1], "wb").write(head + body)
    print("bytes", len(head) + len(body))
