"use client";

import { LogOut } from "lucide-react";

export function AdminSignOutButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("open-logout-modal"))}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-white px-3 py-1.5 rounded-lg border border-rose-500/30 hover:border-rose-500 bg-rose-500/10 hover:bg-rose-600 transition-all cursor-pointer"
    >
      <LogOut className="w-3.5 h-3.5" />
      Sign Out
    </button>
  );
}
