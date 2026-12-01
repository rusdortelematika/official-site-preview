export type AppDownloadId = "appStore" | "googlePlay" | "ruStore" | "appGallery" | "getApps" | "apk";

// Add the application's actual store URLs and APK URL when they are available.
// A null destination is rendered as an unavailable download option, without a link.
export const appDownloads: Record<AppDownloadId, string | null> = {
  appStore: null,
  googlePlay: null,
  ruStore: null,
  appGallery: null,
  getApps: null,
  apk: null,
};
