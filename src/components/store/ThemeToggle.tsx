"use client";

import { useEffect, useState } from "react";
import { IconBulb } from "@/components/Icons";
import { flipTheme, isNight } from "@/lib/theme";

/** The bulb: lit = day (the site as designed), off = night. How it looks comes from CSS on <html data-theme>, so it is right before React loads. */
export function ThemeToggle({ label }: { label: string }) {
  const [night, setNight] = useState<boolean | null>(null);
  useEffect(() => setNight(isNight()), []);

  return (
    <button
      type="button"
      className="vk-bulb"
      aria-label={label}
      title={label}
      aria-pressed={night ?? undefined}
      onClick={(e) => flipTheme(e.currentTarget, setNight)}
    >
      <IconBulb />
    </button>
  );
}
