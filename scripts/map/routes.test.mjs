import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {buildTariffPath,getSelectedTariffRoute,getAlternativeRoute,validateAlternatives,readTariffRoute} from '../../src/components/home/RouteMap/routes.ts';
const json=name=>JSON.parse(readFileSync(new URL('../../public/data/map/'+name,import.meta.url),'utf8'));
const stops=json('tariff-stops.json'),ids=stops.stops.map(s=>s.id),road=json('road.geojson'),gantries=json('gantries.json').items;
const alternatives=json('alternatives.geojson');
const data=validateAlternatives(alternatives,ids);
const path=buildTariffPath(road,stops);
const selection=(from,to)=>({from,to,fromLabel:from,toLabel:to,distanceKm:null,durationMinutes:null,price:null});
test('all 30 directional stop pairs have their own toll-free road geometry and metrics',()=>{
 assert.deepEqual(ids,['butovo','vidnoye','lytkarino','tomilino','kraskovo','zheleznodorozhny']);
 assert.equal(data.features.length,30);
 for(const from of ids)for(const to of ids){
  const a=getAlternativeRoute(data,selection(from,to));
  if(from===to){assert.equal(a,null);continue;}
  assert.ok(a,from+' → '+to);assert.equal(a.properties.from,from);assert.equal(a.properties.to,to);
  assert.equal(a.properties.price,0);assert.equal(a.properties.hasToll,false);
  assert.ok(a.properties.distanceKm>0);assert.ok(a.properties.durationMinutes>0);
  assert.ok(a.geometry.coordinates.length>1);
  const src=alternatives.metadata.accessPoints[from].coordinates,dst=alternatives.metadata.accessPoints[to].coordinates;
  const close=(a,b)=>Math.hypot((a[0]-b[0])*.565,a[1]-b[1])<.001;
  assert.ok(close(a.geometry.coordinates[0],src));assert.ok(close(a.geometry.coordinates.at(-1),dst));
 }
});
test('Butovo is the western entrance and the full trip covers the entire road in both directions',()=>{
 assert.deepEqual(stops.stops[0].coordinates,stops.roadStart);
 assert.equal(path.indices.get('butovo'),0);
 assert.equal(path.reverseIndices.get('butovo'),0);
 assert.equal(path.indices.get(ids.at(-1)),path.path.length-1);
 assert.equal(path.reverseIndices.get(ids.at(-1)),path.reversePath.length-1);
 assert.deepEqual(getSelectedTariffRoute(path,selection('butovo',ids.at(-1)),gantries).coordinates,path.path);
 assert.deepEqual(getSelectedTariffRoute(path,selection(ids.at(-1),'butovo'),gantries).coordinates,[...path.reversePath].reverse());
});
test('short routes and reverse routes use independent alternatives, not the original full trip',()=>{
 const full=getAlternativeRoute(data,selection(ids[0],ids.at(-1))),short=getAlternativeRoute(data,selection('lytkarino','tomilino')),reverse=getAlternativeRoute(data,selection('tomilino','lytkarino'));
 assert.notDeepEqual(full.geometry,short.geometry);assert.notEqual(full.properties.distanceKm,short.properties.distanceKm);
 assert.notEqual(full.properties.durationMinutes,short.properties.durationMinutes);assert.notDeepEqual(reverse.geometry,short.geometry);
 assert.equal(getAlternativeRoute(data,selection('unknown','tomilino')),null);
});
test('all selected toll segments and gate selections update correctly in both directions',()=>{
 for(const from of ids)for(const to of ids){
  const r=getSelectedTariffRoute(path,selection(from,to),gantries);
  if(from===to){assert.equal(r.coordinates.length,0);assert.equal(r.gantryIds.size,0);continue;}
  assert.ok(r.coordinates.length>1);
  const forward=ids.indexOf(from)<ids.indexOf(to),line=forward?path.path:path.reversePath,indices=forward?path.indices:path.reverseIndices;
  assert.deepEqual(r.coordinates[0],line[indices.get(from)]);assert.deepEqual(r.coordinates.at(-1),line[indices.get(to)]);
  for(const g of gantries.filter(g=>r.gantryIds.has(g.id)))assert.equal(g.carriageway,forward?'outer':'inner');
 }
});
test('DOM snapshot keeps zero prices, clears missing metrics and never reports NaN',()=>{
 const d={routeFrom:'butovo',routeTo:'vidnoye',routeFromLabel:'Бутово',routeToLabel:'Видное',routeDistance:'6.5',routeDuration:'5',routePrice:'0'};
 assert.deepEqual(readTariffRoute(d),{from:'butovo',to:'vidnoye',fromLabel:'Бутово',toLabel:'Видное',distanceKm:6.5,durationMinutes:5,price:0});
 assert.equal(readTariffRoute({...d,routePrice:''}).price,null);assert.equal(readTariffRoute({...d,routeDuration:'NaN'}).durationMinutes,null);assert.equal(readTariffRoute({}),null);
});
test('invalid, duplicate or tolled alternatives are rejected; missing pairs have no fallback',()=>{
 for(const edit of [f=>{f.properties.hasToll=true},f=>{f.properties.distanceKm=-1},f=>{f.properties.from='unknown'},f=>{f.geometry.coordinates[0]=[Infinity,55]}]){
  const c=structuredClone(data);edit(c.features[0]);assert.throws(()=>validateAlternatives(c,ids));
 }
 assert.throws(()=>validateAlternatives({...data,features:[data.features[0],data.features[0]]},ids));
 assert.equal(getAlternativeRoute({type:'FeatureCollection',features:[]},selection(ids[0],ids[1])),null);
});
