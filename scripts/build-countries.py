"""Build the supplemental country curriculum from pinned datasets and flag-icons."""
import argparse
import colorsys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import csv
from io import BytesIO
import json
from pathlib import Path
import re
from shutil import copyfile
from subprocess import check_output, DEVNULL
import unicodedata
import zipfile

from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("countries", type=Path)
parser.add_argument("cities", type=Path, help="GeoNames cities500.zip")
parser.add_argument("atlas", type=Path, help="Natural Earth Admin 0 1:50m GeoJSON")
parser.add_argument("flags", type=Path, help="flag-icons flags/4x3 directory")
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
starter_codes = set(re.findall(r"^  \['([A-Z]{2})','", (root / "geography.js").read_text(), re.M))
source = [row for row in json.loads(args.countries.read_text()) if row["unMember"] or row["cca2"] in {"PS", "VA"}]
assert len(source) == 195
names = {row["cca3"]: row["name"]["common"] for row in source}
atlas = {row["properties"]["ISO_A2_EH"]: row["properties"] for row in json.loads(args.atlas.read_text())["features"]}
cities = defaultdict(list)
with zipfile.ZipFile(args.cities) as archive, archive.open("cities500.txt") as stream:
    for row in csv.reader((line.decode() for line in stream), delimiter="\t"):
        if row[7] in {"PPL", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLC", "PPLG"}:
            cities[row[8]].append(row)

region_codes = {"Africa": "AF", "Asia": "AS", "Europe": "EU", "Oceania": "OC"}
southern = {"Argentina", "Bolivia", "Brazil", "Chile", "Colombia", "Ecuador", "Guyana", "Paraguay", "Peru", "Suriname", "Uruguay", "Venezuela"}
capital_points = {"IL": [35.22, 31.78], "PS": [35.20, 31.90], "LK": [79.92, 6.89]}
capital_names = {"LK": "Sri Jayawardenepura Kotte", "SZ": "Mbabane"}
capital_notes = {
    "BJ": "Porto-Novo is the official capital. Cotonou is the seat of the government.",
    "BO": "Sucre is the constitutional capital. The government sits in La Paz.",
    "CH": "Bern is Switzerland’s federal city and seat of government.",
    "CI": "Yamoussoukro is the official capital. Many government offices are in Abidjan.",
    "IL": "Israel designates Jerusalem as its capital and seats its government there. The city’s status is disputed.",
    "LK": "Sri Jayawardenepura Kotte is the legislative capital. Colombo remains a major administrative center.",
    "MC": "Monaco is a city-state with no separate capital city.",
    "NL": "Amsterdam is the capital. The government and parliament meet in The Hague.",
    "NR": "Nauru has no official capital. Government offices are in Yaren district.",
    "PS": "Ramallah is the Palestinian Authority’s administrative seat. Palestine claims East Jerusalem as its capital.",
    "SG": "Singapore is a city-state. Singapore is also the name of its capital.",
    "SZ": "Mbabane is the administrative capital. Lobamba is the royal and legislative capital.",
    "VA": "Vatican City is a city-state with no separate capital city.",
}
flag_notes = {
    "LK": "A gold lion and sword on maroon, beside green and orange bands.",
    "NR": "A narrow yellow stripe crosses a blue field, with a white star just below it.",
    "VA": "Yellow and white vertical halves, with the crossed keys and papal tiara on the white half.",
}
capital_questions = {
    "BO": "What is Bolivia’s constitutional capital?",
    "CH": "Which city is Switzerland’s federal seat?",
    "IL": "Which city does Israel designate as its capital?",
    "LK": "What is Sri Lanka’s legislative capital?",
    "NR": "Which district is Nauru’s seat of government?",
    "PS": "Where is the Palestinian Authority’s administrative seat?",
    "SZ": "What is Eswatini’s administrative capital?",
}


def normalized(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if c.isascii() and c.isalnum())


def color_name(red, green, blue):
    hue, saturation, brightness = colorsys.rgb_to_hsv(red / 255, green / 255, blue / 255)
    if brightness < .19:
        return "black"
    if saturation < .16:
        return "white" if brightness > .80 else "gray"
    degrees = hue * 360
    if degrees < 15 or degrees >= 345:
        return "red"
    if degrees < 43:
        return "orange"
    if degrees < 72:
        return "yellow"
    if degrees < 165:
        return "green"
    if degrees < 260:
        return "blue"
    if degrees < 305:
        return "purple"
    return "pink"


def flag_hint(path):
    rendered = check_output(["inkscape", str(path), "--export-type=png", "--export-width=64",
                             "--export-filename=-"], stderr=DEVNULL)
    pixels = Image.open(BytesIO(rendered)).convert("RGBA")
    channels = iter(pixels.tobytes())
    histogram = Counter(color_name(r, g, b) for r, g, b, alpha in zip(channels, channels, channels, channels) if alpha > 127)
    top = [color for color, count in histogram.most_common(4) if count >= sum(histogram.values()) * .06]
    return "Main colors: " + ", ".join(top) + "."


def course_row(row):
    code = row["cca2"]
    name = row["name"]["common"]
    capital = capital_names.get(code, row["capital"][0])
    label = atlas[code]
    neighbors = [names[item] for item in row["borders"] if item in names]
    area = row["subregion"] or row["region"]
    if neighbors:
        hint = f"In {area}. Neighbors include {', '.join(neighbors[:3])}."
    else:
        hint = f"In {area}. Its {'seat of government' if code == 'NR' else 'capital'} is {capital}."
    options = cities[code]
    normalized_capital = normalized(capital)
    match = next((city for city in options if normalized_capital in {normalized(city[1]), normalized(city[2])}), None)
    if match is None:
        match = next((city for city in options if city[7] == "PPLC"), None)
    point = capital_points.get(code)
    if point is None:
        assert match is not None, (code, capital)
        point = [round(float(match[5]), 4), round(float(match[4]), 4)]
    nearby = {}
    for city in sorted(options, key=lambda city: int(city[14] or 0), reverse=True):
        city_key = normalized(city[1])
        if city is not match and city_key != normalized_capital:
            nearby.setdefault(city_key, city[1])
    distractors = [] if code in {"MC", "SG", "VA"} else list(nearby.values())[:4]
    flag = args.flags / (code.lower() + ".svg")
    target_flag = root / "data" / "flags" / flag.name
    copyfile(flag, target_flag)
    region = region_codes.get(row["region"], "SA" if name in southern else "NA")
    result = dict(id=code, name=name, capital=capital, region=region,
                  lon=round(label["LABEL_X"], 4), lat=round(label["LABEL_Y"], 4),
                  hint=hint, flagHint=flag_notes[code] if code in flag_notes else flag_hint(flag), capitalPoint=point, capitalCities=distractors,
                  capitalFact=capital_notes.get(code, f"{capital} is the capital of {name}."))
    if code in capital_questions:
        result["capitalQuestion"] = capital_questions[code]
    return result


additional = sorted((row for row in source if row["cca2"] not in starter_codes), key=lambda row: row["name"]["common"])
with ThreadPoolExecutor(max_workers=8) as workers:
    records = list(workers.map(course_row, additional))
target = root / "data" / "country-curriculum.js"
target.write_text("// Generated by scripts/build-countries.py. See data/COUNTRY-DATA.md.\nexport const additionalCountries = [\n" +
                  "".join("  " + json.dumps(row, ensure_ascii=False, separators=(", ", ": ")) + ",\n" for row in records) + "];\n")
print(f"{len(records)} additional countries")
