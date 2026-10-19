// Riya, the AI interviewer: a simple drawn avatar (our own artwork, no photo).
export default function Riya({ size = 72, ring = 3 }) {
  return (
    <div
      className="flex-none overflow-hidden rounded-full border-orange bg-[#FFE3CC]"
      style={{ width: size, height: size, borderWidth: ring, borderStyle: 'solid', boxSizing: 'border-box' }}
    >
      <svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="Riya, the AI interviewer" style={{ display: 'block' }}>
        <rect x="0" y="0" width="200" height="200" fill="#FFE3CC" />
        <path d="M50 96c0-44 24-62 50-62s50 18 50 62v40H50z" fill="#2A1A14" />
        <path d="M30 200c4-38 30-54 70-54s66 16 70 54z" fill="#1E2A5A" />
        <rect x="87" y="118" width="26" height="36" rx="11" fill="#C98B6B" />
        <path d="M82 148l18 30l18-30z" fill="#FF6A00" />
        <path d="M70 152l30 46l-38-8z" fill="#2A3A78" />
        <path d="M130 152l-30 46l38-8z" fill="#2A3A78" />
        <ellipse cx="100" cy="94" rx="34" ry="40" fill="#D9A07F" />
        <ellipse cx="66" cy="98" rx="6" ry="9" fill="#C98B6B" />
        <ellipse cx="134" cy="98" rx="6" ry="9" fill="#C98B6B" />
        <path d="M64 88c2-28 20-42 40-40c18 2 32 14 32 36c-14-12-32-18-48-14c-10 2-18 8-24 18z" fill="#2A1A14" />
        <path d="M80 89q7-5 14 0" stroke="#2A1A14" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M106 89q7-5 14 0" stroke="#2A1A14" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="87" cy="99" rx="3.5" ry="4.5" fill="#2A1A14" />
        <ellipse cx="113" cy="99" rx="3.5" ry="4.5" fill="#2A1A14" />
        <circle cx="80" cy="112" r="6" fill="#E8957A" opacity="0.55" />
        <circle cx="120" cy="112" r="6" fill="#E8957A" opacity="0.55" />
        <path d="M88 116q12 10 24 0" stroke="#8A3E2A" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="66" cy="110" r="3" fill="#FF6A00" />
        <circle cx="134" cy="110" r="3" fill="#FF6A00" />
      </svg>
    </div>
  )
}
