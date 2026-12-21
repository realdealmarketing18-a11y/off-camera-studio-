import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { HiggsfieldError, checkPortrait } from "@/lib/higgsfieldApi";
import { getModel, updateModel } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// POST {modelId} checks the model's portrait run once and saves any finished options.
async function POST_(request: Request) {
  const { modelId } = await request.json();
  const model = typeof modelId === "string" ? await getModel(modelId) : undefined;
  if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });
  if (!model.portraitJob) return NextResponse.json({ model });
  try {
    const job = await checkPortrait(model.portraitJob, model.id);
    const updated = await updateModel(model.id, { portraitJob: job });
    return NextResponse.json({ model: updated });
  } catch (error) {
    if (error instanceof HiggsfieldError) {
      // A refused key or a request Higgsfield no longer knows ends the run instead of polling forever.
      if (error.status === 401 || error.status === 404) {
        const job = {
          ...model.portraitJob,
          requests: model.portraitJob.requests.map((item) => (["completed", "failed", "nsfw", "canceled"].includes(item.status) ? item : { ...item, status: "failed", error: error.message })),
        };
        const updated = await updateModel(model.id, { portraitJob: job });
        return NextResponse.json({ model: updated, error: error.message });
      }
      return NextResponse.json({ error: error.message }, { status: error.status >= 500 ? 502 : 400 });
    }
    throw error;
  }
}

export const POST = guard(POST_);
