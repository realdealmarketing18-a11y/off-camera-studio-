/** The AI Model Agency mark: a bold "A" on a black tile, with a gold spark for the made-not-born talent. */
export function AgencyMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="#141311" />
      <path fillRule="evenodd" fill="#FFFFFF" d="M16 51 28 13h7.5L47.5 51h-7.6l-2.6-8.6H25.9L23.4 51ZM27.9 35.9h7.5L31.7 23.4Z" />
      <path fill="#D9B870" d="M50.5 7.5c.6 4.6 2.3 6.4 7 7-4.7.6-6.4 2.4-7 7-.6-4.6-2.3-6.4-7-7 4.7-.6 6.4-2.4 7-7Z" />
    </svg>
  );
}

export function BrandLockup() {
  return (
    <div className="flex items-center gap-2 text-ink" aria-label="AI Model Agency">
      <AgencyMark className="h-8 w-8" />
      <div className="leading-none">
        <span className="display block text-[1.1rem] tracking-[0.06em]">AI MODEL</span>
        <span className="mt-0.5 block text-[0.55rem] font-semibold tracking-[0.55em] text-accent">AGENCY</span>
      </div>
    </div>
  );
}
