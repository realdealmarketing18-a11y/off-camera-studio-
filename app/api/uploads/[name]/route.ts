import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { loadUpload } from "@/lib/storage";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

async function GET_(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) {
    return NextResponse.json({ error: "Invalid file" }, { status: 400 });
  }
  const body = await loadUpload(name);
  if (!body) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return new NextResponse(body as BodyInit, {
    headers: {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}

export const GET = guard(GET_);
