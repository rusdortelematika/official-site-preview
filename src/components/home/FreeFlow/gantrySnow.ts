import type { MeshPart, Point3 } from "./depthRenderer";

/** Thin snow caps follow the existing gantry surfaces and share its depth buffer. */
export function createGantrySnow(frame: readonly MeshPart[]): MeshPart[] {
  const top: number[] = [];
  const sides: number[] = [];
  const edges = new Map<string, { a: Point3; b: Point3; count: number }>();
  const key = (p: Point3) => p.map(value => value.toFixed(3)).join(",");
  const snowHeight = ([x, y, z]: Point3): Point3 => [x, y, z + 3.8 + .8 * Math.sin(y * .11) + .4 * Math.cos(x * .4 + y * .07)];

  for (const { positions } of frame) {
    for (let i = 0; i < positions.length; i += 9) {
      const a = positions.slice(i, i + 3) as unknown as Point3;
      const b = positions.slice(i + 3, i + 6) as unknown as Point3;
      const c = positions.slice(i + 6, i + 9) as unknown as Point3;
      const normalZ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      // The source frame uses clockwise winding for horizontal top faces.
      if (a[2] < 123 || Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]) > .02 || normalZ >= -1) continue;
      top.push(...snowHeight(a), ...snowHeight(c), ...snowHeight(b));
      for (const [start, end] of [[a, b], [b, c], [c, a]]) {
        const edgeKey = [key(start), key(end)].sort().join("/");
        const edge = edges.get(edgeKey);
        if (edge) edge.count++;
        else edges.set(edgeKey, { a: start, b: end, count: 1 });
      }
    }
  }
  // Extrude only the perimeter; shared triangle edges must not leave diagonal seams.
  for (const { a, b, count } of edges.values()) {
    if (count !== 1) continue;
    const highA = snowHeight(a), highB = snowHeight(b);
    sides.push(...a, ...b, ...highB, ...a, ...highB, ...highA);
  }
  return [
    { color: [.82, .88, .93], positions: sides },
    { color: [.97, .985, 1], positions: top },
  ];
}
