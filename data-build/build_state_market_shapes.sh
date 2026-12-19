#!/usr/bin/env bash
# DMA and metro shapes clipped to each state (Dec 2026), for the DMA and metro parts ranked inside a state.
# Reads shared/geo/dma.topo.json, metro.topo.json and states.topo.json; writes shared/geo/state_dma/<FIPS>.json and
# shared/geo/state_metro/<FIPS>.json. Rerun after build_boundaries.sh rebuilds those files.
set -euo pipefail
cd "$(dirname "$0")/.."
MS=${MS:-"npx --yes mapshaper@0.6"}
G=shared/geo
rm -rf "$G/state_dma" "$G/state_metro"; mkdir -p "$G/state_dma" "$G/state_metro"
for st in $(python3 -c "import json;t=json.load(open('$G/states.topo.json'));print(' '.join(g['properties']['st'] for g in t['objects']['states']['geometries']))"); do
  $MS -quiet -i "$G/dma.topo.json" "$G/states.topo.json" combine-files -filter "st == '$st'" target=states \
    -clip states target=dma -filter-fields dma_code target=dma -o "$G/state_dma/$st.json" target=dma format=topojson quantization=1e5
  $MS -quiet -i "$G/metro.topo.json" "$G/states.topo.json" combine-files -filter "st == '$st'" target=states \
    -clip states target=metro -filter-fields cbsa_code target=metro -o "$G/state_metro/$st.json" target=metro format=topojson quantization=1e5
done
echo "Clipped shapes: $(ls "$G/state_dma" | wc -l) states (DMAs), $(ls "$G/state_metro" | wc -l) states (metros)"
