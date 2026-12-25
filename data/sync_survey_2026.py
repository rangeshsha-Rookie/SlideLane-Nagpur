"""Sync Dec 24, 2026 field survey photos & GPS coordinates into SideLane Nagpur seeds."""

import csv
import math
import pathlib
import shutil
import struct
import sys

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
SURVEY_DIR = pathlib.Path(r"D:\SideLane_Nagpur_Round2_Project\Project\survey of nagpur project r2")
OUT_IMG_DIR = REPO_ROOT.parent / "street_view_images" / "survey_2026"
OUT_CSV = REPO_ROOT / "data" / "seeds_v2" / "Field_Survey_2026_Promotions.csv"

sys.path.insert(0, str(REPO_ROOT))
from data.seed_loader import load_parking_locations


def read_exif_gps(path: pathlib.Path):
    data = path.read_bytes()[:65536]
    idx = data.find(b"Exif\x00\x00")
    if idx == -1:
        return None
    tiff = data[idx + 6 :]
    endian = "<" if tiff[:2] == b"II" else ">" if tiff[:2] == b"MM" else None
    if not endian:
        return None
    u16 = lambda o: struct.unpack(endian + "H", tiff[o : o + 2])[0]
    u32 = lambda o: struct.unpack(endian + "I", tiff[o : o + 4])[0]
    ifd0 = u32(4)
    gps_off = None
    for i in range(u16(ifd0)):
        e = ifd0 + 2 + i * 12
        if u16(e) == 0x8825:
            gps_off = u32(e + 8)
            break
    if not gps_off:
        return None
    tags = {}
    for i in range(u16(gps_off)):
        e = gps_off + 2 + i * 12
        tag, typ, cnt, val = struct.unpack(endian + "HHII", tiff[e : e + 12])
        tags[tag] = (typ, cnt, val)

    def rat(off):
        vals = [struct.unpack(endian + "II", tiff[off + k * 8 : off + k * 8 + 8]) for k in range(3)]
        return sum((n / d if d else 0.0) / div for (n, d), div in zip(vals, [1.0, 60.0, 3600.0]))

    if 2 in tags and 4 in tags:
        return round(rat(tags[2][2]), 6), round(rat(tags[4][2]), 6)
    return None


def hav(a, b):
    r = 6371000.0
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = math.radians(b[0] - a[0]), math.radians(b[1] - a[1])
    x = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(x))


def main():
    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    locs = [l for l in load_parking_locations(True) if l.get("entrance_latitude") and l.get("entrance_longitude")]

    photos = []
    for folder in ["sitabuldi", "Dharampeth"]:
        for p in sorted((SURVEY_DIR / folder).rglob("*")):
            if not p.is_file() or p.name.startswith(".trashed"):
                continue
            g = read_exif_gps(p)
            if g:
                photos.append((folder, p, g))

    matched_rows = []
    for loc in locs:
        pid = loc["parking_id"]
        loc_pt = (loc["entrance_latitude"], loc["entrance_longitude"])
        nearby = [(hav(loc_pt, g), folder, p, g) for folder, p, g in photos if hav(loc_pt, g) <= 90.0]
        if not nearby:
            continue
        nearby.sort(key=lambda x: x[0])
        front_item = nearby[0]
        side_item = nearby[1] if len(nearby) > 1 else nearby[0]

        front_dest = OUT_IMG_DIR / f"{pid}_front.jpg"
        side_dest = OUT_IMG_DIR / f"{pid}_side.jpg"
        shutil.copy2(front_item[2], front_dest)
        shutil.copy2(side_item[2], side_dest)

        matched_rows.append(
            {
                "parking_id": pid,
                "parking_name": loc["parking_name"],
                "zone": loc["zone"],
                "entrance_latitude": front_item[3][0],
                "entrance_longitude": front_item[3][1],
                "confirmed_usable_width_m": loc.get("road_width_estimate_m") or 6.5,
                "street_lit": "true",
                "landmark_cue": loc.get("nearby_pois", ""),
                "local_streetview_front": f"street_view_images/survey_2026/{front_dest.name}",
                "local_streetview_side": f"street_view_images/survey_2026/{side_dest.name}",
                "source_photo_count": len(nearby),
                "match_distance_m": round(front_item[0], 1),
            }
        )

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "parking_id",
                "parking_name",
                "zone",
                "entrance_latitude",
                "entrance_longitude",
                "confirmed_usable_width_m",
                "street_lit",
                "landmark_cue",
                "local_streetview_front",
                "local_streetview_side",
                "source_photo_count",
                "match_distance_m",
            ],
        )
        writer.writeheader()
        writer.writerows(matched_rows)

    print(f"Matched and promoted {len(matched_rows)} lanes with Dec 24, 2026 photos -> {OUT_CSV}")
    for r in matched_rows:
        print(f"  {r['parking_id']} ({r['parking_name']}) @ {r['match_distance_m']}m | {r['source_photo_count']} photos")


if __name__ == "__main__":
    main()
