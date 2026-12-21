import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { getGpu, updateGpu } from "@/lib/store";

export const runtime = "nodejs";

async function GET_() {
  const gpu = await getGpu();
  return NextResponse.json({ gpu });
}

async function PATCH_(request: Request) {
  const body = await request.json();
  const gpu = await updateGpu({
    endpointUrl: typeof body.endpointUrl === "string" ? body.endpointUrl : undefined,
    workflow: typeof body.workflow === "string" ? body.workflow : undefined,
    notes: typeof body.notes === "string" ? body.notes : undefined,
  });
  return NextResponse.json({ gpu });
}

export const GET = guard(GET_);
export const PATCH = guard(PATCH_);
