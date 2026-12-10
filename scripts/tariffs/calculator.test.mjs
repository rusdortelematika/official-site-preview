import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { calculate, validateConfig } from '../../src/components/home/Tariffs/calculator.ts';

const data = JSON.parse(await readFile(new URL('../../public/data/tariffs.json', import.meta.url), 'utf8'));
const config = validateConfig(data);

test('default route has one price and route metrics, without weekday or time bands', () => {
  const result = calculate(config, config.defaults);
  assert.equal(config.defaults.payment, 'card');
  assert.equal(config.defaults.from, 'butovo');
  assert.equal(config.defaults.to, 'zheleznodorozhny');
  assert.equal(result.price, 25000);
  assert.equal(result.discount, 0);
  assert.equal(result.distanceKm, 45);
  assert.equal(result.durationMinutes, 35);
  assert.equal('day' in result.selection, false);
  assert.equal('rows' in result, false);
});

test('fourth class has the requested development price and keeps route metrics', () => {
  assert.deepEqual(config.categories.map(c => c.label.ru), ['1 класс', '2 класс', '3 класс', '4 класс']);
  const result = calculate(config, { ...config.defaults, category: 'heavy-truck' });
  assert.equal(result.price, 55000);
  assert.equal(result.distanceKm, 45);
  assert.equal(result.durationMinutes, 35);
});

test('changing class uses the requested development prices', () => {
  assert.equal(calculate(config, { ...config.defaults, category: 'minibus' }).price, 35000);
  assert.equal(calculate(config, { ...config.defaults, category: 'truck' }).price, 45000);
});

test('partial routes update price, distance and travel time in either direction', () => {
  const selection = { ...config.defaults, from: 'vidnoye', to: 'tomilino' };
  const forward = calculate(config, selection);
  const reverse = calculate(config, { ...selection, from: selection.to, to: selection.from });
  assert.equal(forward.price, 9000);
  assert.equal(forward.distanceKm, 22);
  assert.equal(forward.durationMinutes, 17);
  for (const key of ['price', 'distanceKm', 'durationMinutes']) assert.equal(forward[key], reverse[key]);
});

test('same stop has no result and invalid selections cannot produce a misleading price', () => {
  assert.equal(calculate(config, { ...config.defaults, to: config.defaults.from }), null);
  assert.throws(() => calculate(config, { ...config.defaults, category: 'unknown' }));
  assert.throws(() => calculate(config, { ...config.defaults, from: 'unknown' }));
});

test('payment discounts are applied in kopecks, after adding the route', () => {
  const discounted = structuredClone(config);
  discounted.paymentMethods.find(p => p.id === 'card').discountPercent = 15;
  assert.equal(calculate(discounted, discounted.defaults).price, 21250);
  assert.equal(calculate(discounted, { ...discounted.defaults, category: 'heavy-truck' }).price, 46750);
  discounted.categories.find(c => c.id === 'heavy-truck').multiplier = null;
  assert.equal(calculate(discounted, { ...discounted.defaults, category: 'heavy-truck' }).price, null);
});

test('bad tariff files are rejected before rendering', () => {
  for (const mutate of [
    c => c.categories.pop(),
    c => { c.categories[3].id = c.categories[0].id; },
    c => { c.segments[0].to = 'unknown'; },
    c => { c.segments[0].distanceKm = -1; },
    c => { c.segments[0].price = null; },
    c => { c.defaults.payment = 'unknown'; },
    c => { c.paymentMethods[2].fullRouteDiscountRubles = -1; },
  ]) {
    const broken = structuredClone(config);
    mutate(broken);
    assert.throws(() => validateConfig(broken));
  }
});

test('transponder costs 200/300/400/500 with a 50 ruble saving on the full route', () => {
  for (const [category, price] of [['car', 20000], ['minibus', 30000], ['truck', 40000], ['heavy-truck', 50000]]) {
    const result = calculate(config, { ...config.defaults, category, payment: 'transponder' });
    assert.equal(result.price, price);
    assert.equal(result.basePrice, price + 5000);
    assert.equal(result.discount, 5000);
  }
  assert.equal(config.paymentMethods.find(p => p.id === 'transponder').label.ru, 'С транспондером');
});

test('short sections have a proportional transponder discount, in either direction', () => {
  for (const [from, to] of [['vidnoye', 'tomilino'], ['tomilino', 'vidnoye']]) {
    const result = calculate(config, { ...config.defaults, from, to, payment: 'transponder' });
    assert.equal(result.basePrice, 9000);
    assert.equal(result.discount, 1800);
    assert.equal(result.price, 7200);
  }
});
