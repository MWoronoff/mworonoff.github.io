#!/usr/bin/env bash
# ZIP (ZCTA) boundaries for each state, for ZIPs ranked inside a state (Dec 2026). The same Census file and steps as
# step 4 of build_boundaries.sh, written to shared/geo/zip/state/<state FIPS>.json; nothing else is touched.
set -euo pipefail
cd "$(dirname "$0")/.."
WORK=data-build/tmp; OUT=shared/geo; mkdir -p "$WORK" "$OUT/zip/state"
MS="npx --yes mapshaper@0.6"
URL=https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_zcta520_500k.zip
NAME=$(basename "$URL" .zip)
[ -d "$WORK/$NAME" ] || { curl -sSfL "$URL" -o "$WORK/$NAME.zip"; unzip -qo "$WORK/$NAME.zip" -d "$WORK/$NAME"; }
$MS "$WORK/$NAME/$NAME.shp" -each "zip=String(ZCTA5CE20)" \
  -join data-build/geo/zip_geo.csv keys=zip,zip string-fields=zip,dma_code,cbsa_code,county_fips \
  -filter "dma_code != null" -filter-fields zip,dma_code,cbsa_code,cbsa_type,county_fips \
  -simplify 8% keep-shapes -o "$WORK/zcta_joined_state.json" format=geojson
rm -f "$OUT"/zip/state/*.json
$MS "$WORK/zcta_joined_state.json" -filter "county_fips != null && county_fips.length == 5 && county_fips.slice(0,2) < '57'" -each "state_fips=county_fips.slice(0,2)" -split state_fips \
  -o "$OUT/zip/state/" format=topojson singles quantization=1e5
echo "State ZIP boundary files: $(ls "$OUT/zip/state" | wc -l)"
