// Where the studio keeps its data.
//
// On Vercel (Upstash Redis + Vercel Blob connected): the store is one JSON value in Redis
// and portraits are private files in Blob. Running on your own computer (neither is
// connected): the store is data/store.json and portraits go in data/uploads/.

import { mkdir, readFile, rm, writeFile } from "fs/promises";
import path from "path";
import { Redis } from "@upstash/redis";
import { get, put } from "@vercel/blob";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const STORE_KEY = "off-camera:store";

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

// On Vercel the disk is read-only and wiped: refuse to pretend we saved.
const onVercel = Boolean(process.env.VERCEL);

/** The saved store as text, or null when nothing has been saved yet. Throws if it can't be read. */
export async function loadStoreText(): Promise<string | null> {
  if (redis) {
    const value = await redis.get<unknown>(STORE_KEY);
    if (value == null) return null;
    return typeof value === "string" ? value : JSON.stringify(value);
  }
  if (onVercel) throw new Error("No database connected: add Upstash Redis to this Vercel project.");
  try {
    return await readFile(STORE_PATH, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveStoreText(text: string): Promise<void> {
  if (redis) {
    await redis.set(STORE_KEY, text);
    return;
  }
  if (onVercel) throw new Error("No database connected: add Upstash Redis to this Vercel project.");
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE_PATH, text, "utf8");
}

export async function saveUpload(name: string, bytes: Buffer, contentType: string): Promise<void> {
  if (useBlob) {
    await put(`uploads/${name}`, bytes, { access: "private", contentType, addRandomSuffix: false });
    return;
  }
  if (onVercel) throw new Error("No file storage connected: add Vercel Blob to this Vercel project.");
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
}

/** The upload's bytes as a stream or buffer, or null if it doesn't exist. */
export async function loadUpload(name: string): Promise<ReadableStream<Uint8Array> | Buffer | null> {
  if (useBlob) {
    const result = await get(`uploads/${name}`, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return result.stream;
  }
  try {
    return await readFile(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}

// Secrets live under their own key, never inside the studio store that the browser loads.
const SECRET_PREFIX = "off-camera:secret:";

export async function loadSecret(name: string): Promise<string | null> {
  if (redis) {
    const value = await redis.get<unknown>(SECRET_PREFIX + name);
    if (value == null) return null;
    return typeof value === "string" ? value : JSON.stringify(value);
  }
  if (onVercel) throw new Error("No database connected: add Upstash Redis to this Vercel project.");
  try {
    return await readFile(path.join(DATA_DIR, `secret-${name}.json`), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function saveSecret(name: string, text: string | null): Promise<void> {
  if (redis) {
    if (text == null) await redis.del(SECRET_PREFIX + name);
    else await redis.set(SECRET_PREFIX + name, text);
    return;
  }
  if (onVercel) throw new Error("No database connected: add Upstash Redis to this Vercel project.");
  await mkdir(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `secret-${name}.json`);
  if (text == null) await rm(file, { force: true });
  else await writeFile(file, text, { encoding: "utf8", mode: 0o600 });
}

export function storageStatus() {
  return {
    database: redis ? "upstash-redis" : onVercel ? "missing" : "local-file",
    uploads: useBlob ? "vercel-blob" : onVercel ? "missing" : "local-file",
  };
}
