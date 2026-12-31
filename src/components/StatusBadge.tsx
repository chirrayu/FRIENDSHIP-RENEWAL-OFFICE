interface StatusBadgeProps {
  status:
    | "active"
    | "pending"
    | "expired"
    | "rejected"
    | "accepted"
    | "revoked"
    | "questionable";
  label?: string;
  className?: string;
}

const STATUS_STYLE_MAP: Record<
  StatusBadgeProps["status"],
  { dot: string; pulse: boolean; box: string; defaultLabel: string }
> = {
  active: {
    dot: "bg-[#64C78B]",
    pulse: true,
    box: "border-[#64C78B]/40 bg-[#64C78B]/10 text-[#64C78B]",
    defaultLabel: "ACTIVE",
  },
  accepted: {
    dot: "bg-[#64C78B]",
    pulse: false,
    box: "border-[#64C78B]/40 bg-[#64C78B]/10 text-[#64C78B]",
    defaultLabel: "APPROVED",
  },
  pending: {
    dot: "bg-[#E5B85C]",
    pulse: true,
    box: "border-[#E5B85C]/40 bg-[#E5B85C]/10 text-[#E5B85C]",
    defaultLabel: "PENDING",
  },
  expired: {
    dot: "bg-[#F04438]",
    pulse: false,
    box: "border-[#F04438]/40 bg-[#F04438]/10 text-[#F04438]",
    defaultLabel: "EXPIRED",
  },
  rejected: {
    dot: "bg-[#F04438]",
    pulse: false,
    box: "border-[#F04438]/40 bg-[#F04438]/10 text-[#F04438]",
    defaultLabel: "DECLINED",
  },
  revoked: {
    dot: "bg-[#A6A39D]",
    pulse: false,
    box: "border-[#393834] bg-[#222222] text-[#A6A39D]",
    defaultLabel: "REVOKED",
  },
  questionable: {
    dot: "bg-[#F04438]",
    pulse: true,
    box: "border-[#F04438]/35 bg-[#191919] text-[#E9E6DF]",
    defaultLabel: "SYSTEM STATUS: QUESTIONABLE",
  },
};

export function StatusBadge({
  status,
  label,
  className = "",
}: StatusBadgeProps) {
  const style = STATUS_STYLE_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.12em] uppercase ${style.box} ${className}`}
    >
      <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
        {style.pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${style.dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${style.dot}`} />
      </span>
      <span>{label ?? style.defaultLabel}</span>
    </span>
  );
}
