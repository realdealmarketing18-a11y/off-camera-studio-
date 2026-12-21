/** The AI Model Agency mark: a female model silhouette in a runway pose on a lime tile, with a spark for the made-not-born talent. */
export function AgencyMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden>
      <rect x="3" y="3" width="94" height="94" rx="23" fill="#D4FF39"/>
      <g transform="translate(46 51) scale(1.1) translate(-51.5 -50.8)" fill="#0D0D10" stroke="#0D0D10" strokeLinecap="round" strokeLinejoin="round" strokeWidth="0.7">
      <ellipse cx="51.2" cy="20" rx="4.5" ry="5.5"/>
      <path d="M46.6 19.5C46.2 13.8 49.2 13 51.6 13c4.2 0 5.4 3.4 5 7.4-.2 4.6 1 10.6 4 16-3.6.2-6-1.8-6.8-5.4Z"/>
      <path d="M49.6 24.5h3l.4 4.6h-3.8Z"/>
      <path d="M44.8 30.2c2.2-1.2 4.6-1.6 6.4-1.6 2.2 0 4.4.4 6.2 1.6l-.2 5.4c-.4 3-1.8 4.8-2.6 6.8 2.2 2.2 4 5 4.2 8.2l.8 10c-5 1.4-10 1.4-14.6 0l1-10.2c.4-3.4 1-5.8 1.6-8-1-2.2-2.2-4-2.4-6.8Z"/>
      <path fill="none" strokeWidth="2.6" d="M57 31.2 63.4 40l-6 6.4"/>
      <path fill="none" strokeWidth="2.4" d="M45.2 31.4 43.4 41l1.2 10"/>
      <path d="M52.4 60.6H58c-.4 7.4-1.4 15.4-2.8 25.8h-1.8c-.4-8.4-1-17.4-1-25.8Z"/>
      <path d="M46 60.4l5.6.6c-.2 8-0 17 0 25.4h-1.8C48.4 78 46.6 69 46 60.4Z"/>
      <path d="M49.6 86h2.4l2.4 2.6h-4.6ZM53.2 86h2.2l2.6 2.6h-4.8Z"/>
      </g>
      <path fill="#0D0D10" d="M75 14c.8 6 3 8.2 9 9-6 .8-8.2 3-9 9-.8-6-3-8.2-9-9 6-.8 8.2-3 9-9Z"/>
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
