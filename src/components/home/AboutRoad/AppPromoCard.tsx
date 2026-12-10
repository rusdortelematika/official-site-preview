import appleIcon from "../../../assets/icons/app/apple.svg?url";
import androidIcon from "../../../assets/icons/app/android.svg?url";
import arrowIcon from "../../../assets/icons/home/arrow-up-right.svg?url";
import mobileArrow from "../../../assets/pages/home/road/mobile/download-arrow.svg?url";
import phone from "../../../assets/pages/home/road/app/smartphone.png";
import qrRu from "../../../assets/pages/home/road/app/qr-ru.svg?url";
import qrEn from "../../../assets/pages/home/road/app/qr-en.svg?url";
import styles from "./AppPromoCard.module.css";

interface Props {
  locale: "ru" | "en";
  className?: string;
}

export function AppPromoCard({ locale, className }: Props) {
  const text = locale === "ru"
    ? { title: "Мобильное\nприложение", and: "и", download: "Скачать", label: "Мобильное приложение для iOS и Android" }
    : { title: "Mobile\napp", and: "and", download: "Download", label: "Mobile app for iOS and Android" };
  const href = `${import.meta.env.BASE_URL}${locale === "en" ? "en/" : ""}app/`;

  return (
    <a class={[styles.card, className].filter(Boolean).join(" ")} href={href} aria-label={text.label}>
      <span class={styles.content}>
        <span class={styles.platforms} aria-hidden="true">
          <span class={`${styles.platformIcon} ${styles.iosPlatform}`} style={{ "--platform-icon": `url("${appleIcon}")` }} />
          <span class={styles.iosPlatform}>iOS {text.and}</span>
          <span class={`${styles.platformIcon} ${styles.androidIcon}`} style={{ "--platform-icon": `url("${androidIcon}")` }} />
          <span>Android</span>
        </span>
        <span class={styles.title}>{text.title}</span>
        <span class={styles.qr} aria-hidden="true">
          <img src={locale === "ru" ? qrRu : qrEn} width="164" height="164" alt="" loading="lazy" decoding="async" />
        </span>
      </span>
      <img class={styles.phone} src={phone.src} width={phone.width} height={phone.height} alt="" loading="lazy" decoding="async" />
      <span class={styles.mobileLink} aria-hidden="true">{text.download}<picture><source media="(max-width: 767px)" srcSet={mobileArrow} /><img src={arrowIcon} width="16" height="16" alt="" /></picture></span>
    </a>
  );
}
