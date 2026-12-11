import { semLabel } from '../api';

export default function SemesterSelect({ value, onChange, allowAll = false }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {allowAll && <option value="">All semesters</option>}
      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{semLabel(n)}</option>)}
    </select>
  );
}
