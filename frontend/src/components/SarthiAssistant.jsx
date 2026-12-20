"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { MessageSquareText } from "lucide-react";
import OrbitalLogoLoader from "./OrbitalLogoLoader";

const SarthiDrawer = dynamic(() => import("./sarthi/SarthiDrawer"), {
  ssr: false
});

export default function SarthiAssistant() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const handleOpen = () => {
    setHasOpened(true);
    setOpen(true);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          className="sarthi-launcher"
          onClick={handleOpen}
          onMouseEnter={() => {
            if (!hasOpened) import("./sarthi/SarthiDrawer");
          }}
          aria-label="Ask Sarthi — Civic Guide"
        >
          <span className="sarthi-launcher-orb" aria-hidden="true">
            <OrbitalLogoLoader size="xs" speed={2.2} active />
          </span>
          <span className="sarthi-launcher-copy">
            <strong>Ask Sarthi</strong>
            <span>Civic Guide · EN / हिं / मरा</span>
          </span>
          <MessageSquareText size={16} className="sarthi-launcher-icon" />
        </button>
      )}

      {hasOpened && <SarthiDrawer open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
