import { memo } from "react";
import { PitchLines } from "./FootballArt.jsx";

// Fixed backdrop behind every screen: flat graphite page plus an extremely faint pitch
// line-art. No blobs, no radial lights, no vignette. Memoised so App state never re-renders it.
function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg-0">
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-100 blur-3xl" style={{ background: "rgb(var(--violet) / .45)" }} />
      <div className="absolute -right-32 top-1/4 h-[460px] w-[460px] rounded-full opacity-90 blur-3xl" style={{ background: "rgb(var(--accent) / .35)" }} />
      <div className="absolute bottom-[-180px] left-1/3 h-[420px] w-[420px] rounded-full opacity-90 blur-3xl" style={{ background: "rgb(var(--pink) / .30)" }} />
      <PitchLines className="absolute inset-x-0 top-[6vh] h-[100vh] w-full opacity-[.07]" />
    </div>
  );
}

export default memo(Background);
