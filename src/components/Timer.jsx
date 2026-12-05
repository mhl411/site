import { useEffect, useState } from "react";

// Live countdown to a timestamp: "2d 04h 18m" or "04:18:52".
//
//   <Timer to={refreshAt} prefix="Refreshes in" urgent={3600e3} />
//
// - urgent: below this many ms the text turns red (an orange accent before that is up to
//   the caller's className)
// - onDone: called once when it reaches zero
// Ticks once a second; the digits use tabular figures so the width never wobbles.
export const fmtLeft = ms => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = n => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(sec)}`;
};

export default function Timer({ to, prefix, urgent = 3600e3, className = "", urgentClass = "text-danger", onDone }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  const left = to - now;
  useEffect(() => { if (left <= 0) onDone?.(); }, [left <= 0]);
  return (
    <span className={`num inline-flex items-center gap-1.5 ${left < urgent ? urgentClass : ""} ${className}`}>
      {prefix && <span className="font-sans">{prefix}</span>}{fmtLeft(left)}
    </span>
  );
}
