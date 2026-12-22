"use client";

import { COVER_PROMPTS } from "@/lib/coverPrompts";
import { VoltButton, copyText } from "./ui";

export function CoverPrompts({ toast }: { toast: (message: string) => void }) {
  return (
    <div className="space-y-6" data-testid="cover-prompts">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Open Higgsfield in the login that has your credits, and choose Image.</li>
        <li>Press and hold the photo to save it, upload it there, then paste the prompt.</li>
        <li>Set the shape to 9:16 and make 1 photo.</li>
        <li>Send the finished photos to Claude. The titles go on after.</li>
      </ol>
      {COVER_PROMPTS.map((item) => (
        <article key={item.title} className="space-y-3 border-t border-line pt-5">
          <div>
            <h3 className="display text-3xl leading-none">{item.title}</h3>
            <p className="mt-1 text-sm text-muted">{item.girls}</p>
          </div>
          <div className="flex gap-3">
            {item.refs.map((ref) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={ref} src={`covers-ref/${ref}.jpg`} alt={`Upload first: ${ref}`} className="h-32 w-24 rounded-lg object-cover object-top" />
            ))}
          </div>
          <p className="select-all rounded-xl bg-card p-3 text-sm leading-6">{item.prompt}</p>
          <VoltButton
            onClick={async () => {
              await copyText(item.prompt);
              toast("Prompt copied");
            }}
          >
            Copy prompt
          </VoltButton>
        </article>
      ))}
    </div>
  );
}
