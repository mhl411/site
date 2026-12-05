import React, { Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App.jsx";
import { initPerfMode } from "./motion.js";
import "./index.css";

// The UI kit (design-system review page) loads only when the address ends with #ui.
const UiKit = lazy(() => import("./ui/UiKit.jsx"));

// Set html[data-perf] before the first render, so heavy effects never start on slow GPUs.
initPerfMode();

function Root() {
  const [kit, setKit] = useState(() => location.hash === "#ui");
  useEffect(() => {
    const f = () => { setKit(location.hash === "#ui"); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return kit ? <Suspense fallback={null}><UiKit /></Suspense> : <App />;
}

createRoot(document.getElementById("root")).render(
  // "user": Framer Motion skips transform animations when the OS asks for reduced motion.
  <MotionConfig reducedMotion="user">
    <Root />
  </MotionConfig>
);
