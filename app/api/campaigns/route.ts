import { NextResponse } from "next/server";
import { guard } from "@/lib/guard";
import { createCampaign, listCampaigns } from "@/lib/store";

export const runtime = "nodejs";

async function GET_() {
  const campaigns = await listCampaigns();
  return NextResponse.json({ campaigns });
}

async function POST_(request: Request) {
  const body = await request.json();
  const campaign = await createCampaign(body);
  return NextResponse.json({ campaign }, { status: 201 });
}

export const GET = guard(GET_);
export const POST = guard(POST_);
