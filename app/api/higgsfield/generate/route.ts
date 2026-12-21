import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { HiggsfieldError, startFrame } from "@/lib/higgsfield";
import { getStory, listModels, setFrameImage } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// Sends one photo frame of a story's paid set to Higgsfield. Spends credits once Higgsfield accepts it.
async function POST_(request: Request) {
  const { storyId, frame } = await request.json();
  const frameIndex = Number(frame);
  const story = typeof storyId === "string" ? await getStory(storyId) : undefined;
  if (!story) return NextResponse.json({ error: "Story not found" }, { status: 404 });
  const current = story.parts[2]?.frameImages?.[frameIndex];
  if (current && (current.status === "queued" || current.status === "in_progress")) {
    return NextResponse.json({ error: "This frame is already generating." }, { status: 409 });
  }
  const roster = await listModels();
  const cast = story.modelIds.map((id) => roster.find((model) => model.id === id)).filter((model) => model !== undefined);
  if (!cast.length) return NextResponse.json({ error: "This story has no models." }, { status: 400 });
  try {
    const started = await startFrame(story, frameIndex, cast, new URL(request.url).origin);
    const updated = await setFrameImage(story.id, frameIndex, started.image);
    return NextResponse.json({ story: updated, prompt: started.prompt }, { status: 202 });
  } catch (error) {
    if (error instanceof HiggsfieldError) return NextResponse.json({ error: error.message }, { status: error.status >= 500 ? 502 : 400 });
    throw error;
  }
}

export const POST = guard(POST_);
