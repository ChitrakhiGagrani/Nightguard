import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, diffInDays, parseDate } from '../src/dateUtils.js';
import { slugify, capitalize } from '../src/stringUtils.js';
import { safeDivide, average, percentageChange } from '../src/mathUtils.js';

test('dateUtils', () => {
  assert.strictEqual(formatDate(new Date('2026-01-01')), '2026-01-01');
  assert.strictEqual(diffInDays(new Date('2026-01-01'), new Date('2026-01-03')), 2);

  assert.throws(() => formatDate('not a date'), /Invalid Date input/);
  assert.throws(() => formatDate(new Date('invalid')), /Invalid Date input/);
  assert.throws(() => parseDate('2026-13-45'), /Invalid Date string/);
  assert.throws(() => parseDate('invalid-date'), /Invalid Date string/);
  assert.throws(() => parseDate(''), /Invalid input/);
  assert.throws(() => parseDate('  '), /Invalid input/);
  assert.throws(() => parseDate(123), /Invalid input/);
  assert.throws(() => diffInDays(new Date('2026-01-01'), 'not a date'), /Invalid Date inputs/);
  assert.throws(() => diffInDays(null, new Date('2026-01-01')), /Invalid Date inputs/);
  assert.throws(() => formatDate(null), /Invalid Date input/);
});

test('stringUtils', () => {
  assert.strictEqual(slugify('Hello World'), 'hello-world');
  assert.strictEqual(capitalize('hello'), 'Hello');
});

test('mathUtils', () => {
  assert.strictEqual(safeDivide(10, 2), 5);
  assert.throws(() => safeDivide(10, 0), /Division by zero/);
  assert.strictEqual(average([10, 20]), 15);
  assert.strictEqual(average([]), 0);
  assert.strictEqual(average(null), 0);
  assert.strictEqual(average(undefined), 0);
  assert.strictEqual(percentageChange(10, 20), 100);
  assert.throws(() => percentageChange(0, 20), /Division by zero/);
});
