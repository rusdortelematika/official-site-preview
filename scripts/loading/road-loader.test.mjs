import test from 'node:test';
import assert from 'node:assert/strict';
import { mountRoadLoader } from '../../src/components/common/RoadLoader/roadScene.ts';

function environment(t) {
  const originals = new Map();
  const set = (name, value) => {
    originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {configurable:true,writable:true,value});
  };
  t.after(() => {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  });
  const images=[], frames=[];
  const context = draws => new Proxy({
    drawImage: image => draws.push(image),
    createRadialGradient: () => ({addColorStop(){}}),
  }, {get:(target,key)=>key in target?target[key]:()=>{}});
  const canvas = () => {
    const draws=[];
    return {width:0,height:0,draws,getContext:()=>context(draws),getBoundingClientRect:()=>({width:192})};
  };
  set('Image', class {
    constructor(){images.push(this);this.pending=new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;});}
    decode(){return this.pending;}
  });
  set('document',{hidden:false,createElement:canvas,addEventListener(){},removeEventListener(){}});
  set('window',{devicePixelRatio:2,addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}})});
  set('ResizeObserver',class {observe(){} disconnect(){}});
  set('requestAnimationFrame',fn=>{frames.push(fn);return frames.length;});
  set('cancelAnimationFrame',()=>{});
  return {images,frames,canvas:canvas()};
}

test('a visible animation frame waits for both decoded assets, then contains car and logo together',async t=>{
  const env=environment(t);
  let complete=0;
  const engine=mountRoadLoader(env.canvas,'car','logo',()=>{},{onReady:()=>{
    assert.ok(env.canvas.draws.includes(env.images[0]));
    assert.ok(env.canvas.draws.includes(env.images[1]));
    complete++;
  }});
  assert.equal(env.canvas.draws.length,0);
  env.images[0].resolve(); await Promise.resolve();
  assert.equal(env.canvas.draws.length,0);
  assert.equal(complete,0);
  env.images[1].resolve(); await engine.ready;
  assert.equal(complete,1);
  assert.ok(env.frames.length>0);
  engine.dispose();
});

test('a failed asset leaves the complete poster in place rather than exposing a partial canvas',async t=>{
  const env=environment(t);let complete=0;
  const engine=mountRoadLoader(env.canvas,'car','logo',()=>{},{onReady:()=>complete++});
  env.images[0].resolve();env.images[1].reject(new Error('Decode failed'));
  await engine.ready;
  assert.equal(complete,0);assert.equal(env.canvas.draws.length,0);assert.equal(env.frames.length,0);
  engine.dispose();
});

test('leaving the loader before decoding completes cannot start or reveal a stale animation',async t=>{
  const env=environment(t);let complete=0;
  const engine=mountRoadLoader(env.canvas,'car','logo',()=>{},{onReady:()=>complete++});
  engine.dispose();env.images.forEach(image=>image.resolve());await engine.ready;
  assert.equal(complete,0);assert.equal(env.canvas.draws.length,0);assert.equal(env.frames.length,0);
});

test('the paused first-frame export draws the same complete composition without starting motion',async t=>{
  const env=environment(t);
  const engine=mountRoadLoader(env.canvas,'car','logo',()=>{},{paused:true});
  env.images.forEach(image=>image.resolve());await engine.ready;
  assert.ok(env.canvas.draws.includes(env.images[0]));assert.ok(env.canvas.draws.includes(env.images[1]));
  assert.equal(env.frames.length,0);engine.dispose();
});
