import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { createModel, listModels } from "@/lib/store";

export const runtime = "nodejs";

async function GET_() {
  const models = await listModels();
  return NextResponse.json({ models });
}

async function POST_(request: Request) {
  const body = await request.json();
  const model = await createModel(body);
  return NextResponse.json({ model }, { status: 201 });
}

export const GET = guard(GET_);
export const POST = guard(POST_);
