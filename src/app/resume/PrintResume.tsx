"use client";

import { IconPrinter } from "@/components/ui/Icons";

export default function PrintResume() {
  return (
    <button className="btn btn--primary no-print" type="button" onClick={() => window.print()}>
      <IconPrinter size={16} />
      Print or save as PDF
    </button>
  );
}
