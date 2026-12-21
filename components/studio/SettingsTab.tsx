"use client";

import type { GpuSettings } from "@/lib/types";
import { HiggsfieldSettings } from "./HiggsfieldSettings";
import { SectionBlock, TextArea, TextInput, VoltButton } from "./ui";
import { useState } from "react";

export function SettingsTab({
  gpu,
  onSaveGpu,
  toast,
}: {
  gpu: GpuSettings;
  onSaveGpu: (gpu: GpuSettings) => Promise<void>;
  toast: (message: string) => void;
}) {
  const [draft, setDraft] = useState(gpu);
  return (
    <div className="space-y-4">
      <h1 className="display text-5xl leading-none">Settings</h1>
      <SectionBlock title="Studio" hint="Private fictional adult roster. Ages 23–38. AI-disclosed.">
        <p className="text-sm leading-6 text-[#9A9AA3]">
          AI Model Agency is a private talent studio. Sign-in is handled by the host app. No custom login form is used here.
        </p>
      </SectionBlock>
      <HiggsfieldSettings toast={toast} />
      <SectionBlock title="SaladCloud GPU" hint="Store only a public endpoint URL.">
        <div className="space-y-3">
          <TextInput
            value={draft.endpointUrl}
            onChange={(event) => setDraft({ ...draft, endpointUrl: event.target.value })}
            placeholder="https://your-comfy-endpoint.example"
          />
          <TextInput value={draft.workflow} onChange={(event) => setDraft({ ...draft, workflow: event.target.value })} />
          <TextArea rows={3} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} />
          <VoltButton
            onClick={async () => {
              await onSaveGpu(draft);
              toast("Settings saved");
            }}
          >
            Save settings
          </VoltButton>
        </div>
      </SectionBlock>
    </div>
  );
}
