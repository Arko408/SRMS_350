import test from 'node:test';
import assert from 'node:assert/strict';
import { compute, gradeFor } from '../src/utils/grade.js';

test('grade boundaries follow the configured 4.00 scale', () => {
  assert.deepEqual(gradeFor(80), { letter: 'A+', point: 4 });
  assert.deepEqual(gradeFor(75), { letter: 'A', point: 3.75 });
  assert.deepEqual(gradeFor(40), { letter: 'D', point: 2 });
  assert.deepEqual(gradeFor(39.99), { letter: 'F', point: 0 });
});

test('final total uses the average of the two tests', () => {
  assert.deepEqual(compute({ attendance: 8, class_eval: 9, tt1: 18, tt2: 12, final_exam: 50 }), {
    tt: 15,
    total: 82,
    letter: 'A+',
    point: 4,
  });
});

test('missing marks count as zero for provisional totals', () => {
  assert.deepEqual(compute({}), { tt: 0, total: 0, letter: 'F', point: 0 });
});
