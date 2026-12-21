import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { duplicateModel } from "@/lib/store";

export const runtime = "nodejs";

async function POST_(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const model = await duplicateModel(id);
  if (!model) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ model }, { status: 201 });
}

export const POST = guard(POST_);
