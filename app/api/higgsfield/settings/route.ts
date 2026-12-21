import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { CUSTOM_MODEL_ID, HIGGSFIELD_MODELS, loadSettings, publicSettings, saveSettings } from "@/lib/higgsfieldApi";

export const runtime = "nodejs";

// The API key goes in and never comes back out: responses carry only its last 4 characters.

async function GET_() {
  const settings = publicSettings(await loadSettings());
  return NextResponse.json({
    settings,
    models: HIGGSFIELD_MODELS.map(({ id, label, note, maxRefs }) => ({ id, label, note, maxRefs })),
  });
}

async function PATCH_(request: Request) {
  const body = await request.json();
  const validModels = new Set([...HIGGSFIELD_MODELS.map((model) => model.id), CUSTOM_MODEL_ID]);
  const settings = await saveSettings({
    apiKey: typeof body.apiKey === "string" ? body.apiKey : undefined,
    model: typeof body.model === "string" && validModels.has(body.model) ? body.model : undefined,
    customEndpoint: typeof body.customEndpoint === "string" ? body.customEndpoint : undefined,
    customRefs: typeof body.customRefs === "boolean" ? body.customRefs : undefined,
  });
  return NextResponse.json({ settings });
}

export const GET = guard(GET_);
export const PATCH = guard(PATCH_);
