import type {MeshInstance, PackedMesh, Point3} from './depthRenderer';

export interface OfficerModel {
  packed: PackedMesh;
}

export const officerMinWidth = 2560;

export async function loadOfficerModel(url: string, signal: AbortSignal): Promise<OfficerModel> {
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error(`Unable to load officer model (${response.status})`);
  return response.json();
}

export function officerMeshes(model: OfficerModel, x: number, y: number, scale: number, heading: number): MeshInstance[] {
  const cos = Math.cos(heading), sin = Math.sin(heading);
  return [{
    packed: model.packed,
    pose:([a,b,c]: Point3): Point3 => [
      x + scale * (cos * a - sin * b),
      y + scale * (sin * a + cos * b),
      c * scale,
    ],
  }];
}
