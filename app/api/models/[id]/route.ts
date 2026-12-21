import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { deleteModel, getModel, updateModel } from "@/lib/store";

export const runtime = "nodejs";

async function GET_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const model = await getModel(id);
  if (!model) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ model });
}

async function PATCH_(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const model = await updateModel(id, body);
  if (!model) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ model });
}

async function DELETE_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await deleteModel(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export const GET = guard(GET_);
export const PATCH = guard(PATCH_);
export const DELETE = guard(DELETE_);
