export function OcMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden>
      <circle cx="32" cy="32" r="27" stroke="#D4FF39" strokeWidth="4" />
      <path d="M32 8.5 47.2 22.2 32 26.4Z" fill="#D4FF39" />
      <path d="M51.8 24.2 54.6 41.8 36.8 34.6Z" fill="#D4FF39" />
      <path d="M49.4 48.6 32.8 56.2 36.2 38.4Z" fill="#D4FF39" />
      <path d="M22.6 54.8 12.4 40.6 28.8 38.2Z" fill="#D4FF39" />
      <path d="M10.2 29.4 16.8 13.8 29.4 26.2Z" fill="#D4FF39" />
      <circle cx="32" cy="32" r="7.2" fill="#0D0D10" stroke="#D4FF39" strokeWidth="3" />
    </svg>
  );
}

export function BrandLockup() {
  return (
    <div className="flex items-center gap-2 text-white">
      <OcMark className="h-7 w-7" />
      <span className="display text-[1.15rem] leading-none tracking-[0.08em]">OFF-CAMERA</span>
    </div>
  );
}
