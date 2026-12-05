import { useMotionValue, useSpring, useTransform } from "framer-motion";

// Pointer-driven 3D tilt with springs. Returns motion values and the handlers to spread
// on the element that receives the pointer.
//
//   const { rx, ry, gx, gy, handlers } = useTilt({ baseY: -16, max: 14 });
//
// - rx / ry: rotateX / rotateY in degrees (resting pose is baseX / baseY)
// - gx / gy: pointer position in % (0..100), used for glare and holo layers
// Only mouse and pen tilt the element. A finger scrolling over a card must never tilt it,
// so touch pointers are ignored and the card stays in its resting pose.
// Everything ends up in a transform, so the browser never re-lays out the page.
export default function useTilt({ baseY = -16, baseX = 4, max = 16 } = {}) {
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 18 }), sy = useSpring(py, { stiffness: 180, damping: 18 });
  const ry = useTransform(sx, v => baseY + (v - 0.5) * max * 2);
  const rx = useTransform(sy, v => baseX - (v - 0.5) * max * 2);
  const gx = useTransform(sx, v => v * 100), gy = useTransform(sy, v => v * 100);

  const onPointerMove = e => {
    if (e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
  };
  const onPointerLeave = () => { px.set(0.5); py.set(0.5); };

  return { rx, ry, gx, gy, handlers: { onPointerMove, onPointerLeave } };
}
