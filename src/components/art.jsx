// Simple illustrated farm landscape used in place of stock photography.
export function FieldsArt({ className }) {
  return (
    <svg viewBox="0 0 400 260" className={className} role="img" aria-label="Illustration of green farm fields under a rising sun">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbefcf" /><stop offset="1" stopColor="#e9f5dd" /></linearGradient>
        <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8acb57" /><stop offset="1" stopColor="#4f9a2a" /></linearGradient>
        <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#267a46" /><stop offset="1" stopColor="#17502f" /></linearGradient>
      </defs>
      <rect width="400" height="260" rx="28" fill="url(#sky)" />
      <circle cx="292" cy="118" r="42" fill="#efbb47" />
      <g stroke="#efbb47" strokeWidth="4" strokeLinecap="round" opacity=".7">
        <path d="M292 56v-16M240 80l-11-11M344 80l11-11M226 120h-16M374 120h-16" />
      </g>
      <path d="M0 150c60-30 140-34 210-10s130 22 190-6v126H0z" fill="url(#h1)" />
      <path d="M0 190c80-34 170-30 240-4s110 18 160-2v76H0z" fill="url(#h2)" />
      <g stroke="#cfeab6" strokeWidth="2.5" fill="none" opacity=".55">
        <path d="M20 214c70-22 150-20 220 2" /><path d="M40 232c70-18 150-14 220 6" /><path d="M210 168c50-12 110-10 170 2" />
      </g>
      <g transform="translate(70 96)">
        <path d="M18 64V20" stroke="#b7811a" strokeWidth="4" strokeLinecap="round" />
        {[0, 12, 24, 36].map((y) => (
          <g key={y}><ellipse cx="11" cy={y + 6} rx="7" ry="3.6" fill="#dc9f27" transform={`rotate(-35 11 ${y + 6})`} /><ellipse cx="25" cy={y + 6} rx="7" ry="3.6" fill="#efbb47" transform={`rotate(35 25 ${y + 6})`} /></g>
        ))}
      </g>
      <g transform="translate(320 120)">
        <rect x="-4" y="20" width="8" height="34" rx="3" fill="#7a4a1f" />
        <circle cx="0" cy="12" r="26" fill="#1d6339" /><circle cx="-12" cy="2" r="14" fill="#267a46" /><circle cx="12" cy="4" r="12" fill="#267a46" />
      </g>
    </svg>
  );
}
