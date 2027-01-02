# Where in the World?

A mobile-first geography learning app for adult beginners. Study before practicing, build a daily habit in short sessions, and learn the geography of a destination before a trip.

## What you can learn

- Open straight into Quick start. Study three country cards, take a short quiz on the same facts, then continue with the next set. Find the full curriculum under Learn. Quiz questions build in difficulty, and capital choices use cities in the same country. Tap land or a marker to answer map questions, or switch to text clues.

- Start with the seven continents and five oceans, then practice countries, capitals and flags. The beginner units cover 34 countries. The Countries tab adds short regional sets for all 195 countries in the curriculum.
- Explore 242 Natural Earth map features through the interactive Equal Earth map or the searchable browser-native place selector. Pinch or use the zoom buttons, drag to pan, and tap the globe to return to the full map. Lesson countries have location notes, capitals, and flags.
- Take a seven-question daily challenge in about five minutes. There’s no timer, and hints are available throughout.
- Review missed cards in the same session and in the review queue. Unaided correct answers move a card through intervals of 1, 3, 7, 14 and 30 days. Wrong or hinted answers make it due again.
- Choose one of 195 destinations in Travel mode, study its map location, flag and capital, then practice all three.
- Follow your streak, XP, answer accuracy, completed lessons, activity and achievements. Progress stays in this browser’s local storage and is erased if you clear the site’s data.

## Run locally

From the repository root, run `npm start` with Python 3 installed, then visit [localhost:3000](http://localhost:3000). Serve over HTTP so that JavaScript modules and the JSON map can load. No package install, API keys, build step or backend is needed. Run `npm test` with Node.js 20+ for the automated curriculum, map, scheduling and storage checks.

## Publish on GitHub Pages

After merging, go to **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, then save. GitHub Pages serves the files directly. The app uses relative asset URLs and hash navigation so deep links also work under the repository path.

## Geography sources

- The curriculum covers the 193 UN member states plus Palestine and Vatican City. See the [country dataset sources and licenses](data/COUNTRY-DATA.md). The app teaches capital and government-seat facts for every country and omits city-choice questions where there is no distinct capital city or credible same-country distractor.

- Political boundaries and coastlines come from [Natural Earth 1:50m Admin 0 Countries v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson), published in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The map generalizes borders and coastlines at world scale, omits some small islands, and can differ from other sources in disputed areas. The map includes territories in addition to countries.
- Country flags come from [flag-icons v7.6.0](https://github.com/lipis/flag-icons/tree/v7.6.0), distributed under the [MIT license](data/flags/LICENSE).
- The lesson notes and question hints are maintained in `geography.js`. The app uses the seven-continent model and treats Oceania as a region that includes Australia, New Zealand and Pacific islands.

To rebuild the map, download the pinned [Natural Earth GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson), then run `python3 scripts/build-map.py ne_50m_admin_0_countries.geojson data/map.json`.

Travel → United States → Learn U.S. states includes all 50 states across the nine Census divisions. State boundaries come from the U.S. Census Bureau via [us-atlas 3.0.1](https://github.com/topojson/us-atlas). The Albers map uses insets for Alaska and Hawaii.
