"use client";

import { useState } from "react";
import { IconWhatsApp } from "@/components/Icons";

/** WhatsApp share (free wa.me link, no API) and copy for one product link. */
export function LinkShare({ link, text, shareLabel, copyLabel, copiedLabel }: { link: string; text: string; shareLabel: string; copyLabel: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn btn-solid">
        <IconWhatsApp /> {shareLabel}
      </a>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            /* clipboard blocked: the link is shown on the card anyway */
          }
        }}
      >
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
