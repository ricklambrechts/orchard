import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../src/registry';

const routes = registry.filter((route) => route.path === '/databases/:id/replication');

test('replication requires a mode and accepts optional pod anti-affinity', () => {
  const request = routes.find((route) => route.method === 'PATCH')?.request;
  assert.ok(request);
  for (const body of [{ mode: 'async' }, { mode: 'required', podAntiAffinityType: 'preferred' }]) {
    assert.deepEqual(request.parse(body), body);
  }
  assert.equal(request.safeParse({ podAntiAffinityType: 'required' }).success, false);
  assert.equal(
    request.safeParse({ mode: 'async', podAntiAffinityType: 'disabled' }).success,
    false
  );
});

for (const method of ['GET', 'PATCH']) {
  test(`${method} replication returns pod anti-affinity or null for a missing cluster`, () => {
    const response = routes.find((route) => route.method === method)?.response;
    assert.ok(response);
    const affinity = {
      enablePodAntiAffinity: false,
      podAntiAffinityType: 'required',
      topologyKey: 'topology.kubernetes.io/zone'
    };
    const present = { mode: 'required', instances: 3, syncStandbys: ['pg-app-2'], affinity };
    const absent = { mode: 'async', instances: 3, syncStandbys: null, affinity: null };
    assert.deepEqual(response.parse(present), present);
    assert.deepEqual(response.parse(absent), absent);
  });
}
