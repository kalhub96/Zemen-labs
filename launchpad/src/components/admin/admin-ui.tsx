"use client";

import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

export const fieldCls = "mt-1.5 w-full rounded-[8px] border bg-background px-3 text-sm";

export function SelectField({
  label,
  options,
  error,
  ...props
}: { label: string; options: readonly string[]; error?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = props.id ?? props.name;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select id={id} aria-invalid={!!error} className={cn(fieldCls, "h-10")} {...props}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {error ? <p className="mt-1 text-xs text-error">{error}</p> : null}
    </div>
  );
}

export function TextAreaField({ label, error, ...props }: { label: string; error?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = props.id ?? props.name;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea id={id} rows={3} aria-invalid={!!error} className={cn(fieldCls, "py-2")} {...props} />
      {error ? <p className="mt-1 text-xs text-error">{error}</p> : null}
    </div>
  );
}

/** Splits an API error into per field messages and one general message. */
export function readError(err: unknown): { fields: Record<string, string>; general: string } {
  if (err instanceof ApiError) {
    if (err.status === 400 && err.details?.length) {
      const fields: Record<string, string> = {};
      for (const d of err.details) fields[d.path] ??= d.message;
      return { fields, general: "" };
    }
    return { fields: {}, general: err.message };
  }
  return { fields: {}, general: "Something went wrong. Please try again." };
}

export function FormActions({ busy, onCancel, submitLabel }: { busy: boolean; onCancel: () => void; submitLabel: string }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button onClick={onCancel}>Cancel</Button>
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? "Saving" : submitLabel}
      </Button>
    </div>
  );
}

export function ConfirmDelete({
  open,
  title,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title="Delete this item?">
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{title}</span> will be removed for everyone. This cannot be undone.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-error">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" disabled={busy} onClick={onConfirm} className="bg-error text-white">
          {busy ? "Deleting" : "Delete"}
        </Button>
      </div>
    </Modal>
  );
}

export function Pager({ page, total, limit, onPage }: { page: number; total: number; limit: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 pt-4 text-sm">
      <span className="text-muted-foreground">
        Page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

export const th = "px-3 py-2.5 text-left font-medium text-muted-foreground";
export const td = "px-3 py-3 align-top";

export function IconButton({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: React.ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn("grid h-8 w-8 place-items-center rounded-[6px] text-muted-foreground transition-colors hover:bg-raised disabled:pointer-events-none disabled:opacity-30", danger ? "hover:text-error" : "hover:text-foreground")}
    >
      {children}
    </button>
  );
}
