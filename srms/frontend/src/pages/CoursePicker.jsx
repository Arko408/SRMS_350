import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import SemesterSelect from './SemesterSelect.jsx';

// Semester + course selector. Backend decides which courses come back:
// teacher -> only assigned, admin -> all courses of the semester.
export default function CoursePicker({ onPick }) {
  const [sp, setSp] = useSearchParams();
  const [semester, setSemester] = useState(sp.get('semester') || '1');
  const [courses, setCourses] = useState([]);
  const courseId = sp.get('course') || '';

  useEffect(() => { api(`/courses?semester=${semester}`).then(setCourses); }, [semester]);
  useEffect(() => { onPick(courseId); }, [courseId]);

  return (
    <div className="row no-print">
      <SemesterSelect value={semester} onChange={(v) => { setSemester(v); setSp({ semester: v }); }} />
      <select value={courseId} onChange={(e) => setSp({ semester, course: e.target.value })}>
        <option value="">Select course…</option>
        {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
      </select>
    </div>
  );
}
