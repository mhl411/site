import { Gift, Sparkles } from "lucide-react";
import Modal from "./Modal.jsx";
import { Button } from "../ui/index.js";
import { motion } from "framer-motion";
import { spring } from "../motion.js";

// Shown instead of a paid action (opening a pack, an Arcade/Upgrader stake, a Draft entry, a
// Coin Shop top-up or order) whenever the visitor isn't signed in. A guest's wallet starts at
// zero and stays there — the only way to get playable coins is to register, which is the one
// thing this modal's button does.
export default function GateModal({ open, onClose, onCreate }) {
  return (
    <Modal open={open} onClose={onClose} label="Create a Z1 account" accent="#19f5a6" width={440}>
      <div className="flex flex-col items-center gap-4 p-6 text-center sm:p-7">
        <motion.div initial={{ scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={spring.pop}
          className="grid h-16 w-16 place-items-center rounded-card border border-line bg-bg-2">
          <Gift className="h-8 w-8 text-brand" />
        </motion.div>
        <h3 className="font-display text-[1.4rem] font-bold uppercase leading-tight text-fg-1">Registered clubs only</h3>
        <p className="text-small text-fg-2">Create an account in 10 seconds and get <b className="text-brand">50,000 bonus coins</b> to play with.</p>
        <Button variant="primary" size="lg" icon={<Sparkles className="h-4 w-4" />} className="w-full" onClick={onCreate}>Create account & get 50K</Button>
      </div>
    </Modal>
  );
}
