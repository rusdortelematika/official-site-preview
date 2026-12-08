import type { MeshPart, Point3 } from "./depthRenderer";

/** Perimeter lights share the truck's pose and the scene's depth buffer. */
export function createTruckGarland(): MeshPart[] {
  const cable: number[] = [];
  const warm: number[] = [];
  const amber: number[] = [];
  const paths: Point3[][] = [];
  const rear = -96.4, front = 49.7, roof = 57.8, sill = 19.4;
  for (const side of [-1, 1]) {
    paths.push([
      [rear, side * 18.3, roof], [front, side * 18.3, roof],
      [front, side * 20.4, sill], [rear, side * 20.4, sill], [rear, side * 18.3, roof],
    ]);
    paths.push([
      [60.55, side * 15, 60], [71.07, side * 14.37, 57.5],
      [83.81, side * 12.58, 53.4], [90, side * 13, 51],
      [92.49, side * 15, 45.4], [98, side * 19, 24.4],
      [98, side * 19, 17.5], [60.55, side * 19, 17.5],
    ]);
  }
  paths.push([[rear, -18.3, roof], [rear, 18.3, roof]]);
  paths.push([[front, -18.3, roof], [front, 18.3, roof]]);
  paths.push([[rear, -20.4, sill], [rear, 20.4, sill]]);
  paths.push([[60.55, -15, 60], [60.55, 15, 60]]);
  paths.push([[98, -19, 17.5], [98, 19, 17.5]]);

  const bulb = ([x, y, z]: Point3, target: number[]) => {
    const r = 1.4;
    const equator: Point3[] = [[x + r, y, z], [x, y + r, z], [x - r, y, z], [x, y - r, z]];
    for (let i = 0; i < 4; i++) {
      const a = equator[i], b = equator[(i + 1) % 4];
      target.push(x, y, z + r, ...a, ...b, x, y, z - r, ...b, ...a);
    }
  };
  let count = 0;
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      const d = b.map((value, axis) => value - a[axis]);
      const length = Math.hypot(...d);
      const along = d.map(value => value / length);
      const normal = Math.abs(along[2]) < .9 ? [-along[1], along[0], 0] : [1, 0, 0];
      const n = Math.hypot(...normal);
      const offset = normal.map(value => value / n * .26);
      const corners = [a.map((v, k) => v + offset[k]), b.map((v, k) => v + offset[k]), b.map((v, k) => v - offset[k]), a.map((v, k) => v - offset[k])];
      cable.push(...corners[0], ...corners[1], ...corners[2], ...corners[0], ...corners[2], ...corners[3]);
      const steps = Math.max(1, Math.round(length / 5.8));
      for (let step = 0; step < steps; step++) {
        const p = a.map((value, k) => value + d[k] * step / steps) as unknown as Point3;
        bulb(p, count++ % 5 === 0 ? amber : warm);
      }
    }
  }
  return [
    { color: [.94, .68, .31], positions: cable },
    { color: [1, .96, .76], positions: warm },
    { color: [1, .81, .40], positions: amber },
  ];
}
