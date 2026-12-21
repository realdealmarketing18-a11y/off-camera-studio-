"use client";

const STEPS = [
  { id: 1, desktop: "01 Style", mobile: "01 Style" },
  { id: 2, desktop: "02 Look", mobile: "02" },
  { id: 3, desktop: "03 Face & Hair", mobile: "03" },
  { id: 4, desktop: "04 Body", mobile: "04" },
  { id: 5, desktop: "05 Voice", mobile: "05" },
  { id: 6, desktop: "06 Pipeline", mobile: "06" },
];

export function ChevronBar({ step, onChange }: { step: number; onChange: (step: number) => void }) {
  return (
    <div className="chevron-bar hide-scroll overflow-x-auto">
      {STEPS.map((item, index) => {
        const active = step === item.id;
        const last = index === STEPS.length - 1;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            style={{ zIndex: active ? 5 : STEPS.length - index }}
            className={`${index === 0 ? "chevron-first" : last ? "chevron chevron-last" : "chevron"} ${
              index === 0 ? "min-w-[5.8rem] md:min-w-0" : "min-w-[2.6rem] md:min-w-0"
            } flex-1 whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-semibold md:px-5 md:text-sm ${
              active ? "bg-[#D4FF39] text-[#101013]" : "bg-[#16161B] text-[#9A9AA3]"
            }`}
          >
            <span className="md:hidden">{item.mobile}</span>
            <span className="hidden md:inline">{item.desktop}</span>
          </button>
        );
      })}
    </div>
  );
}
