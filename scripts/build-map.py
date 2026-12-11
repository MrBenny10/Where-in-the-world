"""Generate lightweight Equal Earth paths from Natural Earth countries GeoJSON."""
import argparse
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("geojson", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
source = json.loads(args.geojson.read_text())


def project(lon, lat):
    latitude = math.asin(math.sqrt(3) / 2 * math.sin(math.radians(lat)))
    t2, t6 = latitude ** 2, latitude ** 6
    x = (2 * math.sqrt(3) * math.radians(lon) * math.cos(latitude)
         / (3 * (1.340264 - .24378 * t2 + t6 * (.00606 + .031006 * t2))))
    y = latitude * (1.340264 - .08126 * t2 + t6 * (.000893 + .003796 * t2))
    return round(480 + x * 170, 1), round(230 - y * 170, 1)


def path(points, close=False):
    return "M" + " ".join(f"{x:g},{y:g}" for x, y in points) + ("Z" if close else "")


countries = []
for feature in source["features"]:
    properties = feature["properties"]
    geometry = feature["geometry"]
    polygons = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"]
    # Some dependent areas share a country code in ISO_A2_EH.
    code = properties["ISO_A2"]
    if len(code) != 2:
        code = properties["ISO_A2_EH"] if properties["TYPE"] in ("Sovereign country", "Country") else "-99"
    if len(code) != 2:
        code = properties["ADM0_A3"]
    label = properties["NAME_EN"]
    shape = "".join(path((project(lon, lat) for lon, lat in ring), True)
                    for polygon in polygons for ring in polygon)
    countries.append([code, shape, label, *project(properties["LABEL_X"], properties["LABEL_Y"]), properties["LABELRANK"], properties["CONTINENT"]])

grid = "".join(path(project(lon, lat) for lat in range(-90, 91, 3)) for lon in range(-180, 181, 30))
grid += "".join(path(project(lon, lat) for lon in range(-180, 181, 3)) for lat in range(-60, 61, 30))
args.output.write_text(json.dumps({"countries": countries, "grid": grid}, separators=(",", ":"), ensure_ascii=False) + "\n")
