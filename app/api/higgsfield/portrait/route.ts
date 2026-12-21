import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { HiggsfieldError, portraitPending, startPortrait } from "@/lib/higgsfieldApi";
import { portraitPrompt } from "@/lib/modelLook";
import { getModel, updateModel } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// GET ?modelId= shows the exact portrait prompt without sending anything.
async function GET_(request: Request) {
  const model = await getModel(new URL(request.url).searchParams.get("modelId") ?? "");
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });
  const look = new URL(request.url).searchParams.get("look") === "candid" ? "candid" : "editorial";
  return NextResponse.json({ prompt: portraitPrompt(model, { look }) });
}

// POST {modelId} sends the model's master portrait to Higgsfield. Spends credits once Higgsfield accepts it.
async function POST_(request: Request) {
  const { modelId, look } = await request.json();
  const model = typeof modelId === "string" ? await getModel(modelId) : undefined;
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });
  if (portraitPending(model.portraitJob)) return NextResponse.json({ error: "Portraits are already generating." }, { status: 409 });
  try {
    const job = await startPortrait(model, look === "candid" ? "candid" : "editorial");
    const updated = await updateModel(model.id, { portraitJob: job });
    return NextResponse.json({ model: updated }, { status: 202 });
  } catch (error) {
    if (error instanceof HiggsfieldError) return NextResponse.json({ error: error.message }, { status: error.status >= 500 ? 502 : 400 });
    throw error;
  }
}

export const GET = guard(GET_);
export const POST = guard(POST_);
