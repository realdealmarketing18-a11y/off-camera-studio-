import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { loadSettings, testKey } from "@/lib/higgsfieldApi";

export const runtime = "nodejs";

// Checks the saved key without generating anything, so it costs nothing.
async function POST_() {
  const settings = await loadSettings();
  if (!settings.apiKey) return NextResponse.json({ ok: false, message: "No API key saved yet." });
  return NextResponse.json(await testKey(settings.apiKey));
}

export const POST = guard(POST_);
