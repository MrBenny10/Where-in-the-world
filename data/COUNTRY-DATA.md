# Country curriculum sources

The curriculum covers the 193 UN member states and the two non-member observer states, Palestine and the Holy See (Vatican City). The map additionally shows other areas and territories.

- Supplemental country names, membership, capitals, regions, and borders are adapted from [mledoze/countries](https://github.com/mledoze/countries/tree/5d15c0ff8c87ef2f1f8e944093522d4b2de2dd5b). The supplemental database in `country-curriculum.js` is available under the [Open Database License 1.0](COUNTRY-DATA-ODBL.txt).
- City coordinates and same-country choices use [GeoNames cities500](https://download.geonames.org/export/dump/), distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The archive used to generate this file has SHA-256 `e9e3f0998f786aa2e46aff052adeabab287ce3586d7b0d4acf18428bd707b69f`.
- Country markers use [Natural Earth Admin 0 1:50m v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson), public domain. The map uses generalized borders.
- SVG flags come from [flag-icons v7.6.0](https://github.com/lipis/flag-icons/tree/v7.6.0), distributed under the [MIT license](flags/LICENSE). Supplemental flag clues describe prominent colors unless an individual description is available.

To regenerate the supplemental database, use Python 3 with Pillow and Inkscape. Run `python3 scripts/build-countries.py countries.json cities500.zip ne_50m_admin_0_countries.geojson flag-icons/flags/4x3` with the inputs above. The generator applies documented capital and government-seat overrides, then copies the corresponding flags into the app.
