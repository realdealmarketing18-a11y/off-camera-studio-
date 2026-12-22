"use client";

// One app, two sides. Fans get the fan side (public/fan/). The owner also gets a Studio
// tab, which opens the studio below. The fan side decides who the owner is and sends
// "studio" events; the studio's "Fan app" button sends "fan" back.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FAN_HTML } from "./fan/markup";

const StudioApp = dynamic(() => import("./studio/StudioApp").then((m) => m.StudioApp), {
  ssr: false,
  loading: () => <p className="py-24 text-center text-sm text-muted">Opening the studio…</p>,
});

// One object for good: a new one on each render makes React write the HTML again and wipe the page.
const FAN = { __html: FAN_HTML };

// The hosted copy is already behind the owner's password (middleware.ts).
const hosted = process.env.NEXT_PUBLIC_PHONE_BUILD !== "1";

// The iPhone build adds a code to these names that changes with their content, so phones never keep an old copy.
const v = process.env.NEXT_PUBLIC_FAN_V ?? "";

export function AppShell() {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);

  useEffect(() => {
    const onStudio = (event: Event) => {
      const next = Boolean((event as CustomEvent<boolean>).detail);
      setOpen(next);
      if (next) {
        setUsed(true);
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener("studio", onStudio);
    // The fan script may have opened the studio before this ran.
    if (document.getElementById("fan")?.hidden) onStudio(new CustomEvent("studio", { detail: true }));
    return () => window.removeEventListener("studio", onStudio);
  }, []);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link id="fan-css" rel="stylesheet" href={`fan/app${v}.css`} />
      <div id="fan" data-owner={hosted ? "1" : ""} suppressHydrationWarning dangerouslySetInnerHTML={FAN} />
      {used ? (
        <div hidden={!open} data-testid="studio" className="pt-[env(safe-area-inset-top)]">
          <StudioApp />
        </div>
      ) : null}
      {/* eslint-disable @next/next/no-sync-scripts */}
      <script src={`fan/data${v}.js`} />
      <script src={`fan/cards${v}.js`} />
      <script src={`fan/app${v}.js`} />
      {/* eslint-enable @next/next/no-sync-scripts */}
    </>
  );
}
