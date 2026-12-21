import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { createStory, listStories } from "@/lib/store";

export const runtime = "nodejs";

async function GET_() {
  const stories = await listStories();
  return NextResponse.json({ stories });
}

async function POST_(request: Request) {
  const body = await request.json();
  const story = await createStory(body);
  return NextResponse.json({ story }, { status: 201 });
}

export const GET = guard(GET_);
export const POST = guard(POST_);
