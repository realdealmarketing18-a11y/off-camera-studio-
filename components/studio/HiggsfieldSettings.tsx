"use client";

import { useEffect, useState } from "react";
import { Chip, GhostButton, SectionBlock, TextInput, VoltButton } from "./ui";

interface PublicSettings {
  connected: boolean;
  keyHint: string;
  fromEnvironment: boolean;
  model: string;
  customEndpoint: string;
  customRefs: boolean;
  portraitModel: string;
  portraitEndpoint: string;
}

interface ModelOption {
  id: string;
  label: string;
  note: string;
}

const CUSTOM = "custom";

// Settings → Higgsfield. The key is sent to the server once and never shown again (only its last 4 characters).
export function HiggsfieldSettings({ toast }: { toast: (message: string) => void }) {
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [portraitModels, setPortraitModels] = useState<ModelOption[]>([]);
  const [portraitDraft, setPortraitDraft] = useState("");
  const [unavailable, setUnavailable] = useState("");
  const [keyDraft, setKeyDraft] = useState("");
  const [customDraft, setCustomDraft] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/higgsfield/settings");
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setUnavailable(data.error || "Higgsfield settings couldn't load.");
        return;
      }
      setSettings(data.settings);
      setModels(data.models);
      setPortraitModels(data.portraitModels ?? []);
      setPortraitDraft(data.settings.portraitEndpoint ?? "");
      setCustomDraft(data.settings.customEndpoint);
    })();
  }, []);

  async function save(patch: Record<string, string | boolean>) {
    const response = await fetch("/api/higgsfield/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Couldn't save");
    setSettings(data.settings);
    return data.settings as PublicSettings;
  }

  async function test() {
    const response = await fetch("/api/higgsfield/test", { method: "POST" });
    const data = await response.json();
    setStatus(data.message);
    return data.ok as boolean;
  }

  if (unavailable) {
    return (
      <SectionBlock title="Higgsfield">
        <p className="text-sm text-[#9A9AA3]">{unavailable}</p>
      </SectionBlock>
    );
  }
  if (!settings) {
    return (
      <SectionBlock title="Higgsfield">
        <p className="text-sm text-[#9A9AA3]">Loading…</p>
      </SectionBlock>
    );
  }

  return (
    <SectionBlock title="Higgsfield" hint="Generates story photo sets straight from the Stories list. Spends your Higgsfield credits.">
      <div className="space-y-4">
        <p className="text-sm">
          {settings.connected ? (
            <span className="text-[#D4FF39]">
              Connected · key {settings.keyHint}
              {settings.fromEnvironment ? " (from Vercel settings)" : ""}
            </span>
          ) : (
            <span className="text-[#9A9AA3]">Not connected</span>
          )}
        </p>

        <div className="space-y-2">
          <p className="text-sm text-[#C8C8D0]">Paste the API key copied from open.higgsfield.ai. Paste it as-is.</p>
          <TextInput
            type="password"
            autoComplete="off"
            value={keyDraft}
            onChange={(event) => setKeyDraft(event.target.value)}
            placeholder={settings.connected ? "Paste a new key to replace it" : "Higgsfield API key"}
          />
          <div className="flex flex-wrap gap-2">
            <VoltButton
              onClick={async () => {
                if (!keyDraft.trim()) {
                  toast("Paste your API key first");
                  return;
                }
                setBusy(true);
                try {
                  await save({ apiKey: keyDraft });
                  setKeyDraft("");
                  toast((await test()) ? "Higgsfield connected" : "Key saved, but Higgsfield refused it");
                } catch (error) {
                  toast(error instanceof Error ? error.message : "Couldn't save the key");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Connecting…" : "Connect API key"}
            </VoltButton>
            {settings.connected ? (
              <>
                <GhostButton onClick={() => void test()}>Test connection</GhostButton>
                {!settings.fromEnvironment ? (
                  <GhostButton
                    onClick={async () => {
                      await save({ apiKey: "" });
                      setStatus("");
                      toast("Higgsfield key removed");
                    }}
                  >
                    Remove key
                  </GhostButton>
                ) : null}
              </>
            ) : null}
          </div>
          {status ? <p className="text-sm text-[#C8C8D0]">{status}</p> : null}
          <p className="text-xs leading-5 text-[#9A9AA3]">
            Get a key at open.higgsfield.ai → API keys. It is stored privately on the server and never shown again.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-sm text-[#C8C8D0]">Image model · story frames</p>
          <div className="flex flex-wrap gap-2">
            {models.map((option) => (
              <Chip
                key={option.id}
                label={option.label}
                active={settings.model === option.id}
                onClick={async () => {
                  await save({ model: option.id });
                  toast(`Using ${option.label}`);
                }}
              />
            ))}
            <Chip
              label="Other model from my console"
              active={settings.model === CUSTOM}
              onClick={async () => {
                await save({ model: CUSTOM });
              }}
            />
          </div>
          <p className="text-xs leading-5 text-[#9A9AA3]">
            {settings.model === CUSTOM
              ? "Any model your Higgsfield account offers, such as Nano Banana Pro: open its API page in your Higgsfield console and paste its endpoint ID here. If Higgsfield wants different fields, its error shows on the frame."
              : models.find((option) => option.id === settings.model)?.note}
          </p>
          {settings.model === CUSTOM ? (
            <div className="flex gap-2">
              <TextInput value={customDraft} onChange={(event) => setCustomDraft(event.target.value)} placeholder="publisher/model/workflow" />
              <GhostButton
                onClick={async () => {
                  await save({ customEndpoint: customDraft });
                  toast("Model endpoint saved");
                }}
              >
                Save
              </GhostButton>
            </div>
          ) : null}
          {settings.model === CUSTOM ? (
            <label className="flex items-center gap-2 text-sm text-[#C8C8D0]">
              <input
                type="checkbox"
                checked={settings.customRefs}
                onChange={async (event) => {
                  const customRefs = event.target.checked;
                  setSettings({ ...settings, customRefs });
                  try {
                    await save({ customRefs });
                  } catch {
                    setSettings({ ...settings, customRefs: !customRefs });
                    toast("Couldn't save that setting");
                  }
                }}
              />
              Send portraits as face references (for models that edit from reference images)
            </label>
          ) : null}
        </div>

        <div className="space-y-2">
          <p className="text-sm text-[#C8C8D0]">Portrait model · a new model&apos;s first photos</p>
          <div className="flex flex-wrap gap-2">
            {portraitModels.map((option) => (
              <Chip
                key={option.id}
                label={option.label}
                active={settings.portraitModel === option.id}
                onClick={async () => {
                  await save({ portraitModel: option.id });
                  toast(`Portraits use ${option.label}`);
                }}
              />
            ))}
            <Chip
              label="Other model from my console"
              active={settings.portraitModel === CUSTOM}
              onClick={async () => {
                await save({ portraitModel: CUSTOM });
              }}
            />
          </div>
          <p className="text-xs leading-5 text-[#9A9AA3]">
            {settings.portraitModel === CUSTOM
              ? "A text-to-image model from your Higgsfield console, such as Nano Banana Pro: paste its endpoint ID. It gets 4 requests per run."
              : portraitModels.find((option) => option.id === settings.portraitModel)?.note}
          </p>
          {settings.portraitModel === CUSTOM ? (
            <div className="flex gap-2">
              <TextInput value={portraitDraft} onChange={(event) => setPortraitDraft(event.target.value)} placeholder="publisher/model/workflow" />
              <GhostButton
                onClick={async () => {
                  await save({ portraitEndpoint: portraitDraft });
                  toast("Portrait endpoint saved");
                }}
              >
                Save
              </GhostButton>
            </div>
          ) : null}
        </div>
      </div>
    </SectionBlock>
  );
}
