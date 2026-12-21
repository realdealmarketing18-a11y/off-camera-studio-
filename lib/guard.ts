import { NextResponse } from "next/server";

// Wraps an API route so a storage failure comes back as a readable JSON error
// (e.g. "add Upstash Redis to this Vercel project") instead of a blank 500.
export function guard<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Something went wrong";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}
