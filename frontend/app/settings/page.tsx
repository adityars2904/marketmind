"use client";

import SettingsPanel from "@/components/common/SettingsPanel";

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-start justify-center pt-12 pb-24 px-4 sm:px-6">
      <div className="w-full max-w-2xl">
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)]">Application Settings</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Configure default layouts, datasets, and display modes.
          </p>
        </div>
        
        {/* Render SettingsPanel as an inline page variant */}
        <SettingsPanel isPage={true} />
      </div>
    </div>
  );
}
