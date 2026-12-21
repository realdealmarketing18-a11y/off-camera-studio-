import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { listModels, listStories } from "@/lib/store";
import { storageStatus } from "@/lib/storage";

export const runtime = "nodejs";

async function GET_() {
  const [models, stories] = await Promise.all([listModels(), listStories()]);
  return NextResponse.json({
    ok: true,
    brand: "AI MODEL AGENCY",
    models: models.length,
    stories: stories.length,
    storage: storageStatus(),
  });
}

export const GET = guard(GET_);
