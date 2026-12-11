const n = (v) => (v === null || v === undefined ? 0 : Number(v));
const r2 = (x) => Math.round(x * 100) / 100;

export function gradeFor(total) {
  if (total >= 80) return { letter: 'A+', point: 4.0 };
  if (total >= 75) return { letter: 'A', point: 3.75 };
  if (total >= 70) return { letter: 'A-', point: 3.5 };
  if (total >= 65) return { letter: 'B+', point: 3.25 };
  if (total >= 60) return { letter: 'B', point: 3.0 };
  if (total >= 55) return { letter: 'B-', point: 2.75 };
  if (total >= 50) return { letter: 'C+', point: 2.5 };
  if (total >= 45) return { letter: 'C', point: 2.25 };
  if (total >= 40) return { letter: 'D', point: 2.0 };
  return { letter: 'F', point: 0 };
}

// Final TT = average of the two 20-mark TTs. Total = 10 + 10 + 20 + 60 = 100
export function compute(m) {
  const tt = r2((n(m.tt1) + n(m.tt2)) / 2);
  const total = r2(n(m.attendance) + n(m.class_eval) + tt + n(m.final_exam));
  const g = gradeFor(total);
  return { tt, total, letter: g.letter, point: g.point };
}

export const LIMITS = { attendance: 10, class_eval: 10, tt1: 20, tt2: 20, final_exam: 60 };
