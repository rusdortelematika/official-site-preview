import type { createDepthRenderer, Point3 } from './depthRenderer';
import { vehicleMeshes, type RoadModels } from "./roadModels";

type Point = readonly [x: number, y: number, z?: number];
type Screen = readonly [x: number, y: number];
type Project = (point: Point) => Screen;

interface SceneOptions {
  renderer?: ReturnType<typeof createDepthRenderer>;
  models?: RoadModels;
  modelOpacity?: number;
  layout?: { left: number; top: number; width: number };
  onGantryOffset?: (offset: Screen) => void;
}

const desktopView = { width: 1440, height: 800, contentWidth: 1360, overlap: 18 };

export const gantryLabel = 'РусДор Телематика';

const roadLimit = 175;
const roadStart = -1900;
const standardRoadEnd = 1900;

function roadCurve(x: number) {
  return 0.00015 * x * x - 0.000000022 * x * x * x;
}

// Straight desktop alignment preserves the approved gantry position and yaw.
// An isometric road keeps a constant width instead of tapering in the distance.
function desktopRoadSlope() {
  return -.16216167937808215;
}

function desktopRoadCurve(x: number) {
  return 28.196284809554115 + desktopRoadSlope() * (x + 20);
}

function createDrawing(ctx: CanvasRenderingContext2D, project: Project,
  deckCurve: (x: number) => number, depthScale: (x: number) => number, roadEnd: number,
  normalOffsets: boolean, curveSlope?: (x: number) => number) {
  const slope = curveSlope ?? ((x: number) => (deckCurve(x + .01) - deckCurve(x - .01)) / .02);
  function roadPoint(x: number, across: number, height = 0): Point3 {
    const size = depthScale(x);
    const tangent = normalOffsets ? slope(x) : 0;
    const normalLength = Math.hypot(1, tangent);
    return [
      x - tangent / normalLength * across * size,
      deckCurve(x) + across * size / normalLength,
      height * size,
    ];
  }
  const alongScale = (x: number) => normalOffsets ? Math.hypot(1, slope(x)) : 1;
  function face(points: readonly Point[], color: string | CanvasGradient) {
    ctx.beginPath();
    ctx.moveTo(...project(points[0]));
    for (const point of points.slice(1)) ctx.lineTo(...project(point));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function roadBand(left: number, right: number, color: string | CanvasGradient, start = roadStart, end = roadEnd,
    leftHeight = 0, rightHeight = leftHeight) {
    if (normalOffsets) {
      const count = Math.max(1, Math.ceil((end - start) / 16));
      const edge = (across: number, height: number, from: number, to: number, first: boolean) => {
        const sample = (x: number) => project(roadPoint(x, across, height));
        const tangent = (x: number): Screen => {
          const before = sample(x - .01), after = sample(x + .01);
          return [(after[0] - before[0]) / .02, (after[1] - before[1]) / .02];
        };
        let point = sample(from), direction = tangent(from);
        if (first) ctx.moveTo(...point);
        else ctx.lineTo(...point);
        const step = (to - from) / count;
        for (let i = 1; i <= count; i++) {
          const x = from + (to - from) * i / count;
          const next = sample(x), nextDirection = tangent(x);
          // Shared endpoint tangents give every adjacent segment the same angle.
          ctx.bezierCurveTo(
            point[0] + direction[0] * step / 3, point[1] + direction[1] * step / 3,
            next[0] - nextDirection[0] * step / 3, next[1] - nextDirection[1] * step / 3,
            ...next,
          );
          point = next;
          direction = nextDirection;
        }
      };
      ctx.beginPath();
      edge(left, leftHeight, start, end, true);
      edge(right, rightHeight, end, start, false);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      return;
    }
    const near: Point[] = [];
    const far: Point[] = [];
    const count = Math.ceil((end - start) / 32);
    for (let i = 0; i <= count; i++) {
      const x = start + i / count * (end - start);
      near.push(roadPoint(x, left, leftHeight));
      far.push(roadPoint(x, right, rightHeight));
    }
    face([...near, ...far.reverse()], color);
  }

  return { project, face, roadBand, depthScale, roadEnd, roadPoint, alongScale, slope };
}

type Drawing = ReturnType<typeof createDrawing>;

function drawRoad(ctx: CanvasRenderingContext2D, d: Drawing, width: number, height: number,
  modelOpacity: number, gantryPose: (point: Point3) => Point3) {
  const { roadBand, face, depthScale, roadEnd, alongScale } = d;
  const asphalt = ctx.createLinearGradient(width * .18, height * .82, width * .88, height * .18);
  asphalt.addColorStop(0, '#2c3c50');
  asphalt.addColorStop(.52, '#35485e');
  asphalt.addColorStop(1, '#293b51');

  roadBand(-roadLimit, roadLimit, '#728597');
  roadBand(-162, 162, asphalt);
  roadBand(-157, -154, '#f2f8fb');
  roadBand(154, 157, '#f2f8fb');
  roadBand(-4, 4, '#24374e');
  roadBand(-5.7, -3.7, '#9ebacc');
  roadBand(3.7, 5.7, '#9ebacc');

  for (let x = roadStart + 30; x < roadEnd - 30; x += 84 * depthScale(x) / alongScale(x)) {
    const end = x + 36 * depthScale(x) / alongScale(x);
    roadBand(-79, -76, '#d7e5ee', x, end);
    roadBand(76, 79, '#d7e5ee', x, end);
  }

  // Reveal the truss and pier shadows together with the models.
  if (modelOpacity > 0) {
    ctx.save();
    ctx.globalAlpha *= modelOpacity;
    const shadow = (points: readonly Point[]) => points.map(([x, y, z = 0]) => gantryPose([x, y, z]));
    face(shadow([[12, -roadLimit], [41, -roadLimit], [75, roadLimit], [49, roadLimit]]), '#1224382d');
    face(shadow([[29, -roadLimit], [37, -roadLimit], [68, roadLimit], [62, roadLimit]]), '#12243824');
    ctx.restore();
  }

  const curbHeight = 4;
  const curbOuter = roadLimit + 1;
  const curbInner = 168;
  for (const side of [-1, 1]) {
    const outer = side * curbOuter;
    const inner = side * curbInner;
    const visibleEdge = Math.max(inner, outer);
    roadBand(visibleEdge, visibleEdge, '#8a9daf', roadStart, roadEnd, 0, curbHeight);
    roadBand(Math.min(inner, outer), visibleEdge, '#c2cfdc', roadStart, roadEnd, curbHeight);
    roadBand(Math.min(side * 163, inner), Math.max(side * 163, inner), '#1c9aea');
  }
}

function drawGantryLabel(ctx: CanvasRenderingContext2D, project: Project) {
  const anchor: Point3 = [4 - 1.012 * 34, 0, 5.60 * 24];
  const [sx, sy] = project(anchor);
  const [tx, ty] = project([anchor[0], 1, anchor[2]]);
  const [vx, vy] = project([anchor[0], 0, anchor[2] - 1]);
  ctx.save();
  ctx.transform(tx - sx, ty - sy, vx - sx, vy - sy, sx, sy);
  ctx.fillStyle = '#f3fbff';
  ctx.font = '600 9px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gantryLabel, 0, .5, 130);
  ctx.restore();
}

function drawVehicleShadow(ctx: CanvasRenderingContext2D, d: Drawing,
  x: number, y: number, heading: number, length: number, width: number) {
  const cos = Math.cos(heading), sin = Math.sin(heading);
  ctx.save();
  const [px, py] = d.project([x, y]);
  const [ax, ay] = d.project([x + cos, y + sin]);
  const [bx, by] = d.project([x - sin, y + cos]);
  ctx.transform(ax - px, ay - py, bx - px, by - py, px, py);
  ctx.scale(length * .58, width * .75);
  const shadow = ctx.createRadialGradient(0, 0, .25, 0, 0, 1);
  shadow.addColorStop(0, '#0715239c');
  shadow.addColorStop(1, '#07152300');
  ctx.fillStyle = shadow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  { renderer, models, modelOpacity = 1, layout, onGantryOffset }: SceneOptions = {},
) {
  const narrow = width <= 650;
  const layoutScale = layout ? layout.width / desktopView.contentWidth : 1;
  const scale = layout
    ? Math.min(desktopView.width / 1020, desktopView.height / 660) * layoutScale
    : Math.min(width / (narrow ? 555 : 1020), height / (narrow ? 550 : 660));
  // Keep the near road aligned with the content below as the viewport grows.
  const originX = layout
    ? layout.left + (desktopView.width * .51 - (desktopView.width - desktopView.contentWidth) / 2) * layoutScale
    : width * .51;
  const originY = layout
    ? layout.top - (desktopView.height * .4 - desktopView.overlap) * layoutScale
    : height * (narrow ? .575 : .60);
  const project: Project = ([x, y, z = 0]) => [
    originX + scale * (.71 * x + .71 * y),
    originY + scale * (-.45 * x + .45 * y - .83 * z),
  ];
  const curvedDesktop = width >= 1280;
  const deckCurve = curvedDesktop ? desktopRoadCurve : roadCurve;
  const depthScale = () => 1;
  const roadEnd = Math.max(standardRoadEnd, Math.ceil((width - originX) / (.71 * scale) + 2 * roadLimit));
  const d = createDrawing(ctx, project, deckCurve, depthScale, roadEnd, curvedDesktop, curvedDesktop ? desktopRoadSlope : undefined);
  const heading = (x: number) => Math.atan(d.slope(x));
  const gantryStation = curvedDesktop ? -20 : 0;
  const gantryCenter = d.roadPoint(gantryStation, 0);
  const gantryAngle = curvedDesktop ? heading(gantryStation) : 0;
  const gantryCos = Math.cos(gantryAngle), gantrySin = Math.sin(gantryAngle);
  const gantryPose = ([x, y, z]: Point3): Point3 => [
    gantryCenter[0] + gantryCos * x - gantrySin * y,
    gantryCenter[1] + gantrySin * x + gantryCos * y,
    z,
  ];
  const originalFoot = project([0, 200, 0]);
  const turnedFoot = project(gantryPose([0, 200, 0]));
  onGantryOffset?.([turnedFoot[0] - originalFoot[0], turnedFoot[1] - originalFoot[1]]);
  ctx.clearRect(0, 0, width, height);
  drawRoad(ctx, d, width, height, renderer && models ? modelOpacity : 0, gantryPose);
  if (!renderer || !models) return true;

  const { frame, snow, car, truck, truckTexture } = models;
  const distance = narrow ? 345 : 490;
  // Keep both vehicles fully on screen at the start of the tighter desktop bend.
  const truckX = distance * ((curvedDesktop ? .79 : 1) - 2 * progress);
  const carX = distance * ((curvedDesktop ? -.75 : -.87) + 1.91 * progress);
  const truckScale = depthScale(truckX);
  const carScale = depthScale(carX);
  const [truckWorldX, truckY] = d.roadPoint(truckX, -115);
  const [carWorldX, carY] = d.roadPoint(carX, 41);
  const truckHeading = heading(truckX) + Math.PI;
  const carHeading = heading(carX);
  const rendered = renderer.draw(ctx.canvas.width, ctx.canvas.height, width, height, project, [-.5893, .5893, .639], [
    { parts: frame, pose: gantryPose },
    { parts: snow, pose: gantryPose, unlit: true },
    ...vehicleMeshes(truck, truckWorldX, truckY, truckHeading, distance * 2 * progress, truckTexture, truckScale),
    ...vehicleMeshes(car, carWorldX, carY, carHeading, distance * 1.91 * progress, undefined, carScale),
  ]);
  if (!rendered) return false;
  ctx.save();
  ctx.globalAlpha *= modelOpacity;
  drawVehicleShadow(ctx, d, carWorldX, carY, carHeading, 85 * carScale, 42 * carScale);
  ctx.drawImage(renderer.canvas, 0, 0, width, height);
  drawGantryLabel(ctx, ([x, y, z = 0]) => project(gantryPose([x, y, z])));
  ctx.restore();
  return true;
}
