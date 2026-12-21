"use client";

import { Lock } from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function VoltButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#D4FF39] px-4 py-3.5 text-sm font-bold text-[#101013] transition hover:brightness-95 disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#2A2A32] bg-[#16161B] px-4 py-3 text-sm text-white transition hover:border-[#D4FF39] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-[#2A2A32] bg-[#0D0D10] px-4 py-3 text-white outline-none focus:border-[#D4FF39] ${props.className ?? ""}`}
    />
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-xl border border-[#2A2A32] bg-[#0D0D10] px-4 py-3 text-white outline-none focus:border-[#D4FF39] ${props.className ?? ""}`}
    />
  );
}

export function SectionBlock({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="studio-card space-y-4 p-4 md:p-5">
      <div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        {hint ? <p className="mt-1 text-sm text-[#9A9AA3]">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Chip({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition ${
        active ? "border-[#D4FF39] bg-[#D4FF39] font-semibold text-[#101013]" : "border-[#2A2A32] bg-[#0D0D10] text-white"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

export async function copyText(value: string) {
  await navigator.clipboard.writeText(value);
}

export async function downloadFile(filename: string, content: string, type: string) {
  // Inside the Claude app, plain <a download> is blocked: use the page's downloads
  // capability, and fall back to copying the file's text.
  const use = typeof window !== "undefined" ? window.claude?.use : undefined;
  if (use) {
    const dl = (await window.claude!.use("downloads").catch(() => null)) as {
      save(f: { filename: string; data: string }): Promise<unknown>;
    } | null;
    if (dl) {
      try {
        await dl.save({ filename, data: content });
        return;
      } catch {
        /* declined: fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(content);
    } catch {}
    return;
  }
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function LookLockToggle({
  on,
  onToggle,
  compact = false,
}: {
  on: boolean;
  onToggle: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={`flex items-center justify-between gap-3 rounded-xl border border-[#2A2A32] bg-[#16161B] ${compact ? "px-3 py-2" : "w-full px-4 py-3"}`}
    >
      <span className="flex items-center gap-2 text-sm text-white">
        <Lock size={14} />
        Look lock
      </span>
      <span className={`relative h-6 w-11 rounded-full transition ${on ? "bg-[#D4FF39]" : "bg-[#2A2A32]"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${on ? "left-5" : "left-0.5"}`} />
      </span>
    </button>
  );
}
