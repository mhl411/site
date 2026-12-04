import { motion } from "framer-motion";
import { PitchLines } from "./FootballArt.jsx";

// Deep navy / graphite / violet backdrop with a hex pattern, drifting glows and a slow light sweep.
export default function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#070b18_0%,#10131f_38%,#171329_70%,#1d0f36_100%)]" />
      <div className="hex-bg absolute inset-0 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,#000_20%,transparent_75%)]" />
      <PitchLines className="absolute inset-0 h-full w-full opacity-[.06] [mask-image:radial-gradient(ellipse_75%_70%_at_50%_50%,#000_30%,transparent_80%)]" />
      <motion.div className="absolute -left-[15%] top-[-20%] h-[70vh] w-[70vh] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,.22),transparent_65%)] blur-2xl"
        animate={{ x: [0, 120, 40, 0], y: [0, 60, 140, 0] }} transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute right-[-10%] top-[10%] h-[80vh] w-[80vh] rounded-full bg-[radial-gradient(circle,rgba(168,85,247,.24),transparent_65%)] blur-2xl"
        animate={{ x: [0, -140, -40, 0], y: [0, 90, -40, 0] }} transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute bottom-[-30%] left-[30%] h-[70vh] w-[90vh] rounded-full bg-[radial-gradient(circle,rgba(25,245,166,.12),transparent_65%)] blur-2xl"
        animate={{ x: [0, 80, -60, 0] }} transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div className="absolute -top-1/2 left-0 h-[200%] w-[30vw] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.045),transparent)] rotate-[20deg]"
        animate={{ x: ["-40vw", "140vw"] }} transition={{ duration: 14, repeat: Infinity, ease: "linear", repeatDelay: 4 }} />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent" />
      <div className="noise absolute inset-0 opacity-[.05] mix-blend-overlay" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_30%,transparent_55%,rgba(0,0,0,.7))]" />
    </div>
  );
}
