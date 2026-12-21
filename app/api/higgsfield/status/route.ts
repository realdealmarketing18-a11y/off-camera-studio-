import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { HiggsfieldError, checkFrame } from "@/lib/higgsfield";
import { getStory, setFrameImage } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

// Checks every unfinished frame of a story once and saves finished images into the studio.
async function POST_(request: Request) {
  const { storyId } = await request.json();
  const story = typeof storyId === "string" ? await getStory(storyId) : undefined;
  if (!story) return NextResponse.json({ error: "Story not found" }, { status: 404 });
  const images = story.parts[2]?.frameImages ?? [];
  let latest = story;
  for (const [index, image] of images.entries()) {
    if (!image || (image.status !== "queued" && image.status !== "in_progress")) continue;
    try {
      const next = await checkFrame(image, story.id, index);
      if (next.status !== image.status || next.url) latest = (await setFrameImage(story.id, index, next)) ?? latest;
    } catch (error) {
      if (!(error instanceof HiggsfieldError)) throw error;
      // A bad key stops the frame; a passing hiccup leaves it to be checked again.
      if (error.status === 401 || error.status === 404) {
        latest = (await setFrameImage(story.id, index, { ...image, status: "failed", error: error.message })) ?? latest;
      }
    }
  }
  return NextResponse.json({ story: latest });
}

export const POST = guard(POST_);
