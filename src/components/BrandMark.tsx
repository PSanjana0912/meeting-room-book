import { cn } from "@/lib/utils";

/** The MeetingRoom Book mark: a calendar grid in a rounded brand-blue square. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-6 shrink-0 text-primary", className)}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="24" height="24" rx="6" fill="currentColor" />
      <rect x="5" y="6" width="5" height="5" rx="1" className="fill-background" opacity="0.55" />
      <rect x="14" y="6" width="5" height="5" rx="1" className="fill-background" />
      <rect x="5" y="13" width="5" height="5" rx="1" className="fill-background" opacity="0.55" />
      <rect x="14" y="13" width="5" height="5" rx="1" className="fill-background" opacity="0.55" />
    </svg>
  );
}
