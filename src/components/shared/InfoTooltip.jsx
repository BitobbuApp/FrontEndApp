import React, { useState } from 'react';
import { Info } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * Reusable Information Tooltip component (desktop hover + mobile tap friendly).
 * Displays a clear info badge (ⓘ) that opens on tap/click in mobile and on hover/click in desktop.
 */
export const InfoTooltip = ({ content, side = "top", className = "" }) => {
  const [open, setOpen] = useState(false);

  if (!content) return null;

  const canHover = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Más información"
          onClick={(e) => {
            e.stopPropagation();
          }}
          onMouseEnter={() => {
            if (canHover()) setOpen(true);
          }}
          onMouseLeave={() => {
            if (canHover()) setOpen(false);
          }}
          className={`inline-flex items-center justify-center ml-1.5 w-5 h-5 rounded-full bg-slate-100 border border-slate-200/80 text-[#0B2046]/80 hover:bg-[#0B2046] hover:text-[#D2FC31] hover:border-[#0B2046] active:scale-95 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2046]/30 shrink-0 ${className}`}
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align="center"
        collisionPadding={12}
        onMouseEnter={() => {
          if (canHover()) setOpen(true);
        }}
        onMouseLeave={() => {
          if (canHover()) setOpen(false);
        }}
        className="w-auto max-w-[260px] bg-slate-900 text-white border-none shadow-xl py-2.5 px-3.5 rounded-xl z-[80]"
      >
        <p className="text-xs leading-relaxed text-left">{content}</p>
      </PopoverContent>
    </Popover>
  );
};
