import test from "node:test";
import assert from "node:assert/strict";
import { previewCamera } from "../../src/components/home/RouteMap/previewCamera.ts";

const bounds = [[37.5, 55.4], [38, 55.8]];
const project = ([lng, lat], camera, width, height) => {
  const mercator = ([x, y]) => [x / 360, -Math.log(Math.tan(Math.PI / 4 + y * Math.PI / 360)) / (2 * Math.PI)];
  const point = mercator([lng, lat]), center = mercator(camera.center);
  const world = 512 * 2 ** camera.zoom;
  return [width / 2 + (point[0] - center[0]) * world, height / 2 + (point[1] - center[1]) * world];
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);

test("reference export frames keep the road within their original padded region", () => {
  for (const [width, height, mobile, padding] of [
    [1360, 600, false, {left:32,right:320,top:20,bottom:32}],
    [320, 640, true, {left:32,right:32,top:250,bottom:32}],
  ]) {
    const camera = previewCamera(bounds, width, height, mobile);
    const nw = project([bounds[0][0], bounds[1][1]], camera, width, height);
    const se = project([bounds[1][0], bounds[0][1]], camera, width, height);
    near((nw[0] + se[0]) / 2, (padding.left + width - padding.right) / 2);
    near((nw[1] + se[1]) / 2, (padding.top + height - padding.bottom) / 2);
    assert.ok(nw[0] >= padding.left - 1e-7 && se[0] <= width - padding.right + 1e-7);
    assert.ok(nw[1] >= padding.top - 1e-7 && se[1] <= height - padding.bottom + 1e-7);
  }
});

test("interactive landmarks match the centered object-fit cover preview at every viewport", () => {
  for (const [referenceWidth, referenceHeight, mobile, sizes] of [
    [1360, 600, false, [[720,600],[960,600],[1200,600],[1360,600]]],
    [320, 640, true, [[288,640],[358,640],[720,640]]],
  ]) {
    const original = previewCamera(bounds, referenceWidth, referenceHeight, mobile);
    for (const [width, height] of sizes) {
      const camera = previewCamera(bounds, width, height, mobile);
      const scale = Math.max(width / referenceWidth, height / referenceHeight);
      for (const point of [bounds[0], bounds[1], [37.8,55.6]]) {
        const exported = project(point, original, referenceWidth, referenceHeight);
        const interactive = project(point, camera, width, height);
        near(interactive[0], exported[0] * scale + (width - referenceWidth * scale) / 2);
        near(interactive[1], exported[1] * scale + (height - referenceHeight * scale) / 2);
      }
    }
  }
});
