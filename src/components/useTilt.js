import { useMotionValue, useSpring, useTransform } from "framer-motion";

// Pointer-driven tilt with springs. Returns handlers and motion values.
export default function useTilt({ baseY = -16, baseX = 4, max = 16 } = {}) {
  const px = useMotionValue(.5), py = useMotionValue(.5);
  const sx = useSpring(px, { stiffness: 180, damping: 18 }), sy = useSpring(py, { stiffness: 180, damping: 18 });
  const ry = useTransform(sx, v => baseY + (v - .5) * max * 2);
  const rx = useTransform(sy, v => baseX - (v - .5) * max * 2);
  const gx = useTransform(sx, v => v * 100), gy = useTransform(sy, v => v * 100);
  const onPointerMove = e => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height); };
  const onPointerLeave = () => { px.set(.5); py.set(.5); };
  return { rx, ry, gx, gy, handlers: { onPointerMove, onPointerLeave } };
}
