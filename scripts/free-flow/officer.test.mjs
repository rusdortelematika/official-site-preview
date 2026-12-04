import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {officerMeshes} from '../../src/components/home/FreeFlow/officerModel.ts';
const near = (a,b) => a.forEach((value,i) => assert.ok(Math.abs(value-b[i])<1e-5, `${a} != ${b}`));

test('the enlarged and turned officer keeps his ground anchor', () => {
  const pose = officerMeshes({packed:{vertices:'',indices:''}},10,20,1.2,Math.PI/2)[0].pose;
  near(pose([0,0,0]),[10,20,0]);
  near(pose([1,0,2]),[10,21.2,2.4]);
});

test('the supplied model is baked into a single static mesh without animation tracks', async () => {
  const model = JSON.parse(await readFile(new URL('../../src/assets/pages/home/free-flow/officer-model.json', import.meta.url)));
  assert.deepEqual(Object.keys(model),['packed']);
  const vertices=Buffer.from(model.packed.vertices,'base64'),indices=Buffer.from(model.packed.indices,'base64');
  assert.equal(vertices.length%12,0);
  assert.equal(indices.length%6,0);
  assert.equal(indices.length/6,17314);
  for(let i=0;i<indices.length;i+=2)assert.ok(indices.readUInt16LE(i)<vertices.length/12);
});
