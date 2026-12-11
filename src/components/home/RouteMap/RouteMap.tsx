import { useEffect, useRef, useState } from "preact/hooks";
import { openConsentSettings, readConsent } from "../../../lib/privacy/consent";
import { useCookieConsentState } from "../../../lib/privacy/useCookieConsent";
import type { AddLayerObject, GeoJSONSource, Map as MapLibreMap, Popup, StyleSpecification } from "maplibre-gl";
import type { FeatureCollection, LineString, Point, Position } from "geojson";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import routeIcon from "../../../assets/icons/home/route.svg?url";
import endpointPin from "../../../assets/pages/home/map/endpoint-pin.svg?raw";
import gantryIcon from "../../../assets/pages/home/map/gantry.svg?url";
import previewDesktopRu from "../../../assets/pages/home/map/route-preview-desktop-ru.webp?url";
import previewMobileRu from "../../../assets/pages/home/map/route-preview-mobile-ru.webp?url";
import previewDesktopEn from "../../../assets/pages/home/map/route-preview-desktop-en.webp?url";
import previewMobileEn from "../../../assets/pages/home/map/route-preview-mobile-en.webp?url";
import { previewCamera } from "./previewCamera";
import { buildTariffPath, getSelectedTariffRoute, getAlternativeRoute, validateAlternatives, readTariffRoute, emptyRoutes,
  type RouteData, type Gantry, type TariffRoute, type TariffStops, type AlternativeRoute, type Alternatives } from "./routes";
import swapIcon from "../../../assets/icons/home/swap-directions.svg?url";
import pinIcon from "../../../assets/components/map-panel/pin.svg?url";
import roadPanelIcon from "../../../assets/components/map-panel/road.svg?url";
import trafficIcon from "../../../assets/components/map-panel/traffic.svg?url";
import zoomThumb from "../../../assets/components/map-panel/zoom-thumb.svg?url";
import styles from "./RouteMap.module.css";

type Locale = "ru" | "en";
type MapFailure = "webgl" | "timeout" | "load";

interface RouteMapProps {
  locale?: Locale;
  dataBaseUrl?: string;
}

const minZoom = 8;
const maxZoom = 16;
const startupTimeout = 45000;
const copy = {
  ru: {
    title: "Карта Южно-Лыткаринской автодороги",
    road: "По Южно-Лыткаринской автодороге",
    alternatives: "Альтернативный маршрут",
    distanceLabel: "Расстояние", durationLabel: "Время в пути", priceLabel: "Стоимость",
    km: "км", minute: "мин", free: "Бесплатно", unavailable: "Нет данных",
    noAlternative: "Для этих пунктов альтернатива пока не найдена.",
    onRoute: "На выбранном маршруте",
    chooseRoute: "Выберите разные пункты в тарифах",
    routeStart: "Начало маршрута", routeEnd: "Конец маршрута",
    controls: "Масштаб карты",
    swap: "Сменить направление",
    zoomIn: "Увеличить масштаб",
    zoomOut: "Уменьшить масштаб",
    consentTitle: "Интерактивная карта",
    consentDescription: "Чтобы пользоваться интерактивной картой, приближать маршрут и смотреть информацию о дороге, примите cookie.",
    consentButton: "Настройки cookie",
    loading: "Загружаем карту…",
    error: "Не удалось загрузить карту.",
    webglError: "Браузер не смог запустить интерактивную карту. Проверьте графическое ускорение в настройках браузера.",
    timeoutError: "Карта загружается слишком долго. Проверьте соединение и попробуйте снова.",
    retry: "Попробовать снова",
    outer: "Внешнее направление",
    inner: "Внутреннее направление",
    kilometer: "Км",
    picket: "ПК",
    close: "Закрыть",
    wheel: "Удерживайте Ctrl и прокручивайте для изменения масштаба",
    macWheel: "Удерживайте ⌘ и прокручивайте для изменения масштаба",
    touch: "Перемещайте карту двумя пальцами",
  },
  en: {
    title: "South Lytkarino Motorway map",
    road: "Via South Lytkarino Motorway",
    alternatives: "Alternative route",
    distanceLabel: "Distance", durationLabel: "Travel time", priceLabel: "Cost",
    km: "km", minute: "min", free: "Free", unavailable: "Unavailable",
    noAlternative: "No alternative is available for these stops yet.",
    onRoute: "On the selected route",
    chooseRoute: "Choose different stops in the toll calculator",
    routeStart: "Route start", routeEnd: "Route end",
    controls: "Map zoom",
    swap: "Swap direction",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    consentTitle: "Interactive map",
    consentDescription: "Accept cookies to use the interactive map, zoom in on the route and view road information.",
    consentButton: "Cookie settings",
    loading: "Loading the map…",
    error: "Unable to load the map.",
    webglError: "Your browser could not start the interactive map. Check graphics acceleration in your browser settings.",
    timeoutError: "The map is taking too long to load. Check your connection and try again.",
    retry: "Try again",
    outer: "Outer carriageway",
    inner: "Inner carriageway",
    kilometer: "Km",
    picket: "Station",
    close: "Close",
    wheel: "Use Ctrl + scroll to zoom the map",
    macWheel: "Use ⌘ + scroll to zoom the map",
    touch: "Use two fingers to move the map",
  },
};

export default function RouteMap({ locale = "ru", dataBaseUrl = `${import.meta.env.BASE_URL}data/map` }: RouteMapProps) {
  const { choice: consent, resolved } = useCookieConsentState();
  const allowed = consent === "accepted";
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const fitRef = useRef<((alternatives: boolean, animate?: boolean, selected?: boolean) => void) | undefined>(undefined);
  const updateSelectedRef = useRef<((animate?: boolean, refit?: boolean) => void) | undefined>(undefined);
  const selectedRouteRef = useRef<TariffRoute | null>(null);
  const selectedDataRef = useRef<FeatureCollection<LineString>>({ type: "FeatureCollection", features: [] });
  const [selectedRoute, setSelectedRoute] = useState<TariffRoute | null>(null);
  const alternativeDataRef = useRef<FeatureCollection<LineString>>(emptyRoutes());
  const [alternativeRoute, setAlternativeRoute] = useState<AlternativeRoute | null>(null);
  const alternativesRef = useRef(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [failure, setFailure] = useState<MapFailure | null>(null);
  const [zoom, setZoom] = useState(10);
  const [attempt, setAttempt] = useState(0);
  const text = copy[locale];
  const mapReady = allowed && status === "ready" && mapRef.current !== null;
  const zoomProgress = Math.max(0, Math.min(1, (zoom - minZoom) / (maxZoom - minZoom)));

  useEffect(() => {
    const sync = () => {
      const route = readTariffRoute(document.getElementById("tariffs")?.dataset);
      const previous = selectedRouteRef.current;
      // Initial tariff hydration supplies data, not a request to move the camera.
      const changed = previous !== null && route !== null
        && (previous.from !== route.from || previous.to !== route.to);
      selectedRouteRef.current = route;
      setSelectedRoute(route);
      popupRef.current?.remove();
      updateSelectedRef.current?.(true, changed);
    };
    sync();
    document.addEventListener("rdt:tariff-route-change", sync);
    return () => document.removeEventListener("rdt:tariff-route-change", sync);
  }, [locale]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !allowed || readConsent() !== "accepted") return;

    const controller = new AbortController();
    const { signal } = controller;
    let map: MapLibreMap | undefined;
    let observer: ResizeObserver | undefined;
    let failed = false;
    let ready = false;
    let readinessTimer: number | undefined;
    setStatus("loading");
    setFailure(null);
    setAlternativeRoute(null);
    alternativeDataRef.current = emptyRoutes();
    selectedDataRef.current = { type: "FeatureCollection", features: [] };

    const fail = (reason: MapFailure, error?: unknown) => {
      if (signal.aborted || failed) return;
      failed = true;
      console.error("[RDT map] Initialization failed", { reason, error });
      setFailure(reason);
      window.clearTimeout(readinessTimer);
      controller.abort();
      observer?.disconnect();
      popupRef.current?.remove();
      map?.remove();
      map = undefined;
      mapRef.current = null;
      fitRef.current = undefined;
      updateSelectedRef.current = undefined;
      setStatus("error");
    };

    // The page loader may reveal the static preview while this attempt continues.
    // Slow external tiles must not share a deadline with the rest of the page.
    readinessTimer = window.setTimeout(() => fail("timeout"), startupTimeout);

    void (async () => {
      try {
        if (signal.aborted) return;
        const readJson = async (url: string) => {
          if (readConsent() !== "accepted") throw new Error("Map consent required");
          const response = await fetch(url, { signal, cache: url.startsWith(dataBaseUrl) ? "no-store" : "default", credentials: "omit", referrerPolicy: "no-referrer" });
          if (!response.ok) throw new Error(`Map request failed (${response.status}): ${url}`);
          return response.json();
        };
        const [lib, rawStyle, rawRoad, rawAlternatives, rawGantries, rawTariffStops] = await Promise.all([
          import("maplibre-gl"),
          readJson("https://tiles.openfreemap.org/styles/bright"),
          readJson(`${dataBaseUrl}/road.geojson`),
          readJson(`${dataBaseUrl}/alternatives.geojson`).catch(() => null),
          readJson(`${dataBaseUrl}/gantries.json`),
          readJson(`${dataBaseUrl}/tariff-stops.json`),
        ]);
        if (signal.aborted) return;

        const validCoordinate = (point: Position): boolean => Array.isArray(point) && point.length === 2
          && point.every(Number.isFinite) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 85;
        const validateRoutes = (data: RouteData): RouteData => {
          if (data?.type !== "FeatureCollection" || !Array.isArray(data.features) || !data.features.length) {
            throw new Error("Invalid route collection");
          }
          for (const feature of data.features) {
            if (feature.type !== "Feature" || !["LineString", "MultiLineString"].includes(feature.geometry?.type)) {
              throw new Error("Invalid route geometry");
            }
            const lines = feature.geometry.type === "LineString" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
            if (!lines.length || lines.some(line => line.length < 2 || !line.every(validCoordinate))) {
              throw new Error("Invalid route coordinates");
            }
          }
          return data;
        };
        const road = validateRoutes(rawRoad);
        const tariffPath = buildTariffPath(road, rawTariffStops as TariffStops);
        let alternatives: Alternatives | null = null;
        try { alternatives = validateAlternatives(rawAlternatives, (rawTariffStops as TariffStops).stops.map(s => s.id)); }
        catch { /* The toll road remains usable if local alternative data is missing. */ }
        const gantries = rawGantries as { version: number; items: Gantry[] };
        if (gantries?.version !== 1 || !Array.isArray(gantries.items)
          || new Set(gantries.items.map(item => item?.id)).size !== gantries.items.length
          || gantries.items.some(item => !item?.id || !validCoordinate(item.coordinates)
            || !item.label?.ru || !item.label?.en || !item.section?.ru || !item.section?.en
            || !["outer", "inner"].includes(item.carriageway)
            || typeof item.picket !== "string" || typeof item.kilometer !== "string"
            || (item.note && (!item.note.ru || !item.note.en)))) throw new Error("Invalid gantry data");

        const style = rawStyle as StyleSpecification;
        for (const layer of style.layers) {
          if (layer.type !== "symbol" || !JSON.stringify(layer.layout?.["text-field"] ?? "").includes("name")) continue;
          layer.layout = {
            ...layer.layout,
            "text-field": locale === "ru"
              ? ["coalesce", ["get", "name:ru"], ["get", "name:nonlatin"], ["get", "name"]]
              : ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]],
          };
        }

        const getBounds = (includeAlternatives: boolean, selected = false) => {
          const bounds = new lib.LngLatBounds();
          const routes = selected && selectedDataRef.current.features.length ? selectedDataRef.current.features : road.features;
          for (const feature of [...routes, ...(includeAlternatives ? alternativeDataRef.current.features : [])]) {
            const points = feature.geometry.type === "LineString" ? feature.geometry.coordinates : feature.geometry.coordinates.flat();
            for (const point of points) bounds.extend([point[0], point[1]]);
          }
          return bounds;
        };
        const padding = () => container.clientWidth < 960
          ? { top: (panelRef.current?.offsetTop ?? 16) + (panelRef.current?.offsetHeight ?? 248) + 24, right: 72, bottom: 32, left: 24 }
          : { top: 32, right: 80, bottom: 32, left: (panelRef.current?.offsetLeft ?? 16) + (panelRef.current?.offsetWidth ?? 388) + 24 };
        const overviewCamera = () => previewCamera(getBounds(false).toArray(), container.clientWidth, container.clientHeight, window.matchMedia("(max-width: 767px)").matches);
        let overview = true;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        lib.setWorkerUrl(workerUrl);
        map = new lib.Map({
          container,
          style,
          ...overviewCamera(),
          minZoom,
          maxZoom,
          transformRequest: (url) => {
            if (readConsent() !== "accepted") throw new Error("Map consent required");
            return { url, credentials: "omit", referrerPolicy: "no-referrer" };
          },
          trackResize: false,
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          renderWorldCopies: false,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          canvasContextAttributes: { antialias: true },
          attributionControl: { compact: false },
          locale: {
            "Map.Title": text.title,
            "Popup.Close": text.close,
            "CooperativeGesturesHandler.WindowsHelpText": text.wheel,
            "CooperativeGesturesHandler.MacHelpText": text.macWheel,
            "CooperativeGesturesHandler.MobileHelpText": text.touch,
          },
        });
        const currentMap = map;
        currentMap.touchZoomRotate.disableRotation();
        mapRef.current = currentMap;
        currentMap.on("movestart", () => { if (ready) overview = false; });
        fitRef.current = (includeAlternatives, animate = true, selected = false) => {
          overview = false;
          const bounds = getBounds(includeAlternatives, selected);
          const roadBounds = getBounds(false).toArray().flat();
          const paidBounds = getBounds(false, selected).toArray().flat();
          const fullRoad = !selected || paidBounds.every((value, index) => Math.abs(value - roadBounds[index]) < 0.001);
          const duration = animate && !reducedMotion.matches ? 450 : 0;
          if (fullRoad && (container.clientWidth >= 960 || !includeAlternatives)) {
            // Keep the reference composition; include the entire free route when shown.
            currentMap.easeTo({
              ...previewCamera(bounds.toArray(), container.clientWidth, container.clientHeight, window.matchMedia("(max-width: 767px)").matches),
              padding: 0,
              duration,
            });
          } else {
            currentMap.fitBounds(bounds, { padding: padding(), maxZoom: 12, duration });
          }
        };
        let resourceWarnings = 0;
        currentMap.on("error", event => {
          if (signal.aborted) return;
          if (event.error?.name === "GPUInitializationError") {
            fail("webgl", event.error);
          } else if (resourceWarnings++ < 5) {
            // A missing tile, glyph or sprite does not invalidate the local road.
            console.warn("[RDT map] Map resource failed; continuing to load the route", event.error);
          }
        });
        currentMap.on("zoom", () => setZoom(currentMap.getZoom()));
        currentMap.once("style.load", () => {
          if (signal.aborted || failed) return;
          try {
            const colors = getComputedStyle(container);
            const roadColor = colors.getPropertyValue("--color-rdt-primary").trim();
            const white = colors.getPropertyValue("--color-rdt-white").trim();
            currentMap.addSource("yula", { type: "geojson", data: road });
            currentMap.addSource("alternatives", { type: "geojson", data: alternativeDataRef.current });
            currentMap.addSource("tariff-route", { type: "geojson", data: selectedDataRef.current });
            currentMap.addSource("tariff-endpoints", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
            const selectedColor = colors.getPropertyValue("--color-rdt-payment").trim();
            const alternativeColor = colors.getPropertyValue("--rdt-map-alternative").trim();
            const layers: AddLayerObject[] = [
              {
                id: "alternative-outline", type: "line", source: "alternatives",
                layout: { visibility: alternativesRef.current ? "visible" : "none", "line-join": "round", "line-cap": "round" },
                paint: { "line-color": white, "line-width": 5 },
              },
              {
                id: "alternative-line", type: "line", source: "alternatives",
                layout: { visibility: alternativesRef.current ? "visible" : "none", "line-join": "round", "line-cap": "round" },
                paint: { "line-color": alternativeColor, "line-width": 3 },
              },
              {
                id: "yula-outline", type: "line", source: "yula",
                layout: { "line-join": "round", "line-cap": "round" },
                paint: { "line-color": white, "line-width": 10 },
              },
              {
                id: "yula-line", type: "line", source: "yula",
                layout: { "line-join": "round", "line-cap": "round" },
                paint: { "line-color": roadColor, "line-width": 5 },
              },
              {
                id: "tariff-route-outline", type: "line", source: "tariff-route",
                layout: { "line-join": "round", "line-cap": "round" },
                paint: { "line-color": white, "line-width": 12 },
              },
              {
                id: "tariff-route-line", type: "line", source: "tariff-route",
                layout: { "line-join": "round", "line-cap": "round" },
                paint: { "line-color": selectedColor, "line-width": 7 },
              },
            ];
            layers.push({
              id: "tariff-route-endpoints", type: "circle", source: "tariff-endpoints",
              paint: { "circle-color": white, "circle-radius": 6, "circle-stroke-color": selectedColor, "circle-stroke-width": 3 },
            });
            for (const layer of layers) currentMap.addLayer(layer);

            const endpointMarkers = (["start", "end"] as const).map(kind => {
              const element = document.createElement("div");
              element.className = styles.endpoint;
              element.dataset.endpoint = kind;
              element.setAttribute("role", "img");
              // Trusted local SVG: the same pin shape used in the tariff ticket.
              element.innerHTML = endpointPin;
              return new lib.Marker({ element, anchor: "bottom", offset: [0, -11] });
            });
            const gantryButtons: { element: HTMLButtonElement; gantries: Gantry[] }[] = [];
            let passedGantryIds = new Set<string>();
            let selectedRouteVisible = false;
            updateSelectedRef.current = (animate = true, refit = true) => {
              const selection = selectedRouteRef.current;
              const selected = getSelectedTariffRoute(tariffPath, selection, gantries.items);
              const { coordinates } = selected;
              selectedRouteVisible = coordinates.length > 1;
              passedGantryIds = selectedRouteVisible ? selected.gantryIds : new Set<string>();
              for (const marker of gantryButtons) {
                const active = marker.gantries.filter(gantry => passedGantryIds.has(gantry.id));
                const visible = selectedRouteVisible ? active : marker.gantries;
                marker.element.hidden = visible.length === 0;
                const label = visible.map(gantry => gantry.label[locale]).join(", ");
                marker.element.setAttribute("aria-label", label);
                marker.element.title = label;
                marker.element.dataset.onRoute = active.length ? "true" : "false";
                marker.element.dataset.onRouteIds = active.map(gantry => gantry.id).join(",");
                if (active.length) marker.element.setAttribute("aria-description", text.onRoute);
                else marker.element.removeAttribute("aria-description");
              }
              const route: FeatureCollection<LineString> = {
                type: "FeatureCollection",
                features: coordinates.length > 1 ? [{ type: "Feature", properties: { from: selection!.from, to: selection!.to }, geometry: { type: "LineString", coordinates } }] : [],
              };
              endpointMarkers.forEach((marker, index) => {
                if (!selectedRouteVisible || !selection) {
                  marker.remove();
                  return;
                }
                const point = coordinates[index === 0 ? 0 : coordinates.length - 1];
                const label = `${index === 0 ? text.routeStart : text.routeEnd}: ${index === 0 ? selection.fromLabel : selection.toLabel}`;
                marker.getElement().setAttribute("aria-label", label);
                marker.getElement().title = label;
                marker.setLngLat([point[0], point[1]]).addTo(currentMap);
              });
              const endpoints: FeatureCollection<Point> = {
                type: "FeatureCollection",
                features: selectedRouteVisible ? [coordinates[0], coordinates[coordinates.length - 1]].map(point => ({
                  type: "Feature", properties: {}, geometry: { type: "Point", coordinates: point },
                })) : [],
              };
              currentMap.getSource<GeoJSONSource>("tariff-endpoints")?.setData(endpoints);
              selectedDataRef.current = route;
              currentMap.getSource<GeoJSONSource>("tariff-route")?.setData(route);
              const alternative = coordinates.length > 1 ? getAlternativeRoute(alternatives, selection) : null;
              setAlternativeRoute(alternative);
              alternativeDataRef.current = { type: "FeatureCollection", features: alternative ? [alternative] : [] };
              currentMap.getSource<GeoJSONSource>("alternatives")?.setData(alternativeDataRef.current);
              for (const id of ["alternative-outline", "alternative-line"]) {
                currentMap.setLayoutProperty(id, "visibility", alternativesRef.current && alternative ? "visible" : "none");
              }
              for (const id of ["tariff-route-outline", "tariff-route-line", "tariff-route-endpoints"]) {
                currentMap.setLayoutProperty(id, "visibility", coordinates.length > 1 ? "visible" : "none");
              }
              if (refit && ready) fitRef.current?.(alternativesRef.current, animate, route.features.length > 0);
            };

            // One marker for identical supplied positions (RVP-11 / RVP-12 share PK 210+00).
            const gantryGroups = new Map<string, Gantry[]>();
            for (const gantry of gantries.items) {
              const key = gantry.coordinates.join(",");
              const group = gantryGroups.get(key) ?? [];
              group.push(gantry);
              gantryGroups.set(key, group);
            }
            for (const group of gantryGroups.values()) {
              const position = group[0].coordinates;
              const button = document.createElement("button");
              button.type = "button";
              button.className = styles.gantry;
              button.dataset.gantryId = group[0].id;
              button.dataset.gantryIds = group.map(item => item.id).join(",");
              button.setAttribute("aria-label", group.map(item => item.label[locale]).join(", "));
              button.setAttribute("aria-haspopup", "dialog");
              button.title = group.map(item => item.label[locale]).join(", ");
              gantryButtons.push({ element: button, gantries: group });
              const icon = document.createElement("img");
              icon.src = gantryIcon;
              icon.alt = "";
              icon.width = 14;
              icon.height = 14;
              button.append(icon);
              button.addEventListener("click", event => {
                event.stopPropagation();
                popupRef.current?.remove();
                // Only include visible gantries, including overlapping ones at overview zoom.
                const center = currentMap.project(position);
                const nearby = gantries.items.filter(item => {
                  if (selectedRouteVisible && !passedGantryIds.has(item.id)) return false;
                  const point = currentMap.project(item.coordinates);
                  return Math.hypot(point.x - center.x, point.y - center.y) <= 16;
                });
                const visibleItems = nearby.length ? nearby : group.filter(item => !selectedRouteVisible || passedGantryIds.has(item.id));
                const content = document.createElement("div");
                const heading = document.createElement("h3");
                heading.className = styles.popupTitle;
                heading.textContent = visibleItems.map(item => item.label[locale]).join(" · ");
                content.append(heading);
                const details = document.createElement("div");
                details.className = styles.popupItems;
                for (const gantry of visibleItems) {
                  const item = document.createElement("article");
                  item.className = styles.popupItem;
                  item.dataset.onRoute = passedGantryIds.has(gantry.id) ? "true" : "false";
                  if (visibleItems.length > 1) {
                    const title = document.createElement("h4");
                    title.className = styles.popupItemTitle;
                    title.textContent = gantry.label[locale];
                    item.append(title);
                  }
                  const section = document.createElement("p");
                  section.className = styles.popupSection;
                  section.textContent = gantry.section[locale];
                  const metadata = document.createElement("p");
                  metadata.className = styles.popupMetadata;
                  metadata.textContent = `${text[gantry.carriageway]} · ${text.kilometer} ${gantry.kilometer} · ${text.picket} ${gantry.picket}`;
                  const coordinates = document.createElement("p");
                  coordinates.className = styles.popupCoordinates;
                  coordinates.textContent = `${gantry.coordinates[1].toFixed(6)}, ${gantry.coordinates[0].toFixed(6)}`;
                  item.append(section, metadata, coordinates);
                  if (gantry.note) {
                    const note = document.createElement("p");
                    note.className = styles.popupNote;
                    note.textContent = gantry.note[locale];
                    item.append(note);
                  }
                  details.append(item);
                }
                content.append(details);
                const popup = new lib.Popup({ offset: 14, maxWidth: "300px", focusAfterOpen: true })
                  .setLngLat(position).setDOMContent(content).addTo(currentMap);
                popup.on("close", () => { if (button.isConnected) button.focus({ preventScroll: true }); });
                popupRef.current = popup;
              });
              new lib.Marker({ element: button, anchor: "center" }).setLngLat(position).addTo(currentMap);
            }
            // Keep the preview camera on the first frame; only update route highlighting.
            updateSelectedRef.current(false, false);
            // Enable interaction after the local route has actually been rendered.
            // Global load/idle also wait for external basemap tiles, glyphs and sprites.
            const onRouteFrame = () => {
              if (signal.aborted || failed || ready) return;
              if (!["yula", "tariff-route", "tariff-endpoints"].every(id => currentMap.isSourceLoaded(id))) return;
              currentMap.off("render", onRouteFrame);
              ready = true;
              window.clearTimeout(readinessTimer);
              setZoom(currentMap.getZoom());
              setStatus("ready");
            };
            currentMap.on("render", onRouteFrame);
            let width = container.clientWidth, height = container.clientHeight;
            observer = new ResizeObserver(() => {
              if (width === container.clientWidth && height === container.clientHeight) return;
              width = container.clientWidth;
              height = container.clientHeight;
              const keepOverview = overview;
              currentMap.resize();
              if (keepOverview) {
                currentMap.jumpTo(overviewCamera());
                overview = true;
              }
            });
            observer.observe(container);
          } catch (error) {
            fail("load", error);
          }
        });
      } catch (error) {
        fail(error instanceof Error && error.name === "GPUInitializationError" ? "webgl" : "load", error);
      }
    })();

    return () => {
      controller.abort();
      window.clearTimeout(readinessTimer);
      observer?.disconnect();
      popupRef.current?.remove();
      popupRef.current = null;
      map?.remove();
      mapRef.current = null;
      fitRef.current = undefined;
      updateSelectedRef.current = undefined;
    };
  }, [locale, dataBaseUrl, attempt, allowed]);

  const selectRoute = (includeAlternatives: boolean) => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    alternativesRef.current = includeAlternatives;
    setShowAlternatives(includeAlternatives);
    popupRef.current?.remove();
    for (const id of ["alternative-outline", "alternative-line"]) {
      map.setLayoutProperty(id, "visibility", includeAlternatives && alternativeDataRef.current.features.length ? "visible" : "none");
    }
    // Measure after the comparison card has expanded/collapsed.
    requestAnimationFrame(() => fitRef.current?.(includeAlternatives, true, true));
  };
  const changeZoom = (value: number) => {
    mapRef.current?.setZoom(Math.max(minZoom, Math.min(maxZoom, value)));
  };

  const formatMetric = (value: number | null, unit: string) => value === null ? "—"
    : `${new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 1 }).format(value)} ${unit}`;
  const currency = (value: number) => new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US", {
    style: "currency", currency: "RUB", currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(value / 100);

  return (
    <section class={styles.section} id="road-map" aria-labelledby="road-map-title" data-map-status={!resolved ? "consent-pending" : allowed ? status : "consent-required"} data-map-error={allowed && status === "error" ? failure ?? undefined : undefined} aria-busy={allowed && !mapReady && status !== "error"}>
      <h2 id="road-map-title" class="sr-only">{text.title}</h2>
      <div class={styles.frame}>
        <div ref={containerRef} class={styles.canvas} data-ready={mapReady ? "" : undefined} />
        {!mapReady && (
          <picture class={styles.preview}>
            <source media="(max-width: 767px)" srcSet={locale === "ru" ? previewMobileRu : previewMobileEn} />
            <img src={locale === "ru" ? previewDesktopRu : previewDesktopEn} width="4080" height="1800" alt={text.title} loading="eager" decoding="async" data-page-ready-image />
          </picture>
        )}
        {!allowed && (
          <div class={styles.consent}>
            <div class={styles.consentHeading}>
              <img src={routeIcon} width="32" height="32" alt="" />
              <h3>{text.consentTitle}</h3>
            </div>
            <p>{text.consentDescription}</p>
            <button type="button" onClick={openConsentSettings}>{text.consentButton}</button>
          </div>
        )}
        {allowed && status === "loading" && <p class={styles.loading} role="status">{text.loading}</p>}
        {allowed && status === "error" && (
          <div class={styles.status} role="alert">
            <p>{failure === "webgl" ? text.webglError : failure === "timeout" ? text.timeoutError : text.error}</p>
            <button type="button" onClick={() => setAttempt(value => value + 1)}>{text.retry}</button>
          </div>
        )}
        {allowed && <>
          <div ref={panelRef} class={styles.panel} aria-live="polite" aria-atomic="true">
            <div class={styles.routeHeader}>
              <p class={styles.selectedStops}>
                {selectedRoute ? <>
                  <span class={styles.stopLabel}>
                    <span class={styles.pinSlot} data-stop="start" style={{ "--pin-icon": `url("${pinIcon}")` }} aria-hidden="true" />
                    <span>{selectedRoute.fromLabel}</span>
                  </span>
                  <span class={styles.routeArrow} aria-hidden="true">→</span>
                  <button type="button" class={styles.mobileSwapDirection} aria-label={text.swap} title={text.swap}
                    disabled={selectedRoute.from === selectedRoute.to}
                    onClick={() => document.dispatchEvent(new Event("rdt:tariff-swap-direction"))}>→</button>
                  <span class={styles.stopLabel}>
                    <span class={styles.pinSlot} data-stop="end" style={{ "--pin-icon": `url("${pinIcon}")` }} aria-hidden="true" />
                    <span>{selectedRoute.toLabel}</span>
                  </span>
                </> : text.chooseRoute}
              </p>
              <button
                type="button"
                class={styles.swapDirection}
                aria-label={text.swap}
                title={text.swap}
                disabled={!selectedRoute || selectedRoute.from === selectedRoute.to}
                onClick={() => document.dispatchEvent(new Event("rdt:tariff-swap-direction"))}
              >
                <img src={swapIcon} width="20" height="20" alt="" />
              </button>
            </div>
            {selectedRoute && selectedRoute.from !== selectedRoute.to ? <>
              <article class={`${styles.routeCard} ${styles.paidCard}`}>
                <h3><span class={styles.iconSlot}><img src={roadPanelIcon} width="19.4094" height="24.0374" alt="" /></span><span>{text.road}</span></h3>
                <dl>
                  <div><dt>{text.distanceLabel}</dt><dd>{formatMetric(selectedRoute.distanceKm, text.km)}</dd></div>
                  <div><dt>{text.durationLabel}</dt><dd>{formatMetric(selectedRoute.durationMinutes, text.minute)}</dd></div>
                  <div><dt>{text.priceLabel}</dt><dd>{selectedRoute.price === null ? "—" : currency(selectedRoute.price)}</dd></div>
                </dl>
              </article>
              <button type="button" class={styles.alternativeToggle} role="switch" aria-checked={showAlternatives}
                aria-controls="map-alternative-details" disabled={!mapReady} onClick={() => selectRoute(!showAlternatives)}>
                <span>{text.alternatives}</span><span class={styles.switchTrack} aria-hidden="true"><span /></span>
              </button>
              <article hidden={!showAlternatives} id="map-alternative-details" class={`${styles.routeCard} ${styles.freeCard}`}>
                <h3><span class={styles.iconSlot}><img src={trafficIcon} width="19.7997" height="24" alt="" /></span>
                  <span>{alternativeRoute?.properties.label[locale] ?? (mapReady ? text.unavailable : text.loading)}</span></h3>
                {alternativeRoute ? <dl>
                  <div><dt>{text.distanceLabel}</dt><dd>{formatMetric(alternativeRoute.properties.distanceKm, text.km)}</dd></div>
                  <div><dt>{text.durationLabel}</dt><dd>{formatMetric(alternativeRoute.properties.durationMinutes, text.minute)}</dd></div>
                  <div><dt>{text.priceLabel}</dt><dd>{text.free}</dd></div>
                </dl> : <p class={styles.routeHint}>{mapReady ? text.noAlternative : text.loading}</p>}
              </article>
            </> : <p class={styles.routeHint}>{text.chooseRoute}</p>}
          </div>
          <div class={styles.zoom} role="group" aria-label={text.controls}>
            <button class={styles.zoomButton} type="button" aria-label={text.zoomIn} disabled={status !== "ready" || zoom >= maxZoom} onClick={() => changeZoom(zoom + 1)}>
              <span class={styles.zoomPlus} aria-hidden="true" />
            </button>
            <div class={styles.zoomSlider} data-disabled={status !== "ready" ? "" : undefined} style={{ "--zoom-progress": `${zoomProgress * 100}%`, "--zoom-thumb-top": `${(1 - zoomProgress) * 68 - 6}px` }}>
              <span class={styles.zoomRail} aria-hidden="true" />
              <img class={styles.zoomThumb} src={zoomThumb} width="36" height="36" alt="" />
              <input class={styles.zoomRange} type="range" min={minZoom} max={maxZoom} step="0.01" value={zoom} disabled={status !== "ready"} aria-label={text.controls} aria-orientation="vertical" onInput={event => changeZoom(Number(event.currentTarget.value))} />
            </div>
            <button class={styles.zoomButton} type="button" aria-label={text.zoomOut} disabled={status !== "ready" || zoom <= minZoom} onClick={() => changeZoom(zoom - 1)}><span class={styles.zoomMinus} aria-hidden="true" /></button>
          </div>
        </>}
      </div>
    </section>
  );
}
