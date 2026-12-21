import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { HiggsfieldError, checkFrame, isPending } from "@/lib/higgsfieldApi";
import { getStory, setRender } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// Checks every unfinished frame of a story once and saves finished images into the studio.
async function POST_(request: Request) {
  const { storyId } = await request.json();
  const story = typeof storyId === "string" ? await getStory(storyId) : undefined;
  if (!story) return NextResponse.json({ error: "Story not found" }, { status: 404 });
  let latest = story;
  for (const render of (story.renders ?? []).filter(isPending)) {
    try {
      const next = await checkFrame(render, story.id);
      if (next.status !== render.status || next.url) latest = (await setRender(story.id, next)) ?? latest;
    } catch (error) {
      if (!(error instanceof HiggsfieldError)) throw error;
      // A bad key stops the frame; a passing hiccup leaves it to be checked again.
      if (error.status === 401 || error.status === 404) {
        latest = (await setRender(story.id, { ...render, status: "failed", error: error.message })) ?? latest;
      }
    }
  }
  return NextResponse.json({ story: latest });
}

export const POST = guard(POST_);
