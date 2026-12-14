import { cn } from "@/lib/utils";

const tones = {
  purple: "bg-chip-purple text-chip-purple-fg",
  blue: "bg-chip-blue text-chip-blue-fg",
  green: "bg-chip-green text-chip-green-fg",
  amber: "bg-chip-amber text-chip-amber-fg",
  red: "bg-chip-red text-chip-red-fg",
  neutral: "bg-chip-neutral text-chip-neutral-fg",
} as const;

export type ChipTone = keyof typeof tones;

export function Chip({
  tone = "neutral",
  className,
  children,
}: {
  tone?: ChipTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
