import test from 'node:test';
import assert from 'node:assert/strict';
import {limite,LEJOS} from './src/brlejos.js';

test('lo pequeño deja de dibujarse antes que lo grande, y lo enorme nunca', () => {
  assert.equal(limite(1), LEJOS.min);
  assert.ok(limite(4) >= 300 && limite(4) <= 340);
  assert.ok(limite(20) > limite(4));
  assert.equal(limite(LEJOS.grande + 1), 0);
});

