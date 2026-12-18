/**
 * Lightweight, low-opacity networking-inspired SVG accents (topology nodes,
 * circuit traces, data communication paths) designed to reinforce BatchHub's
 * CS/IT identity without visual clutter or hurting text readability.
 */
export function HeroNetworkPattern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 280"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Subtle circuit / communication traces */}
      <path
        d="M16 44H132L168 80H292M348 80H468L508 40H624"
        stroke="var(--accent-primary)"
        strokeOpacity="0.14"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M40 220H188L224 184H390L432 226H596"
        stroke="var(--accent-primary)"
        strokeOpacity="0.12"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <path
        d="M168 80V148L224 184M468 80V152L432 226"
        stroke="var(--accent-primary)"
        strokeOpacity="0.1"
        strokeWidth="1.25"
      />
      {/* Topology nodes */}
      <circle cx="132" cy="44" r="4" fill="var(--accent-primary)" fillOpacity="0.18" />
      <circle cx="168" cy="80" r="5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeOpacity="0.25" strokeWidth="2" />
      <circle cx="292" cy="80" r="3.5" fill="var(--accent-primary)" fillOpacity="0.16" />
      <circle cx="468" cy="80" r="5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeOpacity="0.25" strokeWidth="2" />
      <circle cx="224" cy="184" r="4" fill="var(--accent-primary)" fillOpacity="0.18" />
      <circle cx="432" cy="226" r="4" fill="var(--accent-primary)" fillOpacity="0.16" />
    </svg>
  );
}

export function SectionTopologyAccent({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 24H54L74 12H124L142 28H172"
        stroke="var(--accent-primary)"
        strokeOpacity="0.22"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="8" cy="24" r="3" fill="var(--accent-primary)" fillOpacity="0.28" />
      <circle cx="74" cy="12" r="3.5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeOpacity="0.35" strokeWidth="1.5" />
      <circle cx="124" cy="12" r="3" fill="var(--accent-primary)" fillOpacity="0.28" />
      <circle cx="172" cy="28" r="3.5" fill="var(--bg-surface)" stroke="var(--accent-primary)" strokeOpacity="0.35" strokeWidth="1.5" />
    </svg>
  );
}

export function EmptyStateNetworkPattern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 96L64 56H132L174 28H248L308 68"
        stroke="var(--accent-primary)"
        strokeOpacity="0.14"
        strokeWidth="1.25"
        strokeDasharray="4 4"
      />
      <path
        d="M64 56L92 98H212L248 28"
        stroke="var(--accent-primary)"
        strokeOpacity="0.1"
        strokeWidth="1.25"
      />
      <circle cx="64" cy="56" r="4" fill="var(--accent-primary)" fillOpacity="0.16" />
      <circle cx="174" cy="28" r="4" fill="var(--accent-primary)" fillOpacity="0.16" />
      <circle cx="248" cy="28" r="4" fill="var(--accent-primary)" fillOpacity="0.16" />
      <circle cx="212" cy="98" r="3.5" fill="var(--accent-primary)" fillOpacity="0.14" />
    </svg>
  );
}
