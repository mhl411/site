import { memo } from "react";
import { PitchLines } from "./FootballArt.jsx";

// Fixed backdrop behind every screen: flat graphite page plus an extremely faint pitch
// line-art. No blobs, no radial lights, no vignette. Memoised so App state never re-renders it.
function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg-0">
      <PitchLines className="absolute inset-x-0 top-[6vh] h-[100vh] w-full opacity-[.035]" />
    </div>
  );
}

export default memo(Background);
