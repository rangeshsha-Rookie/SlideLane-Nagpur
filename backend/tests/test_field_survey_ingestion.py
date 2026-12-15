from app.db.store import store
from data.ingest_field_survey import ingest_field_survey_rows


def test_ingest_field_survey_promotes_valid_nagpur_row():
    store.reset(demo_mode=True)
    target_id = next(iter(store.locations.keys()))
    rows = [
        {
            "parking_id": target_id,
            "entrance_latitude": "21.1438",
            "entrance_longitude": "79.0837",
            "confirmed_usable_width_m": "6.2",
            "street_lit": "true",
            "landmark_cue": "Turn left after Bata Showroom",
        }
    ]
    res = ingest_field_survey_rows(rows, store.locations)
    assert res["updated"] == 1
    assert res["skipped"] == 0
    loc = store.locations[target_id]
    assert loc["verification_status"] == "Field_Verified"
    assert loc["data_classification"] == "Verified Actual Data"
    assert loc["road_width_estimate_m"] == 6.2
    assert loc["lighting_proxy"] == "Street_Lit_Verified"
    assert loc["nearby_pois"] == "Turn left after Bata Showroom"


def test_ingest_field_survey_rejects_outside_nagpur_and_unknown_id():
    store.reset(demo_mode=True)
    target_id = next(iter(store.locations.keys()))
    rows = [
        {
            "parking_id": target_id,
            "entrance_latitude": "19.0760",  # Mumbai - outside Nagpur bounds
            "entrance_longitude": "72.8777",
        },
        {
            "parking_id": "SL-UNKNOWN-999",
            "entrance_latitude": "21.1438",
            "entrance_longitude": "79.0837",
        },
    ]
    res = ingest_field_survey_rows(rows, store.locations)
    assert res["updated"] == 0
    assert res["skipped"] == 2
    assert len(res["errors"]) == 2
