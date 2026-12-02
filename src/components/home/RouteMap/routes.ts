import type { FeatureCollection, Feature, LineString, MultiLineString, Position } from "geojson";
type Locale = "ru" | "en";
type Label = Record<Locale, string>;
export type RouteData = FeatureCollection<LineString | MultiLineString, { id: string; label: Label }>;
export type Gantry = {
  id: string;
  coordinates: [number, number];
  label: Label;
  section: Label;
  carriageway: "outer" | "inner";
  picket: string;
  kilometer: string;
  note?: Label;
};

export type TariffRoute = { from: string; to: string; fromLabel: string; toLabel: string; distanceKm: number | null; durationMinutes: number | null; price: number | null };
export type TariffStops = {
  version: number;
  roadStart: Position;
  roadEnd: Position;
  stops: { id: string; coordinates: Position }[];
};

export function buildTariffPath(road: RouteData, stops: TariffStops) {
  const validPoint = (point: Position) => Array.isArray(point) && point.length === 2
    && point.every(Number.isFinite) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 85;
  if (stops?.version !== 1 || !validPoint(stops.roadStart) || !validPoint(stops.roadEnd)
    || !Array.isArray(stops.stops) || stops.stops.length < 2
    || stops.stops.some(stop => !stop?.id || !validPoint(stop.coordinates))
    || new Set(stops.stops.map(stop => stop.id)).size !== stops.stops.length) {
    throw new Error("Invalid tariff stops");
  }

  // Order the existing road fragments without drawing any connections outside the toll road.
  const graph = new Map<string, { point: Position; edges: Map<string, number> }>();
  const distance = (a: Position, b: Position) => Math.hypot(
    (a[0] - b[0]) * Math.cos((a[1] + b[1]) * Math.PI / 360), a[1] - b[1],
  );
  for (const feature of road.features) {
    const lines = feature.geometry.type === "LineString" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    for (const line of lines) {
      for (const point of line) {
        const key = point.join(",");
        if (!graph.has(key)) graph.set(key, { point, edges: new Map() });
      }
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i];
        const weight = distance(a, b);
        graph.get(a.join(","))!.edges.set(b.join(","), weight);
        graph.get(b.join(","))!.edges.set(a.join(","), weight);
      }
    }
  }
  const nearest = (point: Position, points: Position[]) => points.reduce((best, candidate, index) =>
    distance(point, candidate) < distance(point, points[best]) ? index : best, 0);
  const points = [...graph.values()].map(node => node.point);
  if (!points.length) throw new Error("Missing toll road geometry");
  const start = points[nearest(stops.roadStart, points)].join(",");
  const end = points[nearest(stops.roadEnd, points)].join(",");
  const findPath = (fromKey: string, toKey: string) => {
    const pending = new Set(graph.keys());
    const costs = new Map<string, number>([[fromKey, 0]]);
    const previous = new Map<string, string>();
    while (pending.size) {
      let next: string | undefined;
      let cost = Infinity;
      for (const key of pending) {
        const candidate = costs.get(key) ?? Infinity;
        if (candidate < cost) { next = key; cost = candidate; }
      }
      if (!next || next === toKey) break;
      pending.delete(next);
      for (const [neighbor, weight] of graph.get(next)!.edges) {
        if (pending.has(neighbor) && cost + weight < (costs.get(neighbor) ?? Infinity)) {
          costs.set(neighbor, cost + weight);
          previous.set(neighbor, next);
        }
      }
    }
    if (fromKey === toKey || !previous.has(toKey)) throw new Error("Disconnected toll road endpoints");
    const path = [graph.get(toKey)!.point];
    for (let key = toKey; key !== fromKey;) {
      key = previous.get(key)!;
      path.push(graph.get(key)!.point);
    }
    return path.reverse();
  };
  const path = findPath(start, end);
  // The other western endpoint belongs to the opposite carriageway of the same road.
  const reverseStart = [...graph].filter(([key, node]) => key !== start && node.edges.size === 1
    && distance(node.point, stops.roadStart) < 0.002)
    .sort((a, b) => distance(a[1].point, stops.roadStart) - distance(b[1].point, stops.roadStart))[0]?.[0];
  const reversePath = reverseStart ? findPath(reverseStart, end) : path;

  const mapStops = (points: Position[]) => {
    const indices = new Map<string, number>();
    let previousIndex = -1;
    for (const stop of stops.stops) {
      const index = nearest(stop.coordinates, points);
      if (index <= previousIndex) throw new Error("Tariff stops must follow the toll road order");
      indices.set(stop.id, index);
      previousIndex = index;
    }
    return indices;
  };
  return { path, indices: mapStops(path), reversePath, reverseIndices: mapStops(reversePath) };
}

export function getSelectedTariffRoute(tariffPath: ReturnType<typeof buildTariffPath>, selection: TariffRoute | null, gantries: Gantry[]) {
  const from = selection ? tariffPath.indices.get(selection.from) : undefined;
  const to = selection ? tariffPath.indices.get(selection.to) : undefined;
  const gantryIds = new Set<string>();
  if (from === undefined || to === undefined || from === to) return { coordinates: [], gantryIds };

  const forward = from < to;
  const path = forward ? tariffPath.path : tariffPath.reversePath;
  const indices = forward ? tariffPath.indices : tariffPath.reverseIndices;
  const first = indices.get(selection!.from)!;
  const last = indices.get(selection!.to)!;
  const lower = Math.min(first, last), upper = Math.max(first, last);
  const coordinates = path.slice(lower, upper + 1);
  if (!forward) coordinates.reverse();

  // Compare positions along the full carriageway, so gates before/after the route stay inactive.
  // The supplied GPS coordinates remain unchanged, including points beside the road deck.
  for (const gantry of gantries) {
    if (gantry.carriageway !== (forward ? "outer" : "inner")) continue;
    const longitudeScale = Math.cos(gantry.coordinates[1] * Math.PI / 180);
    let closestDistance = Infinity;
    let position = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const x = (a[0] - gantry.coordinates[0]) * longitudeScale;
      const y = a[1] - gantry.coordinates[1];
      const dx = (b[0] - a[0]) * longitudeScale, dy = b[1] - a[1];
      const lengthSquared = dx * dx + dy * dy;
      const fraction = lengthSquared ? Math.max(0, Math.min(1, -(x * dx + y * dy) / lengthSquared)) : 0;
      const distanceSquared = (x + fraction * dx) ** 2 + (y + fraction * dy) ** 2;
      if (distanceSquared < closestDistance) {
        closestDistance = distanceSquared;
        position = i - 1 + fraction;
      }
    }
    if (position >= lower && position <= upper) gantryIds.add(gantry.id);
  }
  return { coordinates, gantryIds };
}


export type AlternativeProperties = {
  id: string; from: string; to: string; label: Label;
  distanceKm: number; durationMinutes: number; price: 0; hasToll: false;
};
export type AlternativeRoute = Feature<LineString, AlternativeProperties>;
export type Alternatives = FeatureCollection<LineString, AlternativeProperties>;
export const emptyRoutes = (): FeatureCollection<LineString> => ({ type: "FeatureCollection", features: [] });

export function validateAlternatives(value: unknown, stopIds: string[]): Alternatives {
  const data = value as Alternatives;
  if (data?.type !== "FeatureCollection" || !Array.isArray(data.features)) throw Error("Invalid alternatives");
  const keys = new Set<string>();
  for (const f of data.features) {
    const p = f?.properties;
    const key = p?.from + ":" + p?.to;
    if (f?.type !== "Feature" || f.geometry?.type !== "LineString" || f.geometry.coordinates.length < 2
      || !p || !stopIds.includes(p.from) || !stopIds.includes(p.to) || p.from === p.to || keys.has(key)
      || !p.label?.ru || !p.label?.en || !Number.isFinite(p.distanceKm) || p.distanceKm <= 0
      || !Number.isFinite(p.durationMinutes) || p.durationMinutes <= 0 || p.hasToll !== false || p.price !== 0
      || f.geometry.coordinates.some(c => !Array.isArray(c) || c.length !== 2 || !c.every(Number.isFinite)
        || Math.abs(c[0]) > 180 || Math.abs(c[1]) > 85)) throw Error("Invalid alternative route");
    keys.add(key);
  }
  return data;
}

export function getAlternativeRoute(data: Alternatives | null, selection: TariffRoute | null): AlternativeRoute | null {
  if (!selection || selection.from === selection.to) return null;
  return data?.features.find(f => f.properties.from === selection.from && f.properties.to === selection.to) ?? null;
}

export function readTariffRoute(data?: Record<string, string | undefined>): TariffRoute | null {
  if (!data?.routeFrom || !data.routeTo || !data.routeFromLabel || !data.routeToLabel) return null;
  const number = (value: string | undefined) => value !== undefined && value.trim() !== ""
    && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  return { from: data.routeFrom, to: data.routeTo, fromLabel: data.routeFromLabel, toLabel: data.routeToLabel,
    distanceKm: number(data.routeDistance), durationMinutes: number(data.routeDuration), price: number(data.routePrice) };
}
