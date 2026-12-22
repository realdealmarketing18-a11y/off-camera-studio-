"use client";

import { COVER_PROMPTS } from "@/lib/coverPrompts";
import { VoltButton, copyText } from "./ui";

export function CoverPrompts({ toast }: { toast: (message: string) => void }) {
  return (
    <div className="space-y-6" data-testid="cover-prompts">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Press and hold the girl&apos;s photo to save it. If there are two photos, save both.</li>
        <li>Start a new ChatGPT chat for each cover and attach only the photos shown with it.</li>
        <li>Copy the prompt, paste it and send.</li>
        <li>Send the finished picture to Claude. The title and the movement go on after.</li>
      </ol>
      {COVER_PROMPTS.map((item) => (
        <article key={item.title} className="space-y-3 border-t border-line pt-5">
          <div>
            <h3 className="display text-3xl leading-none">{item.title}</h3>
            <p className="mt-1 text-sm text-muted">{item.girls}{item.done ? " · Done" : ""}</p>
          </div>
          <div className="flex gap-3">
            {item.refs.map((ref) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={ref} src={`covers-ref/${ref}.jpg`} alt={`Attach first: ${ref}`} className="h-32 w-24 rounded-lg object-cover object-top" />
            ))}
          </div>
          <p className="select-all whitespace-pre-line rounded-xl bg-card p-3 text-sm leading-6">{item.prompt}</p>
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
