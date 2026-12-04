import { useEffect, useState } from "react";
import { ClockIcon } from "./Icons.jsx";

const START = Date.now();
export default function Countdown({ hours, className = "" }) {
  const end = START + hours * 3600e3;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  const pad = n => String(n).padStart(2, "0");
  return (
    <span className={`inline-flex items-center gap-1.5 tabular-nums ${className}`}>
      <ClockIcon />{d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(sec)}`}
    </span>
  );
}
