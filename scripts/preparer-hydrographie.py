"""Allège Natural Earth 10m (domaine public) pour public/hydrographie.

Sources :
https://naciscdn.org/naturalearth/10m/physical/ne_10m_rivers_lake_centerlines.zip
https://naciscdn.org/naturalearth/10m/physical/ne_10m_lakes.zip
https://naciscdn.org/naturalearth/10m/physical/ne_10m_coastline.zip

Les noms modernes sont retirés. Le Nil, de Khartoum au delta (bras de Rosette
et de Damiette), est marqué role=nil pour être renforcé à l'écran.
"""

from __future__ import annotations

import json
from pathlib import Path

import shapefile
from shapely.geometry import mapping, shape
from shapely.ops import transform

SORTIE = Path(__file__).resolve().parents[1] / "public" / "hydrographie"
NOMS_NIL = {"Nile", "Rosetta Branch", "Damietta Branch"}
LACS_GARDES = {"Lake Nasser", "Lake Victoria", "Lake Tana"}


def arrondir(geom, decimales: int = 3):
    return transform(lambda x, y, z=None: (round(x, decimales), round(y, decimales)), geom)


def ecrire(nom: str, features: list[dict]) -> None:
    chemin = SORTIE / nom
    chemin.write_text(
        json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"{nom}: {len(features)} entités, {chemin.stat().st_size // 1024} Kio")


def geometrie(sr):
    try:
        return shape(sr.shape.__geo_interface__)
    except Exception:
        return None
