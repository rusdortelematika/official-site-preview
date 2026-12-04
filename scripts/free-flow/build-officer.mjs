// Convert the supplied GLB into the existing road renderer's compact mesh format.
// Run: node scripts/free-flow/build-officer.mjs
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const input = new URL('../../src/assets/models/home/inflatable-police.glb', import.meta.url);
const output = new URL('../../src/assets/pages/home/free-flow/officer-model.json', import.meta.url);
const bytes = await readFile(input);
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
asset.scene.updateMatrixWorld(true);
const unit = 22;
const diagonal = Math.SQRT1_2;
const basis = new THREE.Matrix4().set(diagonal,0,-diagonal,0, diagonal,0,diagonal,0, 0,1,0,0, 0,0,0,1);
const normalBasis = new THREE.Matrix3().setFromMatrix4(basis);
// Bake the resting pose into one static mesh; animation tracks stay in the source GLB only.
const group = {vertices: [], indices: []};
let triangleCount = 0;
asset.scene.traverse(mesh => {
  if (!mesh.isMesh) return;
  assert(!Array.isArray(mesh.material), 'GLB primitives must have a single material');
  const color = mesh.material.color.clone().convertLinearToSRGB();
  const rgb = color.toArray().map(value => Math.round(255 * THREE.MathUtils.clamp(value, 0, 1)));
  const position = mesh.geometry.attributes.position;
  const normals = mesh.geometry.attributes.normal;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  const offset = group.vertices.length / 12;
  for (let i = 0; i < position.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(basis).multiplyScalar(unit);
    const n = new THREE.Vector3().fromBufferAttribute(normals, i).applyMatrix3(normalMatrix).applyMatrix3(normalBasis).normalize();
    const vertex = Buffer.alloc(12);
    for (let axis = 0; axis < 3; axis++) {
      const coordinate = Math.round(p.getComponent(axis) * 100);
      assert(coordinate >= -32768 && coordinate <= 32767, 'Officer vertex exceeds the packed format');
      vertex.writeInt16LE(coordinate, axis * 2);
      vertex.writeInt8(Math.round(n.getComponent(axis) * 127), 6 + axis);
      vertex[9 + axis] = rgb[axis];
    }
    group.vertices.push(...vertex);
  }
  const indices = mesh.geometry.index?.array ?? Array.from({length:position.count}, (_, i) => i);
  for (const index of indices) group.indices.push(offset + index);
  triangleCount += indices.length / 3;
});
assert(group.vertices.length / 12 < 65536, 'Officer exceeds 16-bit indices');
const indices = Buffer.alloc(group.indices.length * 2);
group.indices.forEach((index, i) => indices.writeUInt16LE(index, i * 2));
const data = JSON.stringify({packed:{vertices:Buffer.from(group.vertices).toString('base64'), indices:indices.toString('base64')}});
await writeFile(output, data + '\n');
console.log(`Static officer: 1 draw call, ${triangleCount} triangles, ${Buffer.byteLength(data)} bytes`);
