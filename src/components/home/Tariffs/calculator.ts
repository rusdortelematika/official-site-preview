export type Locale = "ru" | "en";
export type Label = Record<Locale, string>;
export type Choice = { id: string; label: Label };
export type Selection = { category: string; from: string; to: string; payment: string };

export interface TariffConfig {
  version: 2;
  currency: "RUB";
  defaults: Selection;
  categories: (Choice & { multiplier: number | null })[];
  stops: Choice[];
  paymentMethods: (Choice & { discountPercent: number; fullRouteDiscountRubles?: number })[];
  segments: { from: string; to: string; price: number; distanceKm: number; durationMinutes: number }[];
}

const categoryIds = ["car", "minibus", "truck", "heavy-truck"];

export function validateConfig(value: unknown): TariffConfig {
  const config = value as TariffConfig;
  const invalid = (): never => { throw new Error("Invalid tariff configuration"); };
  const labelValid = (label: Label) => typeof label?.ru === "string" && Boolean(label.ru.trim())
    && typeof label?.en === "string" && Boolean(label.en.trim());
  const positive = (value: number) => Number.isFinite(value) && value > 0;
  if (!config || config.version !== 2 || config.currency !== "RUB" || !config.defaults) invalid();
  for (const group of [config.categories, config.stops, config.paymentMethods]) {
    if (!Array.isArray(group) || !group.length) invalid();
    const ids = new Set<string>();
    for (const item of group) {
      if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) || !labelValid(item.label)) invalid();
      ids.add(item.id);
    }
  }
  if (config.stops.length < 2 || config.categories.length !== categoryIds.length
    || config.categories.some(item => !categoryIds.includes(item.id))) invalid();
  for (const item of config.categories) {
    // A null multiplier means the tariff has not been supplied yet.
    if (item.multiplier !== null && (!positive(item.multiplier) || item.multiplier > 100)) invalid();
  }
  for (const item of config.paymentMethods) {
    if (!Number.isFinite(item.discountPercent) || item.discountPercent < 0 || item.discountPercent > 100) invalid();
    if (item.fullRouteDiscountRubles !== undefined && (!Number.isFinite(item.fullRouteDiscountRubles)
      || item.fullRouteDiscountRubles < 0 || item.fullRouteDiscountRubles > 1_000_000)) invalid();
  }
  if (!Array.isArray(config.segments) || config.segments.length !== config.stops.length - 1) invalid();
  config.segments.forEach((segment, index) => {
    if (!segment || segment.from !== config.stops[index].id || segment.to !== config.stops[index + 1].id
      || !Number.isFinite(segment.price) || segment.price < 0 || segment.price > 1_000_000
      || !positive(segment.distanceKm) || !positive(segment.durationMinutes)) invalid();
  });
  const defaults = config.defaults;
  if (!config.categories.some(item => item.id === defaults.category)
    || !config.paymentMethods.some(item => item.id === defaults.payment)
    || !config.stops.some(item => item.id === defaults.from)
    || !config.stops.some(item => item.id === defaults.to) || defaults.from === defaults.to) invalid();
  return config;
}

export function calculate(config: TariffConfig, selection: Selection) {
  const from = config.stops.findIndex(stop => stop.id === selection.from);
  const to = config.stops.findIndex(stop => stop.id === selection.to);
  const category = config.categories.find(item => item.id === selection.category);
  const payment = config.paymentMethods.find(item => item.id === selection.payment);
  if (from < 0 || to < 0 || !category || !payment) throw new Error("Invalid tariff selection");
  if (from === to) return null;
  const segments = config.segments.slice(Math.min(from, to), Math.max(from, to));
  const kopecks = segments.reduce((sum, segment) => sum + Math.round(segment.price * 100), 0);
  const base = category.multiplier === null ? null : Math.round(kopecks * category.multiplier);
  const fullRouteKopecks = config.segments.reduce((sum, segment) => sum + Math.round(segment.price * 100), 0);
  const routeDiscount = fullRouteKopecks > 0
    ? Math.round((payment.fullRouteDiscountRubles ?? 0) * 100 * kopecks / fullRouteKopecks) : 0;
  const price = base === null ? null
    : Math.max(0, Math.round(base * (100 - payment.discountPercent) / 100) - routeDiscount);
  return {
    selection: { ...selection },
    basePrice: base,
    discount: base === null || price === null ? 0 : base - price,
    price,
    distanceKm: Math.round(segments.reduce((sum, segment) => sum + segment.distanceKm, 0) * 10) / 10,
    durationMinutes: Math.ceil(segments.reduce((sum, segment) => sum + segment.durationMinutes, 0)),
  };
}
