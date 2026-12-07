"""
Generates the H3 cells at a given resolution that intersect the
US + Canada country geometry — even just a little bit (border-clipping
cells included) — using Natural Earth country boundaries.

Projection-free approach — h3.geo_to_cells works directly on lat/lng:

  1. Download Natural Earth 50m admin-0 countries (public domain),
     extract the full zip to a temp dir (GDAL needs the shapefile
     sidecar files: .shp + .dbf + .shx + .prj together).
     50m (not 110m!) so small Canadian Arctic islands — e.g. Lougheed
     Island and its Queen Elizabeth Islands neighbours — are present.
  2. Keep US + Canada, dissolve into one geometry.
  3. h3.geo_to_cells fills cells whose CENTER is inside the polygon.
     Border-grazing cells are recovered by dilating the filled set one
     ring with h3.grid_disk(k=1): every cell that intersects the large
     country polygon is adjacent to a cell whose center is inside it.
  4. Verify actual geometric intersection with the original geometry
     and keep exactly the touching cells.
  5. Store the H3 indices as BIGINTs in a postgres table.

Caveat: the dilation in step 3 recovers all cells clipping the main
coastline/borders, but a cell containing ONLY a tiny sub-cell islet
(< cell size, far from other land) can still be missed because no
neighbor's center lies inside the polygon. If that matters, raise the
resolution or add back a small polygon buffer.

Dependencies:
    pip install "h3>=4.1" geopandas shapely psycopg2-binary

Usage:
    python -m chargercoverage.data_pipeline.country_boundaries
"""

import io
import os
import shutil
import tempfile
import urllib.request
import zipfile

import h3
import psycopg2
from psycopg2.extras import execute_values
from chargercoverage.db.config import config
import geopandas as gpd
from shapely.ops import unary_union
from shapely.geometry import shape

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

# H3 resolution ("zoom"): 0 (coarsest) .. 15 (finest)
#   res 3: huge cells; res 5: ~253 km²; res 6: ~36 km²; res 8: ~0.7 km²
H3_RESOLUTION = 5

# Return compact cells (fewer, larger cells where fully covered)?
# Applied AFTER the intersection filter, so compaction only merges
# interior groups that are entirely surrounded by kept cells.
COMPACT = False

# Natural Earth 50m admin-0 countries — 110m OMITS most small Arctic
# islands (Queen Elizabeth Islands incl. Lougheed Island), so use 50m.
NE_URL = (
    "https://naciscdn.org/naturalearth/50m/cultural/" "ne_50m_admin_0_countries.zip"
)

# Countries to include (Natural Earth 'NAME' attribute)
COUNTRIES = ["United States of America", "Canada"]

TABLE_NAME = "h3_country_cells"

# ---------------------------------------------------------------------------
# Load country geometry
# ---------------------------------------------------------------------------


def load_country_geometries():
    print(f"Downloading {NE_URL} ...")
    with urllib.request.urlopen(NE_URL) as resp:
        zip_bytes = resp.read()

    # Extract the entire zip: a shapefile consists of several sidecar
    # files (.shp/.shx/.dbf/.prj) that GDAL must be able to read together,
    # so streaming just the .shp out of the archive does not work.
    tmpdir = tempfile.mkdtemp(prefix="ne_50m_")
    try:
        with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
            zf.extractall(tmpdir)
        shp_path = os.path.join(tmpdir, "ne_50m_admin_0_countries.shp")
        gdf = gpd.read_file(shp_path)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    sel = gdf[gdf["NAME"].isin(COUNTRIES)]
    if len(sel) != len(COUNTRIES):
        raise RuntimeError(
            f"Expected {len(COUNTRIES)} features, found {len(sel)}: "
            f"{sel['NAME'].tolist()}"
        )

    geoms = {row["ISO_A2"]: unary_union([row.geometry]) for _, row in sel.iterrows()}
    print(f"Loaded {' + '.join(geoms)}")
    return geoms


# ---------------------------------------------------------------------------
# H3 helpers
# ---------------------------------------------------------------------------


def shapely_to_h3_multipoly(geom):
    """Convert a shapely Polygon/MultiPolygon (lon, lat coords) into an
    h3.LatLngMultiPoly (lat, lng coords, interior rings as holes)."""
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    h3_polys = []
    for poly in polys:
        outer = [(lat, lng) for lng, lat in poly.exterior.coords]
        holes = [[(lat, lng) for lng, lat in ring.coords] for ring in poly.interiors]
        h3_polys.append(h3.LatLngPoly(outer, *holes))
    return h3.LatLngMultiPoly(*h3_polys)


def cell_polygon(index: str):
    """H3 cell index -> shapely Polygon (lon, lat) for intersect tests."""
    ring = [(lng, lat) for lat, lng in h3.cell_to_boundary(index)]
    return shape({"type": "Polygon", "coordinates": [ring]})


def save_cells(cells, country_code):
    """Insert cells (H3 hex strings) as BIGINTs into postgres, tagged
    with their resolution and ISO 3166-1 alpha-2 country code."""
    rows = [(h3.str_to_int(c), H3_RESOLUTION, country_code) for c in cells]
    with psycopg2.connect(**config()) as conn:
        with conn.cursor() as cur:
            cur.execute(f"""CREATE TABLE IF NOT EXISTS {TABLE_NAME} (
                    cell BIGINT NOT NULL, 
                    resolution SMALLINT NOT NULL,
                    country_code CHAR(2) NOT NULL, PRIMARY KEY (cell, country_code),
                    has_road boolean
                )""")
            execute_values(
                cur,
                f"INSERT INTO {TABLE_NAME} (cell, resolution, country_code) VALUES %s "
                "ON CONFLICT (cell, country_code) DO NOTHING",
                rows,
                page_size=10000,
            )
    print(f"Saved {len(rows):,} {country_code} H3 cells to table {TABLE_NAME}")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------


def cells_for_geometry(geom):
    # Step 1: center-based fill directly on the lat/lng geometry —
    # h3 handles the spherical math, no projection needed.
    mpoly = shapely_to_h3_multipoly(geom)
    filled = set(h3.geo_to_cells(mpoly, H3_RESOLUTION))
    print(f"geo_to_cells (center-based fill): {len(filled):,} cells")

    # Step 2: dilate one ring so border-grazing cells become candidates.
    candidates = set()
    for c in filled:
        candidates.update(h3.grid_disk(c, 1))
    print(f"After 1-ring dilation: {len(candidates):,} candidate cells")

    # Step 3: keep only cells that genuinely intersect the geometry.
    cells = [c for c in sorted(candidates) if geom.intersects(cell_polygon(c))]
    print(f"Intersection filter: {len(candidates):,} -> {len(cells):,} cells")

    if COMPACT:
        cells = list(h3.compact_cells(cells))
        print(f"After compaction: {len(cells):,} cells")
    return cells


def main():
    # Cells are computed per country so each row carries its ISO code;
    # border cells touching both countries are stored once per country.
    for iso, geom in load_country_geometries().items():
        print(f"--- {iso} ---")
        save_cells(cells_for_geometry(geom), iso)


if __name__ == "__main__":
    main()
