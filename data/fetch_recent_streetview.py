"""Fetch 2025-2026 Google Street View outdoor imagery for lanes without Dec 2026 field photos."""

import csv
import math
import os
import pathlib
import sys
import httpx
from dotenv import load_dotenv

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
load_dotenv(REPO_ROOT / ".env")
API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()

OUT_DIR = REPO_ROOT.parent / "street_view_images" / "api_2026"
PROMO_CSV = REPO_ROOT / "data" / "seeds_v2" / "Field_Survey_2026_Promotions.csv"
OUT_CSV = REPO_ROOT / "data" / "seeds_v2" / "StreetView_2025_2026_Updates.csv"

sys.path.insert(0, str(REPO_ROOT))
from data.seed_loader import load_parking_locations


def bearing_deg(lat1: float, lon1: float, lat2: float, lon2: float) -> int:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return int((math.degrees(math.atan2(y, x)) + 360) % 360)


def main():
    if not API_KEY:
        raise RuntimeError("GOOGLE_MAPS_API_KEY missing in .env")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    field_pids = set()
    if PROMO_CSV.exists():
        with PROMO_CSV.open(encoding="utf-8-sig") as f:
            field_pids = {r["parking_id"].strip() for r in csv.DictReader(f)}

    locs = [
        l
        for l in load_parking_locations(True)
        if l.get("entrance_latitude") and l.get("entrance_longitude") and l["parking_id"] not in field_pids
    ]

    updated_rows = []
    skipped_old = 0
    skipped_no_pano = 0

    with httpx.Client(timeout=15.0) as client:
        for loc in locs:
            pid = loc["parking_id"]
            lat = float(loc["entrance_latitude"])
            lon = float(loc["entrance_longitude"])
            clat = float(loc.get("centroid_latitude") or lat)
            clon = float(loc.get("centroid_longitude") or lon)

            meta = client.get(
                "https://maps.googleapis.com/maps/api/streetview/metadata",
                params={"location": f"{lat},{lon}", "source": "outdoor", "radius": 60, "key": API_KEY},
            ).json()

            if meta.get("status") != "OK":
                skipped_no_pano += 1
                continue

            date_str = str(meta.get("date") or "")
            if not (date_str.startswith("2025-") or date_str.startswith("2026-")):
                skipped_old += 1
                continue

            pano_id = meta["pano_id"]
            pano_lat = meta["location"]["lat"]
            pano_lon = meta["location"]["lng"]
            hdg = bearing_deg(pano_lat, pano_lon, clat, clon) if (clat != lat or clon != lon) else 0

            front_path = OUT_DIR / f"{pid}_2026_front.jpg"
            side_path = OUT_DIR / f"{pid}_2026_side.jpg"

            if not front_path.exists():
                r_f = client.get(
                    "https://maps.googleapis.com/maps/api/streetview",
                    params={
                        "size": "640x480",
                        "pano": pano_id,
                        "heading": hdg,
                        "pitch": 0,
                        "fov": 90,
                        "key": API_KEY,
                    },
                )
                if r_f.status_code == 200 and len(r_f.content) > 2000:
                    front_path.write_bytes(r_f.content)

            if not side_path.exists():
                r_s = client.get(
                    "https://maps.googleapis.com/maps/api/streetview",
                    params={
                        "size": "640x480",
                        "pano": pano_id,
                        "heading": (hdg + 90) % 360,
                        "pitch": 0,
                        "fov": 90,
                        "key": API_KEY,
                    },
                )
                if r_s.status_code == 200 and len(r_s.content) > 2000:
                    side_path.write_bytes(r_s.content)

            updated_rows.append(
                {
                    "parking_id": pid,
                    "parking_name": loc["parking_name"],
                    "streetview_date": date_str,
                    "pano_id": pano_id,
                    "pano_lat": round(pano_lat, 6),
                    "pano_lon": round(pano_lon, 6),
                    "local_streetview_front": f"street_view_images/api_2026/{front_path.name}",
                    "local_streetview_side": f"street_view_images/api_2026/{side_path.name}",
                }
            )

    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "parking_id",
                "parking_name",
                "streetview_date",
                "pano_id",
                "pano_lat",
                "pano_lon",
                "local_streetview_front",
                "local_streetview_side",
            ],
        )
        writer.writeheader()
        writer.writerows(updated_rows)

    print(
        f"2025-2026 StreetView updated: {len(updated_rows)} lanes | "
        f"Skipped older (<2025): {skipped_old} | No pano: {skipped_no_pano}"
    )


if __name__ == "__main__":
    main()
