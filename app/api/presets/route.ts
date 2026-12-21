import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { parsePresets } from "@/lib/presets";
import { getPresets, setPresets } from "@/lib/store";

export const runtime = "nodejs";

async function GET_() {
  return NextResponse.json({ presets: await getPresets() });
}

async function PUT_(request: Request) {
  const body = await request.json();
  if (!Array.isArray(body.presets)) return NextResponse.json({ presets: await setPresets(null) });
  const checked = parsePresets(JSON.stringify(body.presets));
  if ("error" in checked) return NextResponse.json({ error: checked.error }, { status: 400 });
  return NextResponse.json({ presets: await setPresets(checked.presets) });
}

export const GET = guard(GET_);
export const PUT = guard(PUT_);
