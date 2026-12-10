import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import carIcon from "../../../assets/icons/home/vehicle-classes/class-1-car.svg?url";
import miniTruckIcon from "../../../assets/icons/home/vehicle-classes/class-2-mini-truck.svg?url";
import minibusIcon from "../../../assets/icons/home/vehicle-classes/class-2-minibus.svg?url";
import fourAxleTruckIcon from "../../../assets/icons/home/vehicle-classes/class-3-four-axle-truck.svg?url";
import pinIcon from "../../../assets/icons/home/map-pin.svg?url";
import swapIcon from "../../../assets/icons/home/swap-directions.svg?url";
import paymentIcon from "../../../assets/icons/home/fare-payment-card.svg?url";
import mobileCarIcon from "../../../assets/pages/home/tariffs/mobile/class-1.svg?url";
import mobileMinibusIcon from "../../../assets/pages/home/tariffs/mobile/class-2.svg?url";
import mobileTruckIcon from "../../../assets/pages/home/tariffs/mobile/class-3.svg?url";
import mobileHeavyTruckIcon from "../../../assets/pages/home/tariffs/mobile/class-4.svg?url";
import mobilePaymentIcon from "../../../assets/pages/home/tariffs/mobile/card.svg?url";
import mobileTicketNotch from "../../../assets/pages/home/tariffs/mobile/notch.svg?url";
import ticketNotch from "../../../assets/pages/home/tariffs/ticket-notch.svg?url";
import transponderIcon from "../../../assets/components/contact-topics/transponder.svg?url";
import { calculate, validateConfig, type Locale, type Selection, type TariffConfig } from "./calculator";
import vehicleClasses from "../../../data/vehicle-classes.json";
import RoadLoader from "../../common/RoadLoader/RoadLoader";
import styles from "./Tariffs.module.css";

const categoryIcons: Record<string, string> = {
  car: carIcon,
  minibus: minibusIcon,
  truck: miniTruckIcon,
  "heavy-truck": fourAxleTruckIcon,
};

const mobileCategoryIcons: Record<string, string> = {
  car: mobileCarIcon,
  minibus: mobileMinibusIcon,
  truck: mobileTruckIcon,
  "heavy-truck": mobileHeavyTruckIcon,
};

const copy = {
  ru: {
    title: "Тарифы на проезд",
    categories: "Категория транспорта",
    from: "Откуда",
    to: "Куда",
    payment: "Оплата",
    swap: "Сменить направление",
    pay: "Перейти к оплате",
    loading: "Загружаем тарифы…",
    loadError: "Не удалось загрузить тарифы.",
    retry: "Попробовать снова",
    sameStop: "Выберите разные пункты въезда и выезда.",
    price: "Расчётная стоимость",
    pendingPrice: "Тариф уточняется",
    discount: "Скидка", withoutDiscount: "Без скидки",
    distance: "Расстояние", km: "км",
    duration: "Время в пути", minutes: "мин",
    transponder: "Оплата спишется с лицевого счёта транспондера автоматически.",
    disclaimer: "* Калькулятор предоставляет справочную информацию. Рассчитанная стоимость поездки может отличаться от фактической.",
    noScript: "Для расчёта тарифа включите JavaScript.",
  },
  en: {
    title: "Toll calculator",
    categories: "Vehicle class",
    from: "From",
    to: "To",
    payment: "Payment",
    swap: "Swap direction",
    pay: "Proceed to payment",
    loading: "Loading tolls…",
    loadError: "Unable to load tolls.",
    retry: "Try again",
    sameStop: "Choose different entry and exit points.",
    price: "Estimated toll",
    pendingPrice: "Tariff to be confirmed",
    discount: "Discount", withoutDiscount: "Before discount",
    distance: "Distance", km: "km",
    duration: "Travel time", minutes: "min",
    transponder: "Payment will be deducted automatically from your transponder account.",
    disclaimer: "* The calculator is for reference only. The estimated toll may differ from the actual charge.",
    noScript: "Enable JavaScript to calculate the toll.",
  },
};

interface TariffsProps {
  locale?: Locale;
  dataUrl?: string;
}

export default function Tariffs({
  locale = "ru",
  dataUrl = `${import.meta.env.BASE_URL}data/tariffs.json`,
}: TariffsProps) {
  const id = useId();
  const [config, setConfig] = useState<TariffConfig | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [tooltip, setTooltip] = useState<{ category: string; placement: "top" | "bottom"; left: number; arrow: number } | null>(null);
  const hoveredCategory = useRef<string | null>(null);
  const focusedCategory = useRef<string | null>(null);
  const text = copy[locale];

  useEffect(() => {
    const controller = new AbortController();
    setLoadError(false);
    setConfig(null);
    void (async () => {
      try {
        const response = await fetch(dataUrl, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(`Unable to load tariff data (${response.status})`);
        const data = validateConfig(await response.json());
        if (controller.signal.aborted) return;
        setSelection(data.defaults);
        setConfig(data);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      }
    })();
    return () => controller.abort();
  }, [dataUrl, attempt]);

  useEffect(() => {
    document.dispatchEvent(new CustomEvent("rdt:tariff-route-change"));
  }, [config, selection, locale]);

  useEffect(() => {
    const swap = () => setSelection(current => current ? { ...current, from: current.to, to: current.from } : current);
    document.addEventListener("rdt:tariff-swap-direction", swap);
    return () => document.removeEventListener("rdt:tariff-swap-direction", swap);
  }, []);

  useEffect(() => {
    if (!tooltip) return;
    const dismiss = (event: KeyboardEvent) => { if (event.key === "Escape") setTooltip(null); };
    const close = () => setTooltip(null);
    document.addEventListener("keydown", dismiss);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("resize", close);
    };
  }, [tooltip?.category]);

  // Measure only the open popup, before paint. Closed popups use display:none
  // so their full width cannot enlarge the document on mobile Safari.
  useLayoutEffect(() => {
    if (!tooltip) return;
    const bubble = document.getElementById(`${id}-${tooltip.category}-description`);
    const option = bubble?.parentElement;
    if (!bubble || !option) return;
    const bounds = option.getBoundingClientRect();
    const width = bubble.offsetWidth, height = bubble.offsetHeight;
    const margin = 16, gap = 12;
    const above = bounds.top - margin - gap;
    const below = window.innerHeight - bounds.bottom - margin - gap;
    const left = Math.max(margin, Math.min(bounds.left + (bounds.width - width) / 2, window.innerWidth - width - margin)) - bounds.left;
    setTooltip({
      category: tooltip.category,
      placement: above >= height || above >= below ? "top" : "bottom",
      left,
      arrow: Math.max(16, Math.min(width - 16, bounds.width / 2 - left)),
    });
  }, [id, tooltip?.category, locale]);

  const showCategoryTooltip = (category: string, option: HTMLElement) => {
    if (!option.querySelector('[role="tooltip"]')) return;
    setTooltip((current) => current?.category === category ? current : {
      category, placement: "top", left: 0, arrow: 24,
    });
  };

  const updateSelection = (update: Partial<Selection>) => {
    setSelection((current) => current ? { ...current, ...update } : current);
  };
  // Derive the receipt from the current controls so it cannot lag behind the form.
  const result = useMemo(() => config && selection && selection.from !== selection.to
    ? calculate(config, selection) : null, [config, selection]);
  const formError = Boolean(config && selection && selection.from === selection.to);
  const currency = (kopecks: number) => new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US", {
    style: "currency", currency: "RUB", currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(kopecks / 100);
  const amount = result?.price == null ? "" : new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US", {
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(result.price / 100);
  const priceScale = Math.min(1, 5 / Math.max(1, amount.replace(/\D/g, "").length));
  const paymentIsTransponder = selection?.payment === "transponder";
  const receiptCategory = config?.categories.find(item => item.id === result?.selection.category)?.label[locale];
  const receiptFrom = config?.stops.find((stop) => stop.id === result?.selection.from)?.label[locale];
  const receiptTo = config?.stops.find((stop) => stop.id === result?.selection.to)?.label[locale];

  return (
    <section
      id="tariffs"
      class={styles.section}
      aria-labelledby={`${id}-title`}
      aria-busy={!config && !loadError}
      data-route-from={selection?.from}
      data-route-to={selection?.to}
      data-route-distance={result?.distanceKm}
      data-route-duration={result?.durationMinutes}
      data-route-price={result?.price ?? undefined}
      data-route-from-label={config?.stops.find(stop => stop.id === selection?.from)?.label[locale]}
      data-route-to-label={config?.stops.find(stop => stop.id === selection?.to)?.label[locale]}
    >
      <h2 id={`${id}-title`} class="sr-only">{text.title}</h2>
      <div class={styles.panels}>
        {config && selection ? (
          <>
            <form
              class={styles.form}
              onSubmit={(event) => event.preventDefault()}
            >
              <fieldset class={styles.categories}>
                <legend>{text.categories}</legend>
                <div class={styles.categoryList}>
                  {config.categories.map((category) => {
                    const vehicle = vehicleClasses.find((item) => item.category === category.id);
                    const tooltipId = vehicle ? `${id}-${category.id}-description` : undefined;
                    const isOpen = tooltip?.category === category.id;
                    return (
                      <div
                        class={styles.categoryOption}
                        key={category.id}
                        data-category={category.id}
                        data-tooltip-active={isOpen ? "" : undefined}
                        onPointerEnter={(event) => {
                          if (event.pointerType === "touch") return;
                          hoveredCategory.current = category.id;
                          showCategoryTooltip(category.id, event.currentTarget);
                        }}
                        onPointerLeave={() => {
                          hoveredCategory.current = null;
                          if (focusedCategory.current !== category.id) {
                            setTooltip((current) => current?.category === category.id ? null : current);
                          }
                        }}
                      >
                        <label class={styles.category}>
                          <input
                            class="sr-only"
                            type="radio"
                            name={`${id}-category`}
                            value={category.id}
                            checked={selection.category === category.id}
                            aria-describedby={tooltipId}
                            onChange={() => updateSelection({ category: category.id })}
                            onFocus={(event) => {
                              if (!event.currentTarget.matches(":focus-visible")) return;
                              focusedCategory.current = category.id;
                              const option = event.currentTarget.parentElement?.parentElement;
                              if (option) showCategoryTooltip(category.id, option);
                            }}
                            onBlur={() => {
                              focusedCategory.current = null;
                              if (hoveredCategory.current !== category.id) {
                                setTooltip((current) => current?.category === category.id ? null : current);
                              }
                            }}
                          />
                          <span class={styles.categoryIcons} aria-hidden="true">
                            <span class={styles.categoryIcon} style={{ "--category-icon": `url("${categoryIcons[category.id]}")`, "--mobile-category-icon": `url("${mobileCategoryIcons[category.id]}")` }} />
                          </span>
                          <span>{category.label[locale]}</span>
                        </label>
                        {vehicle && (
                          <span
                            id={tooltipId}
                            class={styles.categoryTooltip}
                            role="tooltip"
                            aria-hidden={!isOpen}
                            data-open={isOpen ? "true" : "false"}
                            data-placement={isOpen ? tooltip.placement : "top"}
                            style={isOpen ? { "--tooltip-left": `${tooltip.left}px`, "--tooltip-arrow": `${tooltip.arrow}px` } : undefined}
                          >
                            <strong>{category.label[locale]}</strong>
                            {vehicle.description[locale]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              <div class={styles.routeFields}>
                <label class={`${styles.field} ${styles.from}`}>
                  <span>{text.from}</span>
                  <span class={styles.select}>
                    <span class={styles.selectIcon} style={{ "--field-icon": `url("${pinIcon}")` }} aria-hidden="true" />
                    <select
                      name="from"
                      value={selection.from}
                      onChange={(event) => updateSelection({ from: event.currentTarget.value })}
                      aria-invalid={formError || undefined}
                      aria-describedby={formError ? `${id}-error` : undefined}
                    >
                      {config.stops.map((stop) => <option key={stop.id} value={stop.id}>{stop.label[locale]}</option>)}
                    </select>
                  </span>
                </label>

                <button
                  class={styles.swap}
                  type="button"
                  aria-label={text.swap}
                  onClick={() => updateSelection({ from: selection.to, to: selection.from })}
                >
                  <img src={swapIcon} alt="" />
                </button>

                <label class={`${styles.field} ${styles.to}`}>
                  <span>{text.to}</span>
                  <span class={styles.select}>
                    <span class={styles.selectIcon} style={{ "--field-icon": `url("${pinIcon}")` }} aria-hidden="true" />
                    <select
                      name="to"
                      value={selection.to}
                      onChange={(event) => updateSelection({ to: event.currentTarget.value })}
                      aria-invalid={formError || undefined}
                      aria-describedby={formError ? `${id}-error` : undefined}
                    >
                      {config.stops.map((stop) => <option key={stop.id} value={stop.id}>{stop.label[locale]}</option>)}
                    </select>
                  </span>
                </label>
              </div>

              <div class={styles.options}>
                <label class={`${styles.field} ${styles.paymentField}`} data-payment={selection.payment}>
                  <span>{text.payment}</span>
                  <span class={styles.select}>
                    <span class={styles.selectIcon} style={{ "--field-icon": `url("${paymentIsTransponder ? transponderIcon : paymentIcon}")`, "--mobile-payment-icon": `url("${paymentIsTransponder ? transponderIcon : mobilePaymentIcon}")` }} aria-hidden="true" />
                    <select
                      name="payment" value={selection.payment}
                      aria-describedby={paymentIsTransponder ? `${id}-transponder` : undefined}
                      onChange={(event) => updateSelection({ payment: event.currentTarget.value })}
                    >
                      {config.paymentMethods.map((payment) => <option key={payment.id} value={payment.id}>{payment.label[locale]}</option>)}
                    </select>
                  </span>
                </label>
                <a class={`${styles.actionButton} ${styles.paymentButton}`} href={`${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}pay/`}>
                  {text.pay}
                </a>
              </div>
              {paymentIsTransponder && <p id={`${id}-transponder`} class="sr-only">{text.transponder}</p>}
              {formError && <p id={`${id}-error`} class={styles.error} role="alert">{text.sameStop}</p>}
            </form>

            <div class={styles.ticket} aria-label={text.price}>
              {result ? (
                <>
                  <div class={styles.summary}>
                    <div class={styles.itinerary}>
                      <div class={styles.routeName}>
                        <p><span class={styles.routePin} style={{ maskImage: `url("${pinIcon}")` }} aria-hidden="true" />{receiptFrom}</p>
                        <p><span class={styles.routePin} style={{ maskImage: `url("${pinIcon}")` }} aria-hidden="true" />{receiptTo}</p>
                      </div>
                      <span class={styles.receiptCategory}>
                        <span class={styles.receiptIcon} style={{ maskImage: `url("${categoryIcons[result.selection.category]}")` }} aria-hidden="true" />
                        <span>{receiptCategory}</span>
                      </span>
                    </div>
                    <dl class={styles.metrics}>
                      <div>
                        <dt>{text.distance}</dt>
                        <dd>{new Intl.NumberFormat(locale === "ru" ? "ru-RU" : "en-US").format(result.distanceKm)} {text.km}</dd>
                      </div>
                      <div>
                        <dt>{text.duration}</dt>
                        <dd>≈ {result.durationMinutes} {text.minutes}</dd>
                      </div>
                    </dl>
                  </div>
                  <div class={styles.perforation} aria-hidden="true">
                    <picture>
                      <source media="(max-width: 767px)" srcSet={mobileTicketNotch} />
                      <img src={ticketNotch} width="24" height="24" alt="" />
                    </picture>
                    <span />
                    <picture>
                      <source media="(max-width: 767px)" srcSet={mobileTicketNotch} />
                      <img src={ticketNotch} width="24" height="24" alt="" />
                    </picture>
                  </div>
                  <div class={styles.ticketBottom}>
                    <div class={styles.estimate} aria-live="polite" aria-atomic="true">
                      <div class={styles.priceHeader}>
                        <p class={styles.priceLabel}>{text.price}</p>
                        {result.discount > 0 && result.basePrice !== null && (
                          <span class={styles.saving}>
                            <s aria-label={`${text.withoutDiscount}: ${currency(result.basePrice)}`}>{currency(result.basePrice)}</s>
                            <span class={styles.discountBadge}>{text.discount} {currency(result.discount)}</span>
                          </span>
                        )}
                      </div>
                      {result.price === null ? <p class={styles.pendingPrice}>{text.pendingPrice}</p> : (
                        <p class={styles.price} aria-label={currency(result.price)} style={{ "--price-scale": priceScale }}>
                          <span aria-hidden="true">{amount}</span>
                          <span aria-hidden="true">₽</span>
                        </p>
                      )}
                    </div>
                    <p class={styles.disclaimer}><span class={styles.disclaimerMark}>{text.disclaimer[0]}</span>{text.disclaimer.slice(1)}</p>
                  </div>
                </>
              ) : (
                <div class={styles.resultHint}>
                  <div class={styles.resultLoader} aria-hidden="true">
                    <RoadLoader size={176} locale={locale} />
                  </div>
                  <p>{text.sameStop}</p>
                </div>
              )}
            </div>
          </>
        ) : (
          <div class={styles.unavailable} role="status">
            <p>{loadError ? text.loadError : text.loading}</p>
            {loadError && <button type="button" class={styles.actionButton} onClick={() => setAttempt((current) => current + 1)}>{text.retry}</button>}
            <noscript>{text.noScript}</noscript>
          </div>
        )}
      </div>
    </section>
  );
}
