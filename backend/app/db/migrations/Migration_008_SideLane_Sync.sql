-- ============================================================================
-- Migration 008: SideLane Nagpur Phase 2.4 / 2.5 Synchronization (CHG-01..CHG-05)
-- Non-destructive upgrade from PostgreSQL_Schema.sql (v1.0) to v2.1
-- ============================================================================

BEGIN;

-- 1. Add Remote_Screened state to verification_status_enum and Owner_Authorized_Micro_Lot to legal_status_enum
ALTER TYPE verification_status_enum ADD VALUE IF NOT EXISTS 'Remote_Screened';
ALTER TYPE legal_status_enum ADD VALUE IF NOT EXISTS 'Owner_Authorized_Micro_Lot';

-- 2. CHG-01 & CHG-02: Extend parking_locations with entrance routing & main-street anchor
ALTER TABLE parking_locations
    ADD COLUMN IF NOT EXISTS entrance_latitude NUMERIC(9,6)
        CHECK (entrance_latitude IS NULL OR (entrance_latitude BETWEEN 21.0500 AND 21.2500)),
    ADD COLUMN IF NOT EXISTS entrance_longitude NUMERIC(9,6)
        CHECK (entrance_longitude IS NULL OR (entrance_longitude BETWEEN 78.9500 AND 79.2000)),
    ADD COLUMN IF NOT EXISTS entrance_geom GEOMETRY(Point, 4326),
    ADD COLUMN IF NOT EXISTS main_street_anchor VARCHAR(120),
    ADD COLUMN IF NOT EXISTS drive_diversion_distance_m INTEGER
        CHECK (drive_diversion_distance_m IS NULL OR drive_diversion_distance_m >= 0),
    ADD COLUMN IF NOT EXISTS walk_back_minutes NUMERIC(4,1)
        CHECK (walk_back_minutes IS NULL OR walk_back_minutes >= 0),
    ADD COLUMN IF NOT EXISTS landmark_cue VARCHAR(160),
    ADD COLUMN IF NOT EXISTS entrance_photo_url TEXT,
    ADD COLUMN IF NOT EXISTS lane_photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS max_vehicle_footprint VARCHAR(32)
        CHECK (max_vehicle_footprint IS NULL OR max_vehicle_footprint IN ('2W_Only', 'Compact_4W_Hatchback', 'All_4W_Incl_SUV')),
    ADD COLUMN IF NOT EXISTS curb_use_mode VARCHAR(24) NOT NULL DEFAULT 'PARKING'
        CHECK (curb_use_mode IN ('PARKING', 'EXPRESS_15M', 'PUDO_DROP_OFF', 'LOADING_BAY', 'FLEX_ZONE')),
    ADD COLUMN IF NOT EXISTS operating_hours_rules JSONB,
    ADD COLUMN IF NOT EXISTS temporarily_blocked_until TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_parking_locations_entrance_geom
    ON parking_locations USING GIST(entrance_geom);

-- 3. CHG-03: Strengthen NMC_Authorized constraint (forbid Remote_Screened, require entrance coords for Side-Lanes)
ALTER TABLE parking_locations DROP CONSTRAINT IF EXISTS chk_nmc_auth_requires_coords;
ALTER TABLE parking_locations ADD CONSTRAINT chk_nmc_auth_requires_coords CHECK (
    legal_status <> 'NMC_Authorized' OR (
        latitude IS NOT NULL
        AND longitude IS NOT NULL
        AND verification_status IN ('Field_Verified', 'Documented_Facility')
        AND (
            parking_type <> 'On_Street_Side_Lane'
            OR (entrance_latitude IS NOT NULL AND entrance_longitude IS NOT NULL)
        )
    )
);

ALTER TABLE parking_locations DROP CONSTRAINT IF EXISTS chk_owner_auth_requires_consent;
ALTER TABLE parking_locations ADD CONSTRAINT chk_owner_auth_requires_consent CHECK (
    legal_status <> 'Owner_Authorized_Micro_Lot' OR (
        latitude IS NOT NULL
        AND longitude IS NOT NULL
        AND verification_status = 'Field_Verified'
        AND source_reference IS NOT NULL
    )
);
ALTER TABLE recommendation_results DROP COLUMN IF EXISTS driver_confirmed_parked;
CREATE INDEX IF NOT EXISTS idx_rec_results_zone_ts
    ON recommendation_results(origin_zone_id, created_at_utc DESC);

-- 5. CHG-04: Extend entry_exit_events for F1.6 confirmation, search_time_bucket, and 120-min TTL
ALTER TABLE entry_exit_events
    ADD COLUMN IF NOT EXISTS recommendation_id VARCHAR(36)
        REFERENCES recommendation_results(recommendation_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS source_channel VARCHAR(24) NOT NULL DEFAULT 'VERIFIER'
        CHECK (source_channel IN ('QR_DRIVER', 'VERIFIER', 'SHOPKEEPER', 'ADMIN')),
    ADD COLUMN IF NOT EXISTS search_time_bucket VARCHAR(16)
        CHECK (search_time_bucket IS NULL OR search_time_bucket IN ('<2m', '2-5m', '>5m', 'skipped')),
    ADD COLUMN IF NOT EXISTS session_hash VARCHAR(64),
    ADD COLUMN IF NOT EXISTS expires_at_utc TIMESTAMPTZ;

ALTER TABLE entry_exit_events DROP CONSTRAINT IF EXISTS chk_checkin_ttl_consistency;
ALTER TABLE entry_exit_events ADD CONSTRAINT chk_checkin_ttl_consistency CHECK (
    (event_type = 'CHECK_OUT' AND expires_at_utc IS NULL)
    OR (event_type = 'CHECK_IN' AND (expires_at_utc IS NULL OR expires_at_utc > event_timestamp_utc))
);

CREATE INDEX IF NOT EXISTS idx_entry_exit_active_ttl
    ON entry_exit_events(parking_id, expires_at_utc) WHERE event_type = 'CHECK_IN';

-- 6. CHG-05: Name complaint category constraint explicitly
ALTER TABLE complaints DROP CONSTRAINT IF EXISTS complaints_category_check;
ALTER TABLE complaints DROP CONSTRAINT IF EXISTS chk_complaint_cat;
ALTER TABLE complaints ADD CONSTRAINT chk_complaint_cat
    CHECK (category IN ('Unauthorized_Fee', 'Blocked_Encroached', 'Unsafe_Dark', 'Wrong_Location'));

CREATE INDEX IF NOT EXISTS idx_complaints_circuit_breaker
    ON complaints(parking_id, category, created_at_utc DESC);

COMMIT;
