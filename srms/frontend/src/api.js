export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
  const res = await fetch(apiBase + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const semLabel = (n) => `Year ${Math.ceil(n / 2)} Semester ${n % 2 === 1 ? 1 : 2}`;

export const fmtDT = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// describes a schedule window for a banner: { text, open }
export function windowStatus(w, label) {
  if (!w) return { open: false, text: `${label} timeline has not been set for this semester.` };
  const now = Date.now();
  if (now < new Date(w.start_at)) return { open: false, text: `${label} opens ${fmtDT(w.start_at)}.` };
  if (now > new Date(w.end_at)) return { open: false, text: `${label} closed on ${fmtDT(w.end_at)}.` };
  return { open: true, text: `${label} is open until ${fmtDT(w.end_at)}.` };
}
