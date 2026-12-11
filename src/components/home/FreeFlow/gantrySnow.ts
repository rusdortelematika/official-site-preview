import type { MeshPart, Point3 } from "./depthRenderer";

/** Thin snow caps follow the existing gantry surfaces and share its depth buffer. */
export function createGantrySnow(frame: readonly MeshPart[]): MeshPart[] {
  const top: number[] = [];
  const sides: number[] = [];
  const edges = new Map<string, { a: Point3; b: Point3; count: number; display: boolean }>();
  const key = (p: Point3) => p.map(value => value.toFixed(3)).join(",");
  const snowHeight = ([x, y, z]: Point3, display: boolean): Point3 => [x, y, z + (display
    ? 1.2 + .25 * Math.sin(y * .11) + .1 * Math.cos(x * .4 + y * .07)
    : 3.8 + .8 * Math.sin(y * .11) + .4 * Math.cos(x * .4 + y * .07))];

  for (const { positions } of frame) {
    for (let i = 0; i < positions.length; i += 9) {
      const a = positions.slice(i, i + 3) as unknown as Point3;
      const b = positions.slice(i + 3, i + 6) as unknown as Point3;
      const c = positions.slice(i + 6, i + 9) as unknown as Point3;
      const normalZ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      // The source frame uses clockwise winding for horizontal top faces.
      if (a[2] < 123 || Math.max(a[2], b[2], c[2]) - Math.min(a[2], b[2], c[2]) > .02 || normalZ >= -1) continue;
      // Leave a thin inset cap on the sign housings; the front edge must not
      // hang over the lettering. Snow on the truss and equipment stays intact.
      const display = [a, b, c].every(([x, y, z]) => x < -20 && Math.abs(y) < 73 && z >= 128 && z < 140);
      const inset = ([x, y, z]: Point3): Point3 => display && z > 138 ? [Math.max(x, -28.9), y, z] : [x, y, z];
      const [baseA, baseB, baseC] = [a, b, c].map(inset);
      top.push(...snowHeight(baseA, display), ...snowHeight(baseC, display), ...snowHeight(baseB, display));
      for (const [start, end] of [[baseA, baseB], [baseB, baseC], [baseC, baseA]]) {
        const edgeKey = `${display ? "display" : "frame"}:${[key(start), key(end)].sort().join("/")}`;
        const edge = edges.get(edgeKey);
        if (edge) edge.count++;
        else edges.set(edgeKey, { a: start, b: end, count: 1, display });
      }
    }
  }
  // Extrude only the perimeter; shared triangle edges must not leave diagonal seams.
  for (const { a, b, count, display } of edges.values()) {
    if (count !== 1) continue;
    const highA = snowHeight(a, display), highB = snowHeight(b, display);
    sides.push(...a, ...b, ...highB, ...a, ...highB, ...highA);
  }
  return [
    { color: [.82, .88, .93], positions: sides },
    { color: [.97, .985, 1], positions: top },
  ];
}
