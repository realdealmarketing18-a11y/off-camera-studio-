import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { deleteCampaign, updateCampaign } from "@/lib/store";

export const runtime = "nodejs";

async function PATCH_(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const campaign = await updateCampaign(id, body);
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ campaign });
}

async function DELETE_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ok = await deleteCampaign(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export const PATCH = guard(PATCH_);
export const DELETE = guard(DELETE_);
