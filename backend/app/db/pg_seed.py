import asyncio
from pathlib import Path

from sqlalchemy import text

from app.db.session import create_session_factory
from data.seed_loader import load_parking_locations

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


async def apply_migrations_and_seed(demo_mode: bool = True) -> int:
    """Apply PostgreSQL_Schema_v2.1 + Migration_008 and upsert Remote_Screened candidates."""
    session_factory = create_session_factory()
    async with session_factory() as session:
        for fname in ("PostgreSQL_Schema_v2.1.sql", "Migration_008_SideLane_Sync.sql"):
            sql_path = MIGRATIONS_DIR / fname
            if sql_path.exists():
                await session.execute(text(sql_path.read_text(encoding="utf-8")))

        locs = load_parking_locations(demo_mode=demo_mode)
        inserted = 0
        for loc in locs:
            if loc.get("entrance_latitude") is None or loc.get("entrance_longitude") is None:
                continue
            await session.execute(
                text(
                    """
                    INSERT INTO parking_locations (
                        parking_id, parking_name, zone_id, parking_type,
                        verification_status, legal_status,
                        entrance_latitude, entrance_longitude, entrance_geom
                    ) VALUES (
                        :pid, :pname, :zone, :ptype,
                        :vstatus, :lstatus,
                        :lat, :lon, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)
                    )
                    ON CONFLICT (parking_id) DO NOTHING
                    """
                ),
                {
                    "pid": loc["parking_id"],
                    "pname": loc["parking_name"],
                    "zone": loc["zone"],
                    "ptype": loc["parking_type"],
                    "vstatus": loc["verification_status"],
                    "lstatus": loc["legal_status"],
                    "lat": loc["entrance_latitude"],
                    "lon": loc["entrance_longitude"],
                },
            )
            inserted += 1
        await session.commit()
        return inserted


if __name__ == "__main__":
    count = asyncio.run(apply_migrations_and_seed(demo_mode=True))
    print(f"Seeded {count} PostGIS parking locations.")
