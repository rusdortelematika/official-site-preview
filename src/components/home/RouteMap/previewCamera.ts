// Match the camera used to export the local previews, including object-fit: cover.
// Keep these viewports/paddings in sync with scripts/privacy/map-preview-export.astro.example.
const desktop = { width: 1360, height: 600, top: 20, right: 320, bottom: 32, left: 32 };
const mobile = { width: 320, height: 640, top: 250, right: 32, bottom: 32, left: 32 };
const mercatorY = (latitude: number) => (1 - Math.asinh(Math.tan(latitude * Math.PI / 180)) / Math.PI) / 2;

export function previewCamera(bounds: [[number, number], [number, number]], width: number, height: number, mobileLayout: boolean) {
  const reference = mobileLayout ? mobile : desktop;
  const [[west, south], [east, north]] = bounds;
  const x0 = (west + 180) / 360, x1 = (east + 180) / 360;
  const y0 = mercatorY(north), y1 = mercatorY(south);
  const zoom = Math.min(11,
    Math.log2((reference.width - reference.left - reference.right) / (512 * (x1 - x0))),
    Math.log2((reference.height - reference.top - reference.bottom) / (512 * (y1 - y0))),
  );
  const worldSize = 512 * 2 ** zoom;
  const x = (x0 + x1) / 2 - (reference.left - reference.right) / (2 * worldSize);
  const y = (y0 + y1) / 2 - (reference.top - reference.bottom) / (2 * worldSize);
  return {
    center: [x * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI] as [number, number],
    zoom: zoom + Math.log2(Math.max(width / reference.width, height / reference.height)),
  };
}
