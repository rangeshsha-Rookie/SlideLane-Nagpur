import math
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Optional


@dataclass
class OccupancyEstimate:
    """Result of time-decayed occupancy calculation."""

    occupancy_pct: Optional[float]
    state: str
    confidence: float
    is_stale: bool
    uses_hourly_prior: bool


def compute_decay_weight(age_minutes: float, half_life_min: float = 20.0) -> float:
    """Exponential time-decay weight: w = 0.5 ** (age / half_life)."""
    if age_minutes <= 0:
        return 1.0
    return 0.5 ** (age_minutes / half_life_min)


def classify_occupancy_state(
    occupancy_pct: Optional[float],
    previous_state: Optional[str] = None,
) -> str:
    """Classify occupancy percentage with 5% hysteresis band to prevent flicker."""
    if occupancy_pct is None:
        return "UNKNOWN"
    pct = max(0.0, min(100.0, occupancy_pct))

    if previous_state == "AVAILABLE" and pct < 65.0:
        return "AVAILABLE"
    if previous_state == "FILLING" and 55.0 <= pct < 90.0:
        return "FILLING"
    if previous_state == "FULL" and pct >= 85.0:
        return "FULL"

    if pct < 60.0:
        return "AVAILABLE"
    if pct < 88.0:
        return "FILLING"
    return "FULL"


def estimate_occupancy(
    reports: list[dict],
    capacity: Optional[int],
    now: Optional[datetime] = None,
    half_life_min: float = 20.0,
    stale_cutoff_min: float = 30.0,
    hourly_prior_pct: Optional[float] = None,
    previous_state: Optional[str] = None,
) -> OccupancyEstimate:
    """Compute time-decayed occupancy from active non-expired reports.

    Each report dict expects:
      - reported_pct: float (0..100) or occupied_count: int
      - reporter_weight: float (0..1)
      - created_at: datetime (UTC)
      - expires_at_utc: Optional[datetime]
    """
    now = now or datetime.now(timezone.utc)
    if capacity is not None and capacity <= 0:
        return OccupancyEstimate(None, "UNKNOWN", 0.0, True, False)

    weighted_sum = 0.0
    weight_total = 0.0
    latest_staff: Optional[tuple[datetime, float, float]] = None

    for rep in reports:
        exp = rep.get("expires_at_utc")
        if exp is not None and exp <= now:
            continue
        created_at = rep["created_at"]
        age_min = (now - created_at).total_seconds() / 60.0
        if age_min > stale_cutoff_min or age_min < 0:
            continue

        pct = rep.get("reported_pct")
        if pct is None and rep.get("occupied_count") is not None and capacity:
            pct = (rep["occupied_count"] / capacity) * 100.0
        if pct is None:
            continue
        pct = max(0.0, min(100.0, float(pct)))

        rep_weight = float(rep.get("reporter_weight", 0.7))
        if rep.get("reporter_role") in ("shopkeeper", "paid_attendant") and age_min <= 15.0:
            if latest_staff is None or created_at >= latest_staff[0]:
                latest_staff = (created_at, pct, rep_weight)

        w = compute_decay_weight(age_min, half_life_min) * rep_weight
        weighted_sum += pct * w
        weight_total += w

    if latest_staff is not None:
        _, staff_pct, staff_weight = latest_staff
        est_pct = round(staff_pct, 1)
        confidence = round(min(1.0, max(staff_weight, 0.85)), 2)
        return OccupancyEstimate(
            est_pct,
            classify_occupancy_state(est_pct, previous_state),
            confidence,
            False,
            False,
        )

    if weight_total <= 0.0:
        if hourly_prior_pct is not None:
            prior = max(0.0, min(100.0, float(hourly_prior_pct)))
            return OccupancyEstimate(
                round(prior, 1),
                classify_occupancy_state(prior, previous_state),
                0.25,
                True,
                True,
            )
        return OccupancyEstimate(None, "UNKNOWN", 0.0, True, False)

    est_pct = round(weighted_sum / weight_total, 1)
    confidence = round(min(1.0, weight_total / 1.5), 2)
    return OccupancyEstimate(
        est_pct,
        classify_occupancy_state(est_pct, previous_state),
        confidence,
        False,
        False,
    )
