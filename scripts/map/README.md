# Route comparison data

`public/data/map/alternatives.geojson` contains 30 precomputed, directional routes for the six development tariff stops. The browser selects an exact `from` / `to` pair locally and never calls a routing provider.

Source: Valhalla / OpenStreetMap, ODbL-1.0. Snapshot date, routing profile and access points are recorded in the collection metadata. Access points are on nearby public streets rather than the toll-road deck. Reverse directions have independent geometry and travel times.

The snapshot avoids sections of the supplied YULA geometry and was checked for `summary.has_toll=false` and absence of named YULA maneuvers. Times are estimates without live traffic. This is reference map information, not turn-by-turn guidance or a guarantee of current road access. The toll prices and paid-road metrics remain the existing development data from `tariffs.json`.

When stops or the road network change, regenerate/review every affected ordered pair using the recorded access points and an automobile route excluding YULA and tolled segments. Save the full road geometry, routing-engine distance and time, bilingual label, `price: 0` and `hasToll: false`. Never substitute the full route, draw straight connectors, or reverse the other direction as a fallback. Missing/invalid data is shown as unavailable.

Verify with `node --experimental-strip-types --test scripts/map/*.test.mjs scripts/tariffs/*.test.mjs`.

The selected route defaults to Butovo → Zheleznodorozhny. Butovo marks the western road entrance, so the full selected trip covers the entire carriageway in either direction. Toll-free alternatives use the corresponding western public-road access point.

## Interactive startup

The local road sources and markers are added on `style.load`. Interaction starts
after their first rendered frame; it does not wait for every basemap tile or the
global `idle` event. Basemap resource errors are logged without destroying the map.
The 45-second startup deadline is independent of the page loader's 14-second
deadline. A timeout of the page loader never cancels a map attempt or a ready map.
Fatal startup errors remain retryable. `data-map-error` distinguishes `webgl`,
`timeout` and `load`; the console retains the underlying error under `[RDT map]`.
Consent withdrawal still removes the map and aborts local startup requests.
