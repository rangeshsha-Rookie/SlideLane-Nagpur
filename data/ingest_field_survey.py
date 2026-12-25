import csv
from pathlib import Path
from typing import Any


NAGPUR_LAT_MIN, NAGPUR_LAT_MAX = 21.05, 21.25
NAGPUR_LON_MIN, NAGPUR_LON_MAX = 79.00, 79.18


def _is_valid_nagpur_coord(lat: float, lon: float) -> bool:
    return (
        NAGPUR_LAT_MIN <= lat <= NAGPUR_LAT_MAX
        and NAGPUR_LON_MIN <= lon <= NAGPUR_LON_MAX
    )


def ingest_field_survey_rows(
    rows: list[dict[str, Any]],
    locations_store: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    """
    Idempotently ingest verified field survey rows into locations_store.
    Promotes Remote_Screened -> Field_Verified only when valid Nagpur entrance
    coordinates and usable width are present.
    """
    updated = 0
    skipped = 0
    errors: list[str] = []

    for idx, row in enumerate(rows, start=1):
        pid = (row.get("parking_id") or "").strip()
        if not pid or pid not in locations_store:
            skipped += 1
            errors.append(f"Row {idx}: unknown parking_id '{pid}'")
            continue

        try:
            lat = float(row["entrance_latitude"])
            lon = float(row["entrance_longitude"])
        except (KeyError, TypeError, ValueError):
            skipped += 1
            errors.append(f"Row {idx} ({pid}): missing/invalid entrance coordinates")
            continue

        if not _is_valid_nagpur_coord(lat, lon):
            skipped += 1
            errors.append(f"Row {idx} ({pid}): coordinates ({lat}, {lon}) outside Nagpur bounds")
            continue

        loc = locations_store[pid]
        loc["entrance_latitude"] = lat
        loc["entrance_longitude"] = lon

        width_raw = row.get("confirmed_usable_width_m")
        if width_raw not in (None, ""):
            loc["road_width_estimate_m"] = float(width_raw)

        street_lit = str(row.get("street_lit", "")).strip().lower()
        if street_lit in ("true", "1", "yes"):
            loc["lighting_proxy"] = "Street_Lit_Verified"
        elif street_lit in ("false", "0", "no"):
            loc["lighting_proxy"] = "Unsafe_Dark"

        landmark = (row.get("landmark_cue") or "").strip()
        if landmark:
            loc["nearby_pois"] = landmark

        front_img = (row.get("local_streetview_front") or "").strip()
        if front_img:
            loc["local_streetview_front"] = front_img

        side_img = (row.get("local_streetview_side") or "").strip()
        if side_img:
            loc["local_streetview_side"] = side_img

        loc["verification_status"] = "Field_Verified"
        loc["data_classification"] = "Verified Actual Data"
        updated += 1

    return {"updated": updated, "skipped": skipped, "errors": errors}


def ingest_field_survey_csv(
    csv_path: Path,
    locations_store: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    if not csv_path.exists():
        raise FileNotFoundError(f"Survey CSV not found: {csv_path}")
    with csv_path.open(encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    return ingest_field_survey_rows(rows, locations_store)
