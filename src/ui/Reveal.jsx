import { Children, isValidElement } from "react";
import { motion } from "framer-motion";
import { reveal, staggerParent, fadeUp } from "../motion.js";

// Fades and lifts its content in, once, when it scrolls into view.
//
//   <Reveal><Card>...</Card></Reveal>
//   <Reveal index={2} y={24} as="section">...</Reveal>
//
// - index: position in a list, adds a 40 ms stagger per step (capped at 8 steps)
// - y: starting offset in px (default 16)
// - as: element to render (div, section, li, article ...)
// Starts a little before the block reaches the viewport, so fast scrolling never shows an
// empty space. With reduced motion, Framer's MotionConfig turns it into a plain fade.
export default function Reveal({ index = 0, y = 16, amount = 0.15, as = "div", className = "", children, ...rest }) {
  const Tag = motion[as] || motion.div;
  return <Tag {...reveal(index, { y, amount })} className={className} {...rest}>{children}</Tag>;
}

// Staggered group: each direct child fades up 40 ms after the previous one.
//
//   <RevealGroup className="grid grid-cols-3 gap-6">{cards}</RevealGroup>
//
// Children are wrapped in motion elements of `itemAs` (default div), so grid and flex
// layouts keep working; pass itemClassName to style the wrappers.
export function RevealGroup({ as = "div", itemAs = "div", className = "", itemClassName = "", delay = 0, amount = 0.1, children }) {
  const Tag = motion[as] || motion.div, Item = motion[itemAs] || motion.div;
  return (
    <Tag className={className} variants={staggerParent(delay)} initial="hidden" whileInView="show"
      viewport={{ once: true, amount, margin: "0px 0px 10% 0px" }}>
      {Children.map(children, (child, i) =>
        isValidElement(child) ? <Item key={child.key ?? i} variants={fadeUp} className={itemClassName}>{child}</Item> : child)}
    </Tag>
  );
}
