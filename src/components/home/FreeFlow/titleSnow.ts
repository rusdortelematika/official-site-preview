/** Snow follows the complete, shaped text mask, including the corners of each stroke. */
export function mountTitleSnow(title: HTMLElement, canvas: HTMLCanvasElement) {
  let disposed = false;
  let pending = 0;

  const paint = () => {
    pending = 0;
    if (disposed) return;
    const bounds = title.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const style = getComputedStyle(title);
    const fontSize = Number.parseFloat(style.fontSize);
    const padding = 8;
    const width = Math.ceil(bounds.width);
    const height = Math.ceil(bounds.height + padding * 2);
    // A half-pixel mask catches antialiased stroke corners that a 1px mask misses.
    const density = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    canvas.width = Math.ceil(width * density);
    canvas.height = Math.ceil(height * density);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(density, density);

    const mask = document.createElement("canvas");
    const resolution = 2;
    mask.width = width * resolution;
    mask.height = height * resolution;
    const ink = mask.getContext("2d", { willReadFrequently: true });
    if (!ink) return;
    ink.scale(resolution, resolution);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.textBaseline = "alphabetic";
    const ascent = ink.measureText("M").fontBoundingBoxAscent || fontSize;
    const range = document.createRange();
    const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    const glyphs: { character: string; rect: DOMRect }[] = [];
    const lines: { text: string; left: number; top: number }[] = [];
    let node: Node | null;

    // Shape each complete visual line once, rather than rasterizing isolated letters.
    // This preserves kerning and aligns the mask with all three strokes of ж, н, etc.
    while ((node = walker.nextNode())) {
      const text = node.textContent || "";
      for (let index = 0; index < text.length; index++) {
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        const rect = range.getBoundingClientRect();
        const character = text[index];
        glyphs.push({ character, rect });
        const line = lines.find(item => Math.abs(item.top - rect.top) < 1);
        if (line) line.text += character;
        else lines.push({ text: character, left: rect.left, top: rect.top });
      }
    }
    for (const line of lines) ink.fillText(line.text, line.left - bounds.left, line.top - bounds.top + padding + ascent);
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const thickness = Math.max(2.8, fontSize * .11);
    let caps = 0;
    let supportPoints = 0;
    let coveredPoints = 0;
    const supports: { x: number; y: number }[] = [];

    for (const { character, rect } of glyphs) {
      if (/\s|-/.test(character)) continue;
      const left = Math.max(0, Math.floor((rect.left - bounds.left - .75) * resolution));
      const right = Math.min(mask.width - 1, Math.ceil((rect.right - bounds.left + .75) * resolution));
      const top = Math.max(0, Math.floor((rect.top - bounds.top + padding) * resolution));
      const bottom = Math.min(mask.height - 1, Math.ceil((rect.bottom - bounds.top + padding) * resolution));
      const contour: { x: number; y: number }[] = [];
      for (let x = left; x <= right; x++) {
        for (let y = top; y <= bottom; y++) {
          if (pixels[(y * mask.width + x) * 4 + 3] > 20) {
            contour.push({ x: x / resolution, y: y / resolution });
            break;
          }
        }
      }
      if (!contour.length) continue;
      const highest = Math.min(...contour.map(point => point.y));
      let run: typeof contour = [];
      const drawCap = () => {
        if (run.length < Math.max(4, fontSize * .065 * resolution)) { run = []; return; }
        // Cover the entire support, with a small overhang at both ends. Do not
        // trim by contour slope: doing so exposes wedges at diagonal stroke ends.
        const first = run[0], last = run[run.length - 1];
        const cap = [{ x: first.x - .65, y: first.y }, ...run, { x: last.x + .65, y: last.y }];
        ctx.beginPath();
        cap.forEach(({ x, y }, i) => {
          const taper = Math.pow(Math.sin(Math.PI * i / (cap.length - 1)), .35);
          const mound = 1 + thickness * taper * (.85 + .1 * Math.sin(x * .35));
          const smoothY = (cap[Math.max(0, i - 1)].y + y * 2 + cap[Math.min(cap.length - 1, i + 1)].y) / 4;
          const upperY = Math.min(smoothY - mound, y - 1.2);
          if (!i) ctx.moveTo(x, upperY); else ctx.lineTo(x, upperY);
        });
        for (let i = cap.length - 1; i >= 0; i--) ctx.lineTo(cap[i].x, cap[i].y + 2.5);
        ctx.closePath();
        ctx.fillStyle = "#fbfdff";
        ctx.strokeStyle = "#cbdbe7";
        ctx.lineWidth = .55;
        ctx.lineJoin = "round";
        ctx.shadowColor = "#516e8c40";
        ctx.shadowBlur = 1.3;
        ctx.shadowOffsetY = 1;
        ctx.fill();
        ctx.shadowColor = "transparent";
        // Seal antialiased corners too, including the very narrow tops of t and ж.
        ctx.strokeStyle = "#fbfdff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = "#cbdbe7";
        ctx.lineWidth = .55;
        ctx.stroke();
        supports.push(...run);
        caps++;
        run = [];
      };
      for (const point of contour) {
        const upperSurface = point.y <= highest + fontSize * .13;
        if (!upperSurface || (run.length && point.x > run[run.length - 1].x + 1 / resolution)) drawCap();
        if (upperSurface) run.push(point);
      }
      drawCap();
    }
    // Coverage is observable for visual checks: every selected support must be filled.
    const snow = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    for (const point of supports) {
      const x = Math.min(canvas.width - 1, Math.max(0, Math.round(point.x * density)));
      const y = Math.min(canvas.height - 1, Math.max(0, Math.round((point.y + .5) * density)));
      supportPoints++;
      if (snow[(y * canvas.width + x) * 4 + 3] > 240) coveredPoints++;
    }
    canvas.dataset.snowCaps = String(caps);
    canvas.dataset.snowCoverage = String(supportPoints ? coveredPoints / supportPoints : 0);
  };
  const schedule = () => { if (!disposed && !pending) pending = requestAnimationFrame(paint); };
  const resize = new ResizeObserver(schedule);
  resize.observe(title);
  void document.fonts.ready.then(schedule);
  schedule();
  return () => { disposed = true; cancelAnimationFrame(pending); resize.disconnect(); };
}
