-- ============================================================================
-- SideLane Nagpur — Consolidated PostgreSQL 15+ / PostGIS 3.x Schema v2.1
-- Synchronized via Phase 2.6 (CHG-01 through CHG-10)
-- Grounded in: Master_Data_Dictionary_v2.1.xlsx & Geographic_Data_Specification_v2.xlsx
-- Design Specification Only: Never populate verified tables with simulated data.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ENUM TYPES (Aligned with Phase 2.1 _v2 & Phase 2.6 v2.1 Standardization)
-- ----------------------------------------------------------------------------
CREATE TYPE data_classification_enum AS ENUM (
    'Verified Actual Data',
    'Historical Data',
    'Estimated Data',
    'Simulated Data',
    'Unknown Data'
);

CREATE TYPE zone_category_enum AS ENUM (
    'CBD',
    'Mobility Corridor',
    'Mixed Zone',
    'Transit Hub'
);

CREATE TYPE parking_type_enum AS ENUM (
    'On_Street_Side_Lane',
    'On_Street_Main_Road',
    'Off_Street_Surface',
    'Off_Street_Multi_Level',
    'Under_Flyover',
    'Proposed_Facility'
);

CREATE TYPE legal_status_enum AS ENUM (
    'NMC_Authorized',
    'Source_Supported_Legal',
    'Owner_Authorized_Micro_Lot',
    'Proposed_Restriction',
    'Confirmed_Restriction',
    'Unverified_Legal_Status',
    'Unknown_Legal_Status'
);

CREATE TYPE verification_status_enum AS ENUM (
    'Documented_Facility',
    'Field_Verified',
    'Pending_Field_Audit',
    'Remote_Screened',
    'Unverified_Candidate'
);

CREATE TYPE user_role_enum AS ENUM (
    'Admin',
    'Traffic_Police',
    'Verifier',
    'Shopkeeper',
    'Auditor'
);

CREATE TYPE reporter_type_enum AS ENUM (
    'Authorized_Verifier',
    'Shopkeeper',
    'Parking_Attendant',
    'Resident',
    'Crowd_Driver'
);

CREATE TYPE occupancy_state_enum AS ENUM (
    'Likely_Available',
    'Limited',
    'Likely_Full',
    'Uncertain',
    'Unknown_Stale',
    'Unknown',
    'Invalid_OverCapacity'
);

CREATE TYPE complaint_status_enum AS ENUM (
    'Open',
    'Under_Review',
    'Resolved',
    'Dismissed'
);

-- ----------------------------------------------------------------------------
-- 2. CORE REFERENCE ENTITIES (Zones, Vehicle Categories, Users)
-- ----------------------------------------------------------------------------

-- Entity 2: parking_zones
CREATE TABLE parking_zones (
    zone_id VARCHAR(20) PRIMARY KEY,
    zone_name VARCHAR(100) NOT NULL,
    zone_category zone_category_enum NOT NULL,
    pilot_priority VARCHAR(40) NOT NULL,
    covered_corridors TEXT,
    official_tariff_tier VARCHAR(120),
    enforcement_cases_recorded VARCHAR(120),
    congestion_benchmark VARCHAR(150),
    pedestrian_zone_status VARCHAR(80),
    boundary_geom GEOMETRY(MultiPolygon, 4326),
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Entity 7: vehicle_categories
CREATE TABLE vehicle_categories (
    vehicle_category_id VARCHAR(16) PRIMARY KEY,
    category_name VARCHAR(40) NOT NULL UNIQUE,
    pcu_factor NUMERIC(4,2) NOT NULL CHECK (pcu_factor > 0),
    ecs_factor NUMERIC(4,2) NOT NULL CHECK (ecs_factor > 0),
    source_reference TEXT NOT NULL
);

-- Entity 12: user_accounts
CREATE TABLE user_accounts (
    user_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    full_name VARCHAR(120) NOT NULL,
    phone_hash VARCHAR(64) UNIQUE,
    email VARCHAR(150) UNIQUE,
    password_hash TEXT NOT NULL,
    role user_role_enum NOT NULL,
    assigned_zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE SET NULL,
    reliability_score NUMERIC(4,3) NOT NULL DEFAULT 0.800 CHECK (reliability_score BETWEEN 0.000 AND 1.000),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. PARKING LOCATIONS, CAPACITY, TARIFFS & GIS BOUNDARIES
-- ----------------------------------------------------------------------------

-- Entity 1: parking_locations (Synchronized with CHG-01, CHG-02, CHG-03)
CREATE TABLE parking_locations (
    parking_id VARCHAR(32) PRIMARY KEY,
    parking_name VARCHAR(150) NOT NULL,
    zone_id VARCHAR(20) NOT NULL REFERENCES parking_zones(zone_id) ON DELETE RESTRICT,
    street_name VARCHAR(120) NOT NULL,
    latitude NUMERIC(9,6) CHECK (latitude IS NULL OR (latitude BETWEEN 21.0500 AND 21.2500)),
    longitude NUMERIC(9,6) CHECK (longitude IS NULL OR (longitude BETWEEN 78.9500 AND 79.2000)),
    location_point GEOMETRY(Point, 4326),
    -- Phase 2.6 CHG-01: Separate side-lane entrance coordinates
    entrance_latitude NUMERIC(9,6) CHECK (entrance_latitude IS NULL OR (entrance_latitude BETWEEN 21.0500 AND 21.2500)),
    entrance_longitude NUMERIC(9,6) CHECK (entrance_longitude IS NULL OR (entrance_longitude BETWEEN 78.9500 AND 79.2000)),
    entrance_geom GEOMETRY(Point, 4326),
    -- Phase 2.6 CHG-02: Main-street anchor & diversion/walk-back metrics
    main_street_anchor VARCHAR(120),
    drive_diversion_distance_m INTEGER CHECK (drive_diversion_distance_m IS NULL OR drive_diversion_distance_m >= 0),
    walk_back_minutes NUMERIC(4,1) CHECK (walk_back_minutes IS NULL OR walk_back_minutes >= 0),
    -- Phase 2.7 REF-01 / REF-04 / REF-05: Landmark cues, photo proof, time-of-day suitability & circuit breaker
    landmark_cue VARCHAR(160),
    entrance_photo_url TEXT,
    lane_photo_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    max_vehicle_footprint VARCHAR(32) CHECK (max_vehicle_footprint IS NULL OR max_vehicle_footprint IN ('2W_Only', 'Compact_4W_Hatchback', 'All_4W_Incl_SUV')),
    curb_use_mode VARCHAR(24) NOT NULL DEFAULT 'PARKING' CHECK (curb_use_mode IN ('PARKING', 'EXPRESS_15M', 'PUDO_DROP_OFF', 'LOADING_BAY', 'FLEX_ZONE')),
    operating_hours VARCHAR(80),
    operating_hours_rules JSONB,
    temporarily_blocked_until TIMESTAMPTZ,
    parking_type parking_type_enum NOT NULL,
    legal_status legal_status_enum NOT NULL DEFAULT 'Unknown_Legal_Status',
    verification_status verification_status_enum NOT NULL DEFAULT 'Unverified_Candidate',
    allowed_vehicle_types VARCHAR(60) NOT NULL,
    trust_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
    high_challan_warning BOOLEAN NOT NULL DEFAULT FALSE,
    placeholder_flag BOOLEAN NOT NULL DEFAULT FALSE,
    import_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_parking_id_format CHECK (parking_id ~ '^NGP-(CAND-)?[A-Z]{3,4}-[0-9]{2,3}$'),
    CONSTRAINT chk_no_placeholder_live CHECK (placeholder_flag = FALSE AND import_blocked = FALSE),
    -- Phase 2.6 CHG-03 & Remote-Screened Isolation:
    -- NMC_Authorized requires bay coords, forbids Remote_Screened, and requires entrance coords for Side-Lanes.
    CONSTRAINT chk_nmc_auth_requires_coords CHECK (
        legal_status <> 'NMC_Authorized' OR (
            latitude IS NOT NULL
            AND longitude IS NOT NULL
            AND verification_status IN ('Field_Verified', 'Documented_Facility')
            AND (
                parking_type <> 'On_Street_Side_Lane'
                OR (entrance_latitude IS NOT NULL AND entrance_longitude IS NOT NULL)
            )
        )
    ),
    -- Phase 2.7 REF-11: Semi-authorized private/shop/clinic micro-tie-ups require owner consent & field verification
    CONSTRAINT chk_owner_auth_requires_consent CHECK (
        legal_status <> 'Owner_Authorized_Micro_Lot' OR (
            latitude IS NOT NULL
            AND longitude IS NOT NULL
            AND verification_status = 'Field_Verified'
            AND source_reference IS NOT NULL
        )
    )
);

CREATE INDEX idx_parking_locations_zone ON parking_locations(zone_id);
CREATE INDEX idx_parking_locations_legal ON parking_locations(legal_status, verification_status);
CREATE INDEX idx_parking_locations_geom ON parking_locations USING GIST(location_point);
CREATE INDEX idx_parking_locations_entrance_geom ON parking_locations USING GIST(entrance_geom);

-- Entity 3: parking_capacity
CREATE TABLE parking_capacity (
    capacity_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL UNIQUE REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    total_physical_bays INTEGER CHECK (total_physical_bays IS NULL OR total_physical_bays >= 0),
    two_wheeler_capacity INTEGER CHECK (two_wheeler_capacity IS NULL OR two_wheeler_capacity >= 0),
    four_wheeler_capacity INTEGER CHECK (four_wheeler_capacity IS NULL OR four_wheeler_capacity >= 0),
    ecs_capacity NUMERIC(8,2) CHECK (ecs_capacity IS NULL OR ecs_capacity >= 0),
    ecs_unit VARCHAR(24),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Entity 4: parking_tariffs
CREATE TABLE parking_tariffs (
    tariff_id VARCHAR(20) PRIMARY KEY,
    parking_id VARCHAR(32) REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE CASCADE,
    applicable_zone_or_facility VARCHAR(150) NOT NULL,
    vehicle_category_id VARCHAR(16) NOT NULL REFERENCES vehicle_categories(vehicle_category_id),
    duration_slab VARCHAR(40) NOT NULL,
    fee_inr NUMERIC(8,2) NOT NULL CHECK (fee_inr >= 0.00),
    pass_or_penalty_type VARCHAR(40) NOT NULL,
    valid_from DATE,
    valid_until DATE,
    last_verified_date DATE,
    issuing_authority VARCHAR(100) NOT NULL,
    current_status VARCHAR(40) NOT NULL,
    historical_status VARCHAR(40),
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL
);

CREATE INDEX idx_tariffs_lookup ON parking_tariffs(zone_id, vehicle_category_id, current_status);

-- Entity 5: geographic_boundaries
CREATE TABLE geographic_boundaries (
    boundary_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE CASCADE,
    boundary_geom GEOMETRY(Polygon, 4326),
    placeholder_flag BOOLEAN NOT NULL DEFAULT FALSE,
    import_blocked BOOLEAN NOT NULL DEFAULT FALSE,
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL,
    CONSTRAINT chk_geo_no_placeholder CHECK (placeholder_flag = FALSE AND import_blocked = FALSE)
);

CREATE INDEX idx_geo_boundaries_geom ON geographic_boundaries USING GIST(boundary_geom);

-- Entity 6: road_networks
CREATE TABLE road_networks (
    road_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE SET NULL,
    osm_way_id BIGINT,
    street_name VARCHAR(150) NOT NULL,
    road_class VARCHAR(40),
    row_width_m NUMERIC(5,2),
    no_parking_ban_m INTEGER,
    road_geom GEOMETRY(LineString, 4326),
    source_reference TEXT NOT NULL
);

CREATE INDEX idx_road_networks_geom ON road_networks USING GIST(road_geom);

-- ----------------------------------------------------------------------------
-- 4. OCCUPANCY, VERIFICATION, RECOMMENDATIONS, EVENTS, COMPLAINTS & AUDIT
-- ----------------------------------------------------------------------------

-- Entity 8: occupancy_reports
CREATE TABLE occupancy_reports (
    report_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    user_id VARCHAR(36) REFERENCES user_accounts(user_id) ON DELETE SET NULL,
    reporter_type reporter_type_enum NOT NULL,
    reported_state occupancy_state_enum NOT NULL,
    reported_free_2w INTEGER CHECK (reported_free_2w IS NULL OR reported_free_2w >= 0),
    reported_free_4w INTEGER CHECK (reported_free_4w IS NULL OR reported_free_4w >= 0),
    session_hash VARCHAR(64),
    corroboration_count INTEGER NOT NULL DEFAULT 1 CHECK (corroboration_count >= 1),
    is_duplicate_suppressed BOOLEAN NOT NULL DEFAULT FALSE,
    reported_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_classification data_classification_enum NOT NULL
);

CREATE INDEX idx_occ_reports_parking_time ON occupancy_reports(parking_id, reported_at_utc DESC);
CREATE INDEX idx_occ_reports_dedup ON occupancy_reports(parking_id, session_hash, reported_at_utc DESC);

-- Entity 9: occupancy_history
CREATE TABLE occupancy_history (
    history_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    bucket_timestamp_utc TIMESTAMPTZ NOT NULL,
    verified_total_cap INTEGER CHECK (verified_total_cap IS NULL OR verified_total_cap >= 0),
    estimated_occupied INTEGER CHECK (estimated_occupied IS NULL OR estimated_occupied >= 0),
    estimated_available INTEGER,
    estimated_free_pct NUMERIC(5,2),
    confidence_score_pct NUMERIC(5,2) NOT NULL CHECK (confidence_score_pct BETWEEN 0 AND 100),
    uncertainty_pct NUMERIC(5,2) NOT NULL CHECK (uncertainty_pct BETWEEN 0 AND 100),
    prev_state occupancy_state_enum,
    display_status occupancy_state_enum NOT NULL,
    data_classification data_classification_enum NOT NULL
);

CREATE INDEX idx_occ_history_parking_ts ON occupancy_history(parking_id, bucket_timestamp_utc DESC);

-- Entity 17: recommendation_results (Ordered before entry_exit_events for FK linkage)
-- Stores recommendation impressions & navigation clicks (does NOT duplicate check-in events).
CREATE TABLE recommendation_results (
    recommendation_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    session_hash VARCHAR(64),
    origin_zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE SET NULL,
    recommended_parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    vehicle_category_id VARCHAR(16) NOT NULL REFERENCES vehicle_categories(vehicle_category_id),
    rank_position SMALLINT NOT NULL CHECK (rank_position >= 1),
    composite_score NUMERIC(6,4) NOT NULL,
    walking_distance_m INTEGER NOT NULL CHECK (walking_distance_m >= 0),
    driver_clicked_navigate BOOLEAN NOT NULL DEFAULT FALSE,
    created_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rec_results_zone_ts ON recommendation_results(origin_zone_id, created_at_utc DESC);

-- Entity 10: entry_exit_events (Synchronized with CHG-04 & Recommendation FK)
-- Single source of truth for driver confirmations (CHECK_IN), departures (CHECK_OUT),
-- search-time micro-surveys, and 120-minute driver check-in expiration TTL.
CREATE TABLE entry_exit_events (
    event_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    recommendation_id VARCHAR(36) REFERENCES recommendation_results(recommendation_id) ON DELETE SET NULL,
    vehicle_category_id VARCHAR(16) NOT NULL REFERENCES vehicle_categories(vehicle_category_id),
    event_type VARCHAR(16) NOT NULL CHECK (event_type IN ('CHECK_IN', 'CHECK_OUT')),
    actor_user_id VARCHAR(36) REFERENCES user_accounts(user_id) ON DELETE SET NULL,
    actor_role reporter_type_enum NOT NULL,
    source_channel VARCHAR(24) NOT NULL DEFAULT 'VERIFIER' CHECK (source_channel IN ('QR_DRIVER', 'VERIFIER', 'SHOPKEEPER', 'ADMIN')),
    search_time_bucket VARCHAR(16) CHECK (search_time_bucket IS NULL OR search_time_bucket IN ('<2m', '2-5m', '>5m', 'skipped')),
    session_hash VARCHAR(64),
    event_timestamp_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at_utc TIMESTAMPTZ,
    data_classification data_classification_enum NOT NULL,
    CONSTRAINT chk_checkin_ttl_consistency CHECK (
        (event_type = 'CHECK_OUT' AND expires_at_utc IS NULL)
        OR (event_type = 'CHECK_IN' AND (expires_at_utc IS NULL OR expires_at_utc > event_timestamp_utc))
    )
);

CREATE INDEX idx_entry_exit_parking_ts ON entry_exit_events(parking_id, event_timestamp_utc DESC);
CREATE INDEX idx_entry_exit_active_ttl ON entry_exit_events(parking_id, expires_at_utc) WHERE event_type = 'CHECK_IN';

-- Entity 11: verification_records
CREATE TABLE verification_records (
    verification_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    auditor_user_id VARCHAR(36) NOT NULL REFERENCES user_accounts(user_id) ON DELETE RESTRICT,
    signage_present BOOLEAN NOT NULL,
    carriageway_clearance_ok BOOLEAN NOT NULL,
    street_lit BOOLEAN NOT NULL,
    verified_2w_cap INTEGER CHECK (verified_2w_cap IS NULL OR verified_2w_cap >= 0),
    verified_4w_cap INTEGER CHECK (verified_4w_cap IS NULL OR verified_4w_cap >= 0),
    resulting_legal_status legal_status_enum NOT NULL,
    resulting_verification_status verification_status_enum NOT NULL,
    evidence_url TEXT,
    notes TEXT,
    verified_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Entity 13: complaints (Synchronized with CHG-05)
CREATE TABLE complaints (
    complaint_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    category VARCHAR(40) NOT NULL,
    description TEXT,
    session_hash VARCHAR(64),
    status complaint_status_enum NOT NULL DEFAULT 'Open',
    assigned_to_user_id VARCHAR(36) REFERENCES user_accounts(user_id) ON DELETE SET NULL,
    resolution_notes TEXT,
    created_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at_utc TIMESTAMPTZ,
    CONSTRAINT chk_complaint_cat CHECK (category IN ('Unauthorized_Fee', 'Blocked_Encroached', 'Unsafe_Dark', 'Wrong_Location'))
);

CREATE INDEX idx_complaints_parking_status ON complaints(parking_id, status);
CREATE INDEX idx_complaints_circuit_breaker ON complaints(parking_id, category, created_at_utc DESC);

-- ----------------------------------------------------------------------------
-- 5. TRAFFIC BENCHMARKS, DEMAND, FORECASTS & AUDIT LOGS
-- ----------------------------------------------------------------------------

-- Entity 14: traffic_observations
CREATE TABLE traffic_observations (
    record_id VARCHAR(24) PRIMARY KEY,
    dataset_category VARCHAR(60) NOT NULL,
    location_or_metric VARCHAR(120) NOT NULL,
    zone_id VARCHAR(20) REFERENCES parking_zones(zone_id) ON DELETE SET NULL,
    survey_year_or_period VARCHAR(60) NOT NULL,
    metric_name VARCHAR(120) NOT NULL,
    value NUMERIC(14,3) NOT NULL,
    unit VARCHAR(40) NOT NULL,
    unit_type VARCHAR(30) NOT NULL CHECK (unit_type IN ('Vehicle_Count', 'PCU', 'ECS', 'Currency_INR_Hr', 'Ratio', 'Sq_Meters', 'Minutes')),
    conflict_note TEXT,
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL
);

-- Entity 15: parking_demand
CREATE TABLE parking_demand (
    demand_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    zone_id VARCHAR(20) NOT NULL REFERENCES parking_zones(zone_id) ON DELETE CASCADE,
    parking_id VARCHAR(32) REFERENCES parking_locations(parking_id) ON DELETE SET NULL,
    observation_date DATE NOT NULL,
    day_type VARCHAR(16) NOT NULL CHECK (day_type IN ('Weekday', 'Weekend', 'Festival')),
    observed_ecs NUMERIC(8,2),
    projected_ecs NUMERIC(8,2),
    data_classification data_classification_enum NOT NULL,
    source_reference TEXT NOT NULL
);

-- Entity 16: prediction_results (Future Scope)
CREATE TABLE prediction_results (
    prediction_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    parking_id VARCHAR(32) NOT NULL REFERENCES parking_locations(parking_id) ON DELETE CASCADE,
    model_name VARCHAR(50) NOT NULL,
    target_timestamp_utc TIMESTAMPTZ NOT NULL,
    predicted_occupancy_pct NUMERIC(5,2) NOT NULL CHECK (predicted_occupancy_pct BETWEEN 0 AND 100),
    prediction_confidence_pct NUMERIC(5,2) NOT NULL CHECK (prediction_confidence_pct BETWEEN 0 AND 100),
    generated_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_classification data_classification_enum NOT NULL DEFAULT 'Estimated Data'
);

-- Entity 18: audit_logs (Immutable Governance Trail)
CREATE TABLE audit_logs (
    audit_id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    table_name VARCHAR(60) NOT NULL,
    record_pk VARCHAR(64) NOT NULL,
    action VARCHAR(16) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    actor_user_id VARCHAR(36),
    old_values JSONB,
    new_values JSONB,
    changed_at_utc TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_table_pk ON audit_logs(table_name, record_pk, changed_at_utc DESC);

-- ----------------------------------------------------------------------------
-- 6. IMMUTABLE AUDIT TRIGGER FOR GOVERNANCE TABLES
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_write_audit_log()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO audit_logs(table_name, record_pk, action, actor_user_id, old_values, new_values)
    VALUES (
        TG_TABLE_NAME,
        COALESCE(NEW.parking_id, OLD.parking_id)::text,
        TG_OP,
        current_setting('app.current_user_id', TRUE),
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_parking_locations
AFTER INSERT OR UPDATE OR DELETE ON parking_locations
FOR EACH ROW EXECUTE FUNCTION fn_write_audit_log();

CREATE TRIGGER trg_audit_parking_capacity
AFTER INSERT OR UPDATE OR DELETE ON parking_capacity
FOR EACH ROW EXECUTE FUNCTION fn_write_audit_log();
