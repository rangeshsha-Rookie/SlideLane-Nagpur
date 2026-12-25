import json
from datetime import datetime, timezone
from typing import Any, Optional

from app.db.session import open_asyncpg_conn

ZONE_NAME_TO_ID = {
    "Sitabuldi": "ZONE-SIT",
    "Dharampeth": "ZONE-DHA",
    "Sadar": "ZONE-SAD",
}
ID_TO_ZONE_NAME = {v: k for k, v in ZONE_NAME_TO_ID.items()}


def _norm_zone_id(raw_zone: str) -> str:
    if raw_zone in ZONE_NAME_TO_ID:
        return ZONE_NAME_TO_ID[raw_zone]
    if raw_zone.startswith("ZONE-"):
        return raw_zone
    return "ZONE-SIT"


async def ensure_seed_data(store: Any) -> None:
    """Seed reference tables and initial parking locations into PostGIS if empty."""
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            "ALTER TABLE entry_exit_events ADD COLUMN IF NOT EXISTS pass_issued_inr INTEGER"
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS partner_onboarding_requests (
                request_id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                contact TEXT NOT NULL,
                role TEXT NOT NULL,
                zone TEXT NOT NULL,
                lane_or_compound_name TEXT NOT NULL,
                consent_note TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'Pending_Field_Audit',
                reviewed_by TEXT,
                created_at_utc TIMESTAMPTZ DEFAULT NOW()
            )
            """
        )
        await conn.execute(
            "ALTER TABLE parking_locations DROP CONSTRAINT IF EXISTS chk_parking_id_format"
        )
        await conn.execute(
            """
            ALTER TABLE parking_locations ADD CONSTRAINT chk_parking_id_format
            CHECK (parking_id ~ '^(NGP|SL)-(CAND-|TOP80-)?[A-Z0-9]{2,5}-?[0-9]{0,4}$')
            """
        )
        zones = [
            ("ZONE-SIT", "Sitabuldi", "CBD", "Priority 1 (MVP Pilot)"),
            ("ZONE-DHA", "Dharampeth & Shankar Nagar", "CBD", "Priority 1 (MVP Pilot)"),
            ("ZONE-SAD", "Sadar", "CBD", "Priority 1 (MVP Pilot)"),
            ("ZONE-NMC-51", "NMC 51 Designated Street Zones", "Mixed Zone", "Supporting City Context"),
            ("ZONE-TRIAL-21", "NMC 21 Trial Off-Street Spots", "Mixed Zone", "Supporting City Context"),
            ("ZONE-METRO-P2", "Nagpur Metro Phase 2 Feeder Hubs", "Transit Hub", "Future / Feeder Integration"),
        ]
        for zid, zname, zcat, prio in zones:
            await conn.execute(
                """
                INSERT INTO parking_zones (zone_id, zone_name, zone_category, pilot_priority, data_classification, source_reference)
                VALUES ($1, $2, $3::zone_category_enum, $4, 'Verified Actual Data'::data_classification_enum, 'Nagpur_Parking_Zones_v2.csv')
                ON CONFLICT (zone_id) DO NOTHING
                """,
                zid,
                zname,
                zcat,
                prio,
            )

        for vid, vname, pcu, ecs in [
            ("VEH-2W", "Two-Wheeler", 0.50, 0.25),
            ("VEH-4W", "Four-Wheeler Car", 1.00, 1.00),
        ]:
            await conn.execute(
                """
                INSERT INTO vehicle_categories (vehicle_category_id, category_name, pcu_factor, ecs_factor, source_reference)
                VALUES ($1, $2, $3, $4, 'IRC:SP:12-2015 / RITES Draft CMP')
                ON CONFLICT (vehicle_category_id) DO NOTHING
                """,
                vid,
                vname,
                pcu,
                ecs,
            )

        for pid, loc in store.locations.items():
            lat = loc.get("entrance_latitude")
            lon = loc.get("entrance_longitude")
            if lat is None or lon is None:
                continue
            if not (21.05 <= float(lat) <= 21.25 and 78.95 <= float(lon) <= 79.20):
                continue
            zid = _norm_zone_id(str(loc.get("zone", "Sitabuldi")))
            ptype = loc.get("parking_type", "On_Street_Side_Lane")
            if ptype not in (
                "On_Street_Side_Lane",
                "Off_Street_Multi_Level",
                "Off_Street_Open_Lot",
                "Semi_Public_Compound",
                "Mixed",
                "Owner_Authorized_Micro_Lot",
            ):
                ptype = "On_Street_Side_Lane"
            lstatus = loc.get("legal_status", "Source_Supported_Legal")
            if lstatus not in (
                "NMC_Authorized",
                "Source_Supported_Legal",
                "Unknown_Legal_Status",
                "Unverified_Legal_Status",
                "Proposed_Restriction",
                "Owner_Authorized_Micro_Lot",
            ):
                lstatus = "Source_Supported_Legal"
            vstatus = loc.get("verification_status", "Remote_Screened")
            if vstatus not in (
                "Field_Verified",
                "Documented_Facility",
                "Pending_Field_Audit",
                "Unverified_Candidate",
                "Remote_Screened",
            ):
                vstatus = "Remote_Screened"
            allowed = ",".join(loc.get("allowed_vehicle_types") or ["2W", "4W"])
            try:
                await conn.execute(
                    """
                    INSERT INTO parking_locations (
                        parking_id, parking_name, zone_id, street_name,
                        latitude, longitude, location_point,
                        entrance_latitude, entrance_longitude, entrance_geom,
                        parking_type, legal_status, verification_status,
                        allowed_vehicle_types, data_classification, source_reference
                    ) VALUES (
                        $1, $2, $3, $4,
                        $5::numeric, $6::numeric, ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326),
                        $5::numeric, $6::numeric, ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326),
                        $7::parking_type_enum, $8::legal_status_enum, $9::verification_status_enum,
                        $10, 'Estimated Data'::data_classification_enum, 'seed_loader_v2'
                    )
                    ON CONFLICT (parking_id) DO NOTHING
                    """,
                    pid,
                    str(loc.get("parking_name", pid))[:150],
                    zid,
                    str(loc.get("parking_name", pid))[:120],
                    float(lat),
                    float(lon),
                    ptype,
                    lstatus,
                    vstatus,
                    allowed[:60],
                )
            except Exception:
                continue
    finally:
        await conn.close()


async def persist_occupancy_report(
    parking_id: str,
    reported_pct: float,
    reporter_role: str,
    source_weight: float,
    session_hash: str,
    state: str,
    demo_mode: bool,
) -> None:
    role_map = {
        "verified_surveyor": "Authorized_Verifier",
        "shopkeeper": "Shopkeeper",
        "paid_attendant": "Parking_Attendant",
        "driver": "Crowd_Driver",
    }
    state_map = {
        "AVAILABLE": "Likely_Available",
        "FILLING": "Limited",
        "FULL": "Likely_Full",
    }
    import asyncpg

    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO occupancy_reports (
                parking_id, reporter_type, reported_state,
                session_hash, data_classification
            ) VALUES (
                $1, $2::reporter_type_enum, $3::occupancy_state_enum,
                $4, $5::data_classification_enum
            )
            """,
            parking_id,
            role_map.get(reporter_role, "Crowd_Driver"),
            state_map.get(state, "Uncertain"),
            session_hash,
            "Simulated Data" if demo_mode else "Verified Actual Data",
        )
    except asyncpg.ForeignKeyViolationError:
        pass
    finally:
        await conn.close()


async def persist_driver_event(
    parking_id: str,
    event_type: str,
    vehicle_type: str,
    session_hash: str,
    expires_at_utc: Optional[datetime],
    pass_issued_inr: Optional[int],
    demo_mode: bool,
) -> None:
    import asyncpg

    veh_id = "VEH-4W" if vehicle_type == "4W" else "VEH-2W"
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO entry_exit_events (
                parking_id, vehicle_category_id, event_type,
                actor_role, source_channel, pass_issued_inr,
                session_hash, expires_at_utc, data_classification
            ) VALUES (
                $1, $2, $3,
                $4::reporter_type_enum, $5, $6,
                $7, $8, $9::data_classification_enum
            )
            """,
            parking_id,
            veh_id,
            event_type,
            "Parking_Attendant" if pass_issued_inr else "Crowd_Driver",
            "VERIFIER" if pass_issued_inr else "QR_DRIVER",
            int(pass_issued_inr) if pass_issued_inr is not None else None,
            session_hash,
            expires_at_utc,
            "Simulated Data" if demo_mode else "Verified Actual Data",
        )
    except asyncpg.ForeignKeyViolationError:
        pass
    finally:
        await conn.close()


async def persist_complaint(
    parking_id: str,
    category: str,
    reporter_role: str,
    session_hash: str,
    note: str,
    blocked_until: Optional[datetime],
) -> None:
    cat_map = {
        "Overcharging": "Unauthorized_Fee",
        "Signage_Conflict": "Wrong_Location",
        "Blocked_Encroached": "Blocked_Encroached",
        "Unsafe_Dark": "Unsafe_Dark",
    }
    db_cat = cat_map.get(category, "Blocked_Encroached")
    import asyncpg

    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO complaints (
                parking_id, category, description, session_hash, status
            ) VALUES ($1, $2, $3, $4, 'Open'::complaint_status_enum)
            """,
            parking_id,
            db_cat,
            f"[{reporter_role}] {note}".strip(),
            session_hash,
        )
        if blocked_until is not None:
            await conn.execute(
                "UPDATE parking_locations SET temporarily_blocked_until = $1 WHERE parking_id = $2",
                blocked_until,
                parking_id,
            )
    except asyncpg.ForeignKeyViolationError:
        pass
    finally:
        await conn.close()


async def persist_audit_event(
    table_name: str,
    record_pk: str,
    action: str,
    actor: str,
) -> None:
    sql_action = "UPDATE" if "AUDIT" in action.upper() or "PATCH" in action.upper() else "INSERT"
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO audit_logs (table_name, record_pk, action, new_values)
            VALUES ($1, $2, $3, $4::jsonb)
            """,
            table_name,
            record_pk,
            sql_action,
            json.dumps({"detail": action, "actor": actor}),
        )
    finally:
        await conn.close()


async def persist_complaint_resolution(
    complaint_id: str,
    status: str,
    clear_quarantine: bool,
    parking_id: str,
    resolution_note: Optional[str] = None,
) -> None:
    status_map = {
        "OPEN": "Open",
        "UNDER_REVIEW": "Under_Review",
        "RESOLVED": "Resolved",
        "DISMISSED": "Dismissed",
    }
    db_status = status_map.get(status.upper(), "Open")
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            UPDATE complaints
            SET status = $1::complaint_status_enum,
                resolution_notes = COALESCE($2, resolution_notes),
                resolved_at_utc = CASE WHEN $1 IN ('Resolved', 'Dismissed') THEN NOW() ELSE resolved_at_utc END
            WHERE complaint_id = $3
            """,
            db_status,
            resolution_note,
            complaint_id,
        )
        if clear_quarantine:
            await conn.execute(
                "UPDATE parking_locations SET temporarily_blocked_until = NULL WHERE parking_id = $1",
                parking_id,
            )
    finally:
        await conn.close()


async def persist_new_parking_location(loc: dict) -> None:
    lat = float(loc["entrance_latitude"])
    lon = float(loc["entrance_longitude"])
    zid = _norm_zone_id(str(loc.get("zone", "Sitabuldi")))
    allowed = ",".join(loc.get("allowed_vehicle_types") or ["2W", "4W"])
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO parking_locations (
                parking_id, parking_name, zone_id, street_name,
                latitude, longitude, location_point,
                entrance_latitude, entrance_longitude, entrance_geom,
                parking_type, legal_status, verification_status,
                allowed_vehicle_types, data_classification, source_reference
            ) VALUES (
                $1, $2, $3, $4,
                $5::numeric, $6::numeric, ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326),
                $5::numeric, $6::numeric, ST_SetSRID(ST_MakePoint($6::double precision, $5::double precision), 4326),
                'On_Street_Side_Lane'::parking_type_enum,
                'Source_Supported_Legal'::legal_status_enum,
                'Remote_Screened'::verification_status_enum,
                $7, 'Estimated Data'::data_classification_enum, 'Verifier_Field_Survey'
            )
            ON CONFLICT (parking_id) DO NOTHING
            """,
            loc["parking_id"],
            str(loc["parking_name"])[:150],
            zid,
            str(loc["parking_name"])[:120],
            lat,
            lon,
            allowed[:60],
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS lane_curb_profiles (
                parking_id TEXT PRIMARY KEY,
                curb_use_mode TEXT NOT NULL DEFAULT 'PARKING',
                max_vehicle_footprint TEXT DEFAULT 'Compact_4W_Hatchback',
                road_width_estimate_m NUMERIC DEFAULT 6.5
            )
            """
        )
        await conn.execute(
            """
            INSERT INTO lane_curb_profiles (parking_id, curb_use_mode, max_vehicle_footprint, road_width_estimate_m)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (parking_id) DO UPDATE SET
                curb_use_mode = EXCLUDED.curb_use_mode,
                max_vehicle_footprint = EXCLUDED.max_vehicle_footprint,
                road_width_estimate_m = EXCLUDED.road_width_estimate_m
            """,
            loc["parking_id"],
            str(loc.get("curb_use_mode") or "FLEX_ZONE"),
            str(loc.get("max_vehicle_footprint") or "Compact_4W_Hatchback"),
            float(loc.get("road_width_estimate_m") or 6.5),
        )
    finally:
        await conn.close()


async def persist_location_verification(
    parking_id: str,
    new_status: str,
    width_m: Optional[float] = None,
) -> None:
    conn = await open_asyncpg_conn()
    try:
        if new_status in ("Field_Verified", "Remote_Screened", "Rejected"):
            await conn.execute(
                """
                UPDATE parking_locations
                SET verification_status = $2::verification_status_enum
                WHERE parking_id = $1
                """,
                parking_id,
                new_status,
            )
        if width_m is not None:
            await conn.execute(
                """
                CREATE TABLE IF NOT EXISTS lane_curb_profiles (
                    parking_id TEXT PRIMARY KEY,
                    curb_use_mode TEXT NOT NULL DEFAULT 'PARKING',
                    max_vehicle_footprint TEXT DEFAULT 'Compact_4W_Hatchback',
                    road_width_estimate_m NUMERIC DEFAULT 6.5
                )
                """
            )
            await conn.execute(
                """
                INSERT INTO lane_curb_profiles (parking_id, road_width_estimate_m)
                VALUES ($1, $2)
                ON CONFLICT (parking_id) DO UPDATE SET
                    road_width_estimate_m = EXCLUDED.road_width_estimate_m
                """,
                parking_id,
                float(width_m),
            )
    finally:
        await conn.close()


async def persist_staff_user(user: dict) -> None:
    role_map = {
        "shopkeeper": "Shopkeeper",
        "watchman": "Parking_Attendant",
        "verifier": "Verifier",
        "admin": "Admin",
    }
    db_role = role_map.get(str(user.get("role", "")).lower(), "Verifier")
    zid = _norm_zone_id(str(user.get("zone", "ZONE-SIT")))
    conn = await open_asyncpg_conn()
    try:
        await conn.execute("ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS contact TEXT DEFAULT ''")
        await conn.execute(
            """
            INSERT INTO user_accounts (user_id, full_name, contact, password_hash, role, assigned_zone_id)
            VALUES ($1, $2, $3, $4, $5::user_role_enum, $6)
            ON CONFLICT (user_id) DO UPDATE SET
                contact = EXCLUDED.contact,
                password_hash = EXCLUDED.password_hash
            """,
            user["user_id"],
            user["full_name"],
            str(user.get("contact") or ""),
            user.get("password_hash") or "scoped-demo-hash",
            db_role,
            zid,
        )
    finally:
        await conn.close()


async def persist_partner_request(req: dict) -> None:
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            INSERT INTO partner_onboarding_requests (
                request_id, full_name, contact, role, zone,
                lane_or_compound_name, consent_note, status, reviewed_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            ON CONFLICT (request_id) DO UPDATE SET
                status = EXCLUDED.status,
                reviewed_by = EXCLUDED.reviewed_by
            """,
            req["request_id"],
            req["full_name"],
            req["contact"],
            req["role"],
            req["zone"],
            req["lane_or_compound_name"],
            req.get("consent_note", ""),
            req["status"],
            req.get("reviewed_by"),
        )
    finally:
        await conn.close()


async def hydrate_store_from_db(store: Any) -> int:
    """Hydrate InMemoryStore on startup from PostgreSQL/PostGIS so restarts preserve state."""
    conn = await open_asyncpg_conn()
    try:
        rows = await conn.fetch(
            """
            SELECT parking_id, parking_name, zone_id, parking_type::text,
                   verification_status::text, legal_status::text, allowed_vehicle_types,
                   entrance_latitude, entrance_longitude,
                   temporarily_blocked_until, data_classification::text
            FROM parking_locations
            WHERE placeholder_flag = FALSE AND import_blocked = FALSE
            """
        )
        for r in rows:
            pid = r["parking_id"]
            if pid not in store.locations:
                store.locations[pid] = {
                    "parking_id": pid,
                    "parking_name": r["parking_name"],
                    "zone": ID_TO_ZONE_NAME.get(r["zone_id"], r["zone_id"]),
                    "parking_type": r["parking_type"],
                    "verification_status": r["verification_status"],
                    "legal_status": r["legal_status"],
                    "allowed_vehicle_types": [
                        v.strip() for v in (r["allowed_vehicle_types"] or "2W,4W").split(",") if v.strip()
                    ],
                    "total_physical_capacity": 16,
                    "entrance_latitude": float(r["entrance_latitude"]) if r["entrance_latitude"] is not None else None,
                    "entrance_longitude": float(r["entrance_longitude"]) if r["entrance_longitude"] is not None else None,
                    "road_width_estimate_m": 7.0,
                    "lighting_proxy": "",
                    "nearby_pois": "",
                    "local_streetview_front": "",
                    "local_streetview_side": "",
                    "suitability_score": 75,
                    "availability_score": 0.75,
                    "temporarily_blocked_until": r["temporarily_blocked_until"],
                    "placeholder_flag": False,
                    "data_classification": r["data_classification"],
                }
            else:
                # Preserve freshly promoted Field_Verified status from 2026 survey seeds
                if store.locations[pid].get("verification_status") != "Field_Verified":
                    store.locations[pid]["verification_status"] = r["verification_status"]
                store.locations[pid]["temporarily_blocked_until"] = r["temporarily_blocked_until"]

        comp_rows = await conn.fetch(
            """
            SELECT complaint_id, parking_id, category,
                   description, session_hash, status::text, created_at_utc
            FROM complaints
            ORDER BY created_at_utc ASC
            LIMIT 200
            """
        )
        if comp_rows:
            store.complaints = [
                {
                    "id": c["complaint_id"],
                    "parking_id": c["parking_id"],
                    "category": c["category"],
                    "reporter_role": "driver",
                    "session_hash": c["session_hash"] or "",
                    "note": c["description"] or "",
                    "status": c["status"].upper(),
                    "created_at": c["created_at_utc"] or datetime.now(timezone.utc),
                }
                for c in comp_rows
            ]

        evt_rows = await conn.fetch(
            """
            SELECT parking_id, event_type, vehicle_category_id,
                   session_hash, pass_issued_inr, event_timestamp_utc, expires_at_utc
            FROM entry_exit_events
            ORDER BY event_timestamp_utc ASC
            LIMIT 500
            """
        )
        if evt_rows:
            store.entry_exit_events = [
                {
                    "parking_id": e["parking_id"],
                    "event_type": e["event_type"],
                    "vehicle_type": "4W" if e["vehicle_category_id"] == "VEH-4W" else "2W",
                    "session_hash": e["session_hash"] or "",
                    "pass_issued_inr": e["pass_issued_inr"],
                    "created_at": e["event_timestamp_utc"] or datetime.now(timezone.utc),
                    "expires_at_utc": e["expires_at_utc"],
                }
                for e in evt_rows
            ]

        req_rows = await conn.fetch(
            """
            SELECT request_id, full_name, contact, role, zone,
                   lane_or_compound_name, consent_note, status, reviewed_by, created_at_utc
            FROM partner_onboarding_requests
            ORDER BY created_at_utc DESC
            LIMIT 100
            """
        )
        if req_rows:
            store.partner_requests = [
                {
                    "request_id": r["request_id"],
                    "full_name": r["full_name"],
                    "contact": r["contact"],
                    "role": r["role"],
                    "zone": r["zone"],
                    "lane_or_compound_name": r["lane_or_compound_name"],
                    "consent_note": r["consent_note"] or "",
                    "status": r["status"],
                    "reviewed_by": r["reviewed_by"],
                    "created_at": str(r["created_at_utc"] or ""),
                }
                for r in req_rows
            ]

        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_feedback (
                feedback_id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                location TEXT DEFAULT '',
                message TEXT NOT NULL,
                contact TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'OPEN',
                created_at_utc TIMESTAMPTZ DEFAULT NOW()
            )
            """
        )
        fb_rows = await conn.fetch(
            """
            SELECT feedback_id, category, location, message, contact, status, created_at_utc
            FROM app_feedback
            ORDER BY created_at_utc DESC
            LIMIT 100
            """
        )
        if fb_rows:
            store.feedback_items = [
                {
                    "feedback_id": f["feedback_id"],
                    "category": f["category"],
                    "location": f["location"] or "",
                    "message": f["message"],
                    "contact": f["contact"] or "",
                    "status": f["status"],
                    "created_at": str(f["created_at_utc"] or ""),
                }
                for f in fb_rows
            ]

        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS lane_curb_profiles (
                parking_id TEXT PRIMARY KEY,
                curb_use_mode TEXT NOT NULL DEFAULT 'PARKING',
                max_vehicle_footprint TEXT DEFAULT 'Compact_4W_Hatchback',
                road_width_estimate_m NUMERIC DEFAULT 6.5
            )
            """
        )
        profile_rows = await conn.fetch(
            "SELECT parking_id, curb_use_mode, max_vehicle_footprint, road_width_estimate_m FROM lane_curb_profiles"
        )
        if profile_rows:
            from data.seed_loader import assign_curb_profile

            for pr in profile_rows:
                loc = store.locations.get(pr["parking_id"])
                if loc:
                    w = float(pr["road_width_estimate_m"] or loc.get("road_width_estimate_m") or 6.5)
                    loc["road_width_estimate_m"] = w
                    loc["max_vehicle_footprint"] = pr["max_vehicle_footprint"] or "Compact_4W_Hatchback"
                    mode, rules = assign_curb_profile(
                        0,
                        loc.get("parking_type", "On_Street_Side_Lane"),
                        w,
                        loc.get("allowed_vehicle_types", ["2W", "4W"]),
                        preferred_mode=pr["curb_use_mode"],
                    )
                    loc["curb_use_mode"] = mode
                    loc["operating_hours_rules"] = rules

        await conn.execute("ALTER TABLE user_accounts ADD COLUMN IF NOT EXISTS contact TEXT DEFAULT ''")
        user_rows = await conn.fetch(
            "SELECT user_id, full_name, contact, password_hash, role::text, assigned_zone_id FROM user_accounts"
        )
        if user_rows:
            db_to_app_role = {
                "Shopkeeper": "shopkeeper",
                "Parking_Attendant": "watchman",
                "Verifier": "verifier",
                "Admin": "admin",
            }
            existing_ids = {u.get("user_id") for u in store.staff_users}
            for ur in user_rows:
                if ur["user_id"] in existing_ids:
                    continue
                store.staff_users.append(
                    {
                        "user_id": ur["user_id"],
                        "full_name": ur["full_name"],
                        "contact": ur["contact"] or "",
                        "password_hash": ur["password_hash"] or "",
                        "role": db_to_app_role.get(ur["role"], "verifier"),
                        "zone": ur["assigned_zone_id"] or "ZONE-SIT",
                    }
                )

        try:
            rep_rows = await conn.fetch(
                """
                SELECT parking_id, reporter_type::text, reported_state::text, session_hash, created_at_utc
                FROM occupancy_reports
                WHERE created_at_utc >= NOW() - INTERVAL '30 minutes'
                ORDER BY created_at_utc ASC
                LIMIT 200
                """
            )
            if rep_rows:
                db_role_weight = {
                    "Authorized_Verifier": (1.0, "verified_surveyor"),
                    "Parking_Attendant": (0.9, "paid_attendant"),
                    "Shopkeeper": (0.85, "shopkeeper"),
                    "Crowd_Driver": (0.5, "driver"),
                }
                db_state_pct = {"Likely_Full": 95.0, "Limited": 72.0, "Likely_Available": 20.0}
                for rr in rep_rows:
                    w, role_name = db_role_weight.get(rr["reporter_type"], (0.5, "driver"))
                    store.occupancy_reports.append(
                        {
                            "parking_id": rr["parking_id"],
                            "reported_pct": db_state_pct.get(rr["reported_state"], 50.0),
                            "reporter_role": role_name,
                            "reporter_weight": w,
                            "session_hash": rr["session_hash"] or "",
                            "created_at": rr["created_at_utc"] or datetime.now(timezone.utc),
                            "expires_at_utc": None,
                        }
                    )
        except Exception:
            pass

        try:
            aud_rows = await conn.fetch(
                """
                SELECT audit_id, record_pk, action, new_values, changed_at_utc
                FROM audit_logs
                ORDER BY changed_at_utc DESC
                LIMIT 100
                """
            )
            if aud_rows:
                store.audit_logs = []
                for ar in reversed(aud_rows):
                    nv = ar["new_values"]
                    if isinstance(nv, str):
                        try:
                            nv = json.loads(nv)
                        except Exception:
                            nv = {}
                    nv = nv if isinstance(nv, dict) else {}
                    store.audit_logs.append(
                        {
                            "id": f"AUD-{ar['audit_id']}",
                            "action": nv.get("detail") or ar["action"],
                            "parking_id": ar["record_pk"] or "",
                            "actor": nv.get("actor") or "system",
                            "created_at": str(ar["changed_at_utc"] or ""),
                        }
                    )
        except Exception:
            pass

        return len(rows)
    finally:
        await conn.close()


async def persist_app_feedback(item: dict) -> None:
    conn = await open_asyncpg_conn()
    try:
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_feedback (
                feedback_id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                location TEXT DEFAULT '',
                message TEXT NOT NULL,
                contact TEXT DEFAULT '',
                status TEXT NOT NULL DEFAULT 'OPEN',
                created_at_utc TIMESTAMPTZ DEFAULT NOW()
            )
            """
        )
        await conn.execute(
            """
            INSERT INTO app_feedback (feedback_id, category, location, message, contact, status)
            VALUES ($1, $2, $3, $4, $5, $6)
            ON CONFLICT (feedback_id) DO NOTHING
            """,
            item["feedback_id"],
            item["category"],
            item.get("location", ""),
            item["message"],
            item.get("contact", ""),
            item.get("status", "OPEN"),
        )
    finally:
        await conn.close()
