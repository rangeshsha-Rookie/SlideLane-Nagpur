import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

_REPO_ROOT = str(Path(__file__).resolve().parents[3])
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

from data.seed_loader import load_parking_locations, load_tariffs, load_zones


@dataclass
class InMemoryStore:
    """Stage 2 in-memory operational store (mirrors PostgreSQL_Schema_v2.1 tables)."""

    locations: dict[str, dict[str, Any]] = field(default_factory=dict)
    zones: list[dict[str, Any]] = field(default_factory=list)
    tariffs: list[dict[str, Any]] = field(default_factory=list)
    occupancy_reports: list[dict[str, Any]] = field(default_factory=list)
    entry_exit_events: list[dict[str, Any]] = field(default_factory=list)
    complaints: list[dict[str, Any]] = field(default_factory=list)
    audit_logs: list[dict[str, Any]] = field(default_factory=list)
    staff_users: list[dict[str, Any]] = field(default_factory=list)
    partner_requests: list[dict[str, Any]] = field(default_factory=list)
    feedback_items: list[dict[str, Any]] = field(default_factory=list)

    def reset(self, demo_mode: bool = True) -> None:
        locs = load_parking_locations(demo_mode=demo_mode)
        self.locations = {loc["parking_id"]: loc for loc in locs}
        self.zones = load_zones()
        self.tariffs = load_tariffs()
        self.occupancy_reports = []
        self.entry_exit_events = []
        self.complaints = []
        self.audit_logs = []
        self.staff_users = []
        self.partner_requests = []
        self.feedback_items = []


store = InMemoryStore()
