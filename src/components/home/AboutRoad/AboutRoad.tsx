import { FeatureCard } from "../../common/FeatureCard/FeatureCard";
import { AppPromoCard } from "./AppPromoCard";
import carIcon from "../../../assets/icons/home/police-car.svg?url";
import recordingIcon from "../../../assets/pages/home/map/gantry.svg?url";
import paymentIcon from "../../../assets/icons/home/payment-card.svg?url";
import tariffsIcon from "../../../assets/icons/home/tariff-coins.svg?url";
import transponderIcon from "../../../assets/icons/home/transponder.svg?url";
import mobileCarIcon from "../../../assets/pages/home/road/mobile/police-icon.svg?url";
import mobileRecordingIcon from "../../../assets/pages/home/road/mobile/recording-icon.svg?url";
import mobilePaymentIcon from "../../../assets/pages/home/road/mobile/payment-icon.svg?url";
import mobileTariffsIcon from "../../../assets/pages/home/road/mobile/tariffs-icon.svg?url";
import mobileTransponderIcon from "../../../assets/pages/home/road/mobile/transponder-icon.svg?url";
import mobileLeftCoin from "../../../assets/pages/home/road/mobile/coin-left.svg?url";
import mobileRightCoin from "../../../assets/pages/home/road/mobile/coin-right.svg?url";
import policeCar from "../../../assets/pages/home/road/police-car.png";
import securityCamera from "../../../assets/pages/home/road/security-camera.png";
import bankCard from "../../../assets/pages/home/road/bank-card.png";
import tollReceipt from "../../../assets/pages/home/road/toll-receipt.png";
import leftCoin from "../../../assets/pages/home/road/coin-left.svg?url";
import rightCoin from "../../../assets/pages/home/road/coin-right.svg?url";
import transponders from "../../../assets/pages/road/transponders/transponders-3d.png";
import styles from "./AboutRoad.module.css";

const copy = {
  ru: {
    heading: "О дороге",
    police: "ГИБДД",
    recording: "Фиксация проезда",
    payment: "Способы\nоплаты",
    tariffs: "Тарифы\nи штрафы",
    transponders: "Транспондеры",
  },
  en: {
    heading: "About the Road",
    police: "Traffic Police",
    recording: "Passage recording",
    payment: "Payment\nmethods",
    tariffs: "Tolls and fines",
    transponders: "Transponders",
  },
};

export function AboutRoad({ locale }: { locale: "ru" | "en" }) {
  const text = copy[locale];
  const roadHref = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}road/`;

  return (
    <section class={styles.section} id="about-road" aria-labelledby="about-road-title">
      <h2 id="about-road-title" class={styles.heading}>{text.heading}</h2>
      <div class={styles.roadGrid}>
        <AppPromoCard locale={locale} className={styles.mobileApp} />

        <FeatureCard className={styles.police} title={text.police} icon={carIcon} mobileIcon={mobileCarIcon} href={`${roadHref}#gibdd`}>
          <span class={styles.art}>
            <img src={policeCar.src} width={policeCar.width} height={policeCar.height} alt="" loading="lazy" decoding="async" />
          </span>
        </FeatureCard>

        <FeatureCard className={styles.recording} title={text.recording} icon={recordingIcon} mobileIcon={mobileRecordingIcon} href={`${roadHref}#passage-recording`}>
          <span class={styles.art}>
            <img src={securityCamera.src} width={securityCamera.width} height={securityCamera.height} alt="" loading="lazy" decoding="async" />
          </span>
        </FeatureCard>

        <FeatureCard className={styles.payment} title={text.payment} icon={paymentIcon} mobileIcon={mobilePaymentIcon} href={`${roadHref}#payment-methods`}>
          <span class={styles.art}>
            <span class={styles.cardBacking} />
            <img src={bankCard.src} width={bankCard.width} height={bankCard.height} alt="" loading="lazy" decoding="async" />
          </span>
        </FeatureCard>

        <FeatureCard className={styles.tariffs} title={text.tariffs} icon={tariffsIcon} mobileIcon={mobileTariffsIcon} href={`${roadHref}#vehicle-classes`}>
          <span class={styles.art}>
            <img src={tollReceipt.src} width={tollReceipt.width} height={tollReceipt.height} alt="" loading="lazy" decoding="async" />
            <picture><source media="(max-width: 767px)" srcSet={mobileLeftCoin} /><img class={styles.coinLeft} src={leftCoin} width="56" height="51" alt="" /></picture>
            <picture><source media="(max-width: 767px)" srcSet={mobileRightCoin} /><img class={styles.coinRight} src={rightCoin} width="53" height="49" alt="" /></picture>
          </span>
        </FeatureCard>

        <FeatureCard className={styles.transponders} title={text.transponders} icon={transponderIcon} mobileIcon={mobileTransponderIcon} tone="dark" href={`${roadHref}#transponders`}>
          <span class={styles.art}>
            <img src={transponders.src} width={transponders.width} height={transponders.height} alt="" loading="lazy" decoding="async" />
          </span>
        </FeatureCard>
      </div>
    </section>
  );
}
