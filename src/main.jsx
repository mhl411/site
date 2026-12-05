import React from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App.jsx";
import { initPerfMode } from "./motion.js";
import "./index.css";

// Set html[data-perf] before the first render, so heavy effects never start on slow GPUs.
initPerfMode();

createRoot(document.getElementById("root")).render(
  // "user": Framer Motion skips transform animations when the OS asks for reduced motion.
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
);
