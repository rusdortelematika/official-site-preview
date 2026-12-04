import type { createDepthRenderer, Point3 } from './depthRenderer';
import { vehicleMeshes, type RoadModels } from "./roadModels";
import { officerMeshes, officerMinWidth, type OfficerModel } from "./officerModel";

type Point = readonly [x: number, y: number, z?: number];
type Screen = readonly [x: number, y: number];
type Project = (point: Point) => Screen;

interface SceneOptions {
  renderer?: ReturnType<typeof createDepthRenderer>;
  models?: RoadModels;
  modelOpacity?: number;
  officer?: OfficerModel;
  layout?: { left: number; top: number; width: number };
}

const desktopView = { width: 1440, height: 800, contentWidth: 1360, overlap: 18 };

export const gantryLabel = 'РусДор Телематика';

const roadLimit = 175;
const roadStart = -1900;
const standardRoadEnd = 1900;

function roadCurve(x: number) {
  return 0.00015 * x * x - 0.000000022 * x * x * x;
}

const roadStraightStart = 560;
const roadStraightSlope = 0.0003 * roadStraightStart - 0.000000066 * roadStraightStart * roadStraightStart;

// Continue along the existing tangent instead of curling the distant road upward.
function distantRoadCurve(x: number) {
  if (x <= roadStraightStart) return roadCurve(x);
  return roadCurve(roadStraightStart) + roadStraightSlope * (x - roadStraightStart);
}

function distantRoadScale(x: number) {
  const distance = Math.max(0, x - roadStraightStart);
  const transition = 180;
  // Ease into a linear taper, leaving both distant edges straight and proportional.
  const taperedDistance = distance < transition
    ? distance * distance / (2 * transition)
    : distance - transition / 2;
  return Math.max(.35, 1 - 0.00016 * taperedDistance);
}

function createDrawing(ctx: CanvasRenderingContext2D, project: Project,
  deckCurve: (x: number) => number, depthScale: (x: number) => number, roadEnd: number) {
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
    const near: Point[] = [];
    const far: Point[] = [];
    const count = Math.ceil((end - start) / 32);
    for (let i = 0; i <= count; i++) {
      const x = start + i / count * (end - start);
      const curve = deckCurve(x);
      const size = depthScale(x);
      near.push([x, curve + left * size, leftHeight * size]);
      far.push([x, curve + right * size, rightHeight * size]);
    }
    face([...near, ...far.reverse()], color);
  }

  return { project, face, roadBand, depthScale, roadEnd };
}

type Drawing = ReturnType<typeof createDrawing>;

function drawRoad(ctx: CanvasRenderingContext2D, d: Drawing, width: number, height: number, modelOpacity: number) {
  const { roadBand, face, depthScale, roadEnd } = d;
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

  for (let x = roadStart + 30; x < roadEnd - 30; x += 84 * depthScale(x)) {
    const end = x + 36 * depthScale(x);
    roadBand(-79, -76, '#d7e5ee', x, end);
    roadBand(76, 79, '#d7e5ee', x, end);
  }

  // Reveal the truss and pier shadows together with the models.
  if (modelOpacity > 0) {
    ctx.save();
    ctx.globalAlpha *= modelOpacity;
    face([[12, -roadLimit], [41, -roadLimit], [75, roadLimit], [49, roadLimit]], '#1224382d');
    face([[29, -roadLimit], [37, -roadLimit], [68, roadLimit], [62, roadLimit]], '#12243824');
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
  { renderer, models, modelOpacity = 1, officer, layout }: SceneOptions = {},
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
  const deckCurve = width >= 1280 ? distantRoadCurve : roadCurve;
  const depthScale = width >= 1280 ? distantRoadScale : () => 1;
  const roadEnd = Math.max(standardRoadEnd, Math.ceil((width - originX) / (.71 * scale) + 2 * roadLimit));
  const d = createDrawing(ctx, project, deckCurve, depthScale, roadEnd);
  ctx.clearRect(0, 0, width, height);
  drawRoad(ctx, d, width, height, renderer && models ? modelOpacity : 0);
  if (!renderer || !models) return true;

  const { frame, car, truck, truckTexture } = models;
  const officerX = 1050;
  const officerDepth = depthScale(officerX);
  const officerScale = officerDepth * 1.2;
  const officerY = deckCurve(officerX) + (roadLimit + 24) * officerDepth;
  const showOfficer = Boolean(officer && width >= officerMinWidth);
  const distance = narrow ? 345 : 490;
  const truckX = distance * (1 - 2 * progress);
  const carX = distance * (-.87 + 1.91 * progress);
  const truckScale = depthScale(truckX);
  const carScale = depthScale(carX);
  const truckY = deckCurve(truckX) - 115 * truckScale;
  const carY = deckCurve(carX) + 41 * carScale;
  const heading = (x: number) => Math.atan((deckCurve(x + 1) - deckCurve(x - 1)) / 2);
  const truckHeading = heading(truckX) + Math.PI;
  const carHeading = heading(carX);
  const officerHeading = heading(officerX) + Math.PI / 4 - 8 * Math.PI / 180;
  const rendered = renderer.draw(ctx.canvas.width, ctx.canvas.height, width, height, project, [-.5893, .5893, .639], [
    { parts: frame },
    ...(showOfficer ? officerMeshes(officer!, officerX, officerY, officerScale, officerHeading) : []),
    ...vehicleMeshes(truck, truckX, truckY, truckHeading, distance * 2 * progress, truckTexture, truckScale),
    ...vehicleMeshes(car, carX, carY, carHeading, distance * 1.91 * progress, undefined, carScale),
  ]);
  if (!rendered) return false;
  ctx.save();
  ctx.globalAlpha *= modelOpacity;
  drawVehicleShadow(ctx, d, carX, carY, carHeading, 85 * carScale, 42 * carScale);
  if (showOfficer) drawVehicleShadow(ctx, d, officerX, officerY, 0, 17 * officerScale, 13 * officerScale);
  ctx.drawImage(renderer.canvas, 0, 0, width, height);
  drawGantryLabel(ctx,project);
  ctx.restore();
  return true;
}
