import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { CONSENT_KEY, CONSENT_CHANGED, CONSENT_LIFETIME, readConsent, saveConsent } from "../../src/lib/privacy/consent.ts";

let values, writes, events;
beforeEach(() => {
  values = new Map(); writes = []; events = 0;
  const target = new EventTarget();
  globalThis.window = target;
  target.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { writes.push(key); values.set(key, value); },
  };
  target.addEventListener(CONSENT_CHANGED, () => { events++; });
});

test("new visitors are blocked without writing anything to storage", () => {
  assert.equal(readConsent(), null);
  assert.equal(readConsent(), null);
  assert.deepEqual(writes, []);
  assert.equal(values.size, 0);
});

test("an explicit refusal persists and never becomes acceptance", () => {
  saveConsent("rejected");
  assert.equal(readConsent(), "rejected");
  assert.equal(events, 1);
  assert.deepEqual(writes, [CONSENT_KEY]);
});

test("acceptance saves only the choice, version and a 180-day expiry", () => {
  const now = Date.now();
  saveConsent("accepted");
  assert.equal(readConsent(), "accepted");
  const saved = JSON.parse(values.get(CONSENT_KEY));
  assert.deepEqual(Object.keys(saved).sort(), ["choice", "expiresAt", "version"]);
  assert.ok(saved.expiresAt >= now + CONSENT_LIFETIME);
  assert.ok(saved.expiresAt <= Date.now() + CONSENT_LIFETIME);
});

test("withdrawal replaces acceptance and notifies subscribers", () => {
  saveConsent("accepted");
  saveConsent("rejected");
  assert.equal(readConsent(), "rejected");
  assert.equal(events, 2);
});

test("invalid, expired, missing and unknown-version decisions fail closed", () => {
  saveConsent("accepted");
  const samples = [
    "{broken", "null", "{}", JSON.stringify({version: 2, choice: "accepted", expiresAt: Date.now() + 1000}),
    JSON.stringify({version: 1, choice: "accepted", expiresAt: Date.now() - 1}),
    JSON.stringify({version: 1, choice: "accepted", expiresAt: Date.now() + CONSENT_LIFETIME * 2}),
    JSON.stringify({version: 1, choice: "anything", expiresAt: Date.now() + 1000}),
  ];
  for (const raw of samples) {
    values.set(CONSENT_KEY, raw);
    assert.equal(readConsent(), null, raw);
  }
  values.delete(CONSENT_KEY);
  assert.equal(readConsent(), null);
});

test("blocked browser storage still allows explicit choices and withdrawal in memory", () => {
  window.localStorage = {
    getItem() { throw new Error("storage blocked"); },
    setItem() { throw new Error("storage blocked"); },
  };
  saveConsent("accepted");
  assert.equal(readConsent(), "accepted");
  saveConsent("rejected");
  assert.equal(readConsent(), "rejected");
});

test("server rendering never assumes consent", () => {
  delete globalThis.window;
  assert.equal(readConsent(), null);
});
