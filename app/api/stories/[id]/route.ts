import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { deleteStory, getStory, updateStory } from "@/lib/store";

export const runtime = "nodejs";

async function GET_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const story = await getStory(id);
  if (!story) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ story });
}

async function PATCH_(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const story = await updateStory(id, body);
  if (!story) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ story });
}

async function DELETE_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await deleteStory(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export const GET = guard(GET_);
export const PATCH = guard(PATCH_);
export const DELETE = guard(DELETE_);
