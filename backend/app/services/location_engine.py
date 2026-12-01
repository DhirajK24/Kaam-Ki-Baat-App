"""Location catalog and Haversine distance engine."""

from dataclasses import dataclass
import math
from typing import Dict, List, Optional, Tuple

from app.dictionaries.multilingual import CITY_ALIASES


@dataclass(frozen=True)
class CityInfo:
    name: str
    latitude: float
    longitude: float
    aliases: Tuple[str, ...]


SEEDED_CITIES: List[CityInfo] = [
    CityInfo(name=canonical, latitude=lat, longitude=lon, aliases=tuple(aliases))
    for canonical, (_, lat, lon, aliases) in CITY_ALIASES.items()
]

_CITY_LOOKUP: Dict[str, CityInfo] = {c.name.lower(): c for c in SEEDED_CITIES}


def list_seeded_cities() -> List[Dict[str, object]]:
    """Return seeded city metadata for frontend dropdowns."""
    return [
        {"name": c.name, "latitude": c.latitude, "longitude": c.longitude}
        for c in SEEDED_CITIES
    ]


def resolve_city(city_name: Optional[str]) -> Optional[CityInfo]:
    """Match a city string or known alias to a canonical CityInfo."""
    if not city_name:
        return None
    cleaned = city_name.strip().lower()
    if cleaned in _CITY_LOOKUP:
        return _CITY_LOOKUP[cleaned]
    for city in SEEDED_CITIES:
        if any(alias in cleaned or cleaned in alias for alias in city.aliases):
            return city
    return None


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance in kilometers between two coordinates."""
    earth_radius_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(earth_radius_km * c, 1)


def evaluate_location(
    worker_city: Optional[str],
    worker_lat: Optional[float],
    worker_lon: Optional[float],
    job_city: str,
    job_locality: Optional[str],
    job_lat: Optional[float],
    job_lon: Optional[float],
) -> Tuple[Optional[float], Optional[float], str]:
    """
    Evaluate location proximity without fabricating exact distances.

    Returns:
        (normalized_score_0_to_1_or_None, exact_distance_km_or_None, distance_type)
        distance_type is one of: "exact_coords", "city_match", "city_mismatch", "unknown"
    """
    has_worker_coords = worker_lat is not None and worker_lon is not None
    has_job_coords = job_lat is not None and job_lon is not None

    if has_worker_coords and has_job_coords:
        dist = haversine_km(worker_lat, worker_lon, job_lat, job_lon)  # type: ignore[arg-type]
        if dist <= 3.0:
            score = 1.0
        elif dist <= 10.0:
            score = 0.85
        elif dist <= 25.0:
            score = 0.65
        elif dist <= 50.0:
            score = 0.4
        else:
            score = 0.1
        return score, dist, "exact_coords"

    if worker_city:
        w_resolved = resolve_city(worker_city)
        j_resolved = resolve_city(job_city)
        w_norm = (w_resolved.name if w_resolved else worker_city).strip().lower()
        j_norm = (j_resolved.name if j_resolved else job_city).strip().lower()
        if w_norm == j_norm:
            return 0.9, None, "city_match"
        if job_locality and w_norm in job_locality.lower():
            return 0.9, None, "city_match"
        return 0.1, None, "city_mismatch"

    return None, None, "unknown"
