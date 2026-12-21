/** The AI Model Agency mark: a female model silhouette in a mirror-selfie pose on a lime tile, with a spark for the made-not-born talent. */
export function AgencyMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden>
      <rect x="3" y="3" width="94" height="94" rx="23" fill="#D4FF39"/>
      <g transform="translate(4 0)" fill="#0D0D10" stroke="#0D0D10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.7">
      <path d="M44.5 25C41.5 27 39 30 38.8 34c-.2 3 1.8 4.6 2.8 6.4 1.2 2.6 1.6 5.6.8 9.6-.8 4-1 8-.6 13 .4 5 1.6 9 2 13 .4 5 .6 10 .8 15.5h4c.2-5.5 2-10 3.8-14 1.2-3.5 2-7.5 2.8-10.7 3.4-2.2 6.2-6.4 6-11.2-.2-4-3.6-7.2-8.6-10.2-2-2-2.2-5.4-1.4-8.8.8-3.8.2-8.2-2.6-11.6Z"/>
      <path d="M44.6 90.5h4.2l.4 3h-7.4c.4-1.6 1.4-2.6 2.8-3Z"/>
      <ellipse cx="45.6" cy="18.6" rx="5" ry="5.8"/>
      <path d="M44 22.5h4.6l.6 4h-5.6Z"/>
      <path d="M41.2 17.4C41 11 45 8.6 48.8 9.2c4.8.8 6.6 5.4 5.8 10.4 1.2 4.4 2.8 8.4 1.8 13.4 1.2 3.4.4 7.6-2.4 10 .4-3.6-1.4-6.6-3.6-9-.8-4-1.8-7.6-3.4-10.6-2-1.4-4.4-2.8-5.8-6Z"/>
      <path fill="none" strokeWidth="3.2" d="M47 29.6 39.8 37.6 35.8 23.6"/>
      <rect x="32.2" y="11.4" width="5.4" height="10.6" rx="1.2"/>
      </g>
      <path fill="#0D0D10" d="M79 15c.8 6 3 8.2 9 9-6 .8-8.2 3-9 9-.8-6-3-8.2-9-9 6-.8 8.2-3 9-9Z"/>
    </svg>
  );
}

export function BrandLockup() {
  return (
    <div className="flex items-center gap-2 text-white" aria-label="AI Model Agency">
      <AgencyMark className="h-8 w-8" />
      <div className="leading-none">
        <span className="display block text-[1.1rem] tracking-[0.06em]">AI MODEL</span>
        <span className="mt-0.5 block text-[0.55rem] font-semibold tracking-[0.55em] text-[#D4FF39]">AGENCY</span>
      </div>
    </div>
  );
}
