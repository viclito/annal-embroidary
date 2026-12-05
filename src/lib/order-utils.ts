export const ORDER_STAGES = [
  {
    key: "received",
    label: "Received",
    description: "Garment and design reference logged at shop.",
  },
  {
    key: "design_ready",
    label: "Design Ready",
    description: "Pattern digitized and thread shades matched.",
  },
  {
    key: "on_machine",
    label: "On Machine",
    description: "Currently stitching on HSW Ultra 2048 Duo.",
  },
  {
    key: "finishing_qc",
    label: "Finishing & QC",
    description: "Thread trimming, backing cleanup, and quality check.",
  },
  {
    key: "ready_for_pickup",
    label: "Ready for Pickup",
    description: "Completed and ready to collect from Annal Embroidery.",
  },
  {
    key: "picked_up",
    label: "Picked Up",
    description: "Delivered to customer.",
  },
] as const;

export type OrderStageKey = (typeof ORDER_STAGES)[number]["key"];

export const TRACKER_STEPS = ORDER_STAGES.slice(0, 5);

export function getStageMeta(stageKey: string) {
  return (
    ORDER_STAGES.find((stage) => stage.key === stageKey) ?? ORDER_STAGES[0]
  );
}

export function getNextStageKey(current: string): OrderStageKey | null {
  const index = ORDER_STAGES.findIndex((s) => s.key === current);
  if (index === -1 || index >= ORDER_STAGES.length - 1) return null;
  return ORDER_STAGES[index + 1].key;
}

export interface PaymentSummary {
  total: number;
  advance: number;
  balance: number;
  advancePercent: number;
  isFullyPaid: boolean;
}

export function getPaymentSummary(
  totalAmount: number,
  advanceAmount: number
): PaymentSummary {
  const total = Math.max(0, totalAmount);
  const advance = Math.max(0, advanceAmount);
  const balance = Math.max(0, total - advance);
  const advancePercent =
    total > 0 ? Math.min(100, Math.round((advance / total) * 100)) : 0;

  return {
    total,
    advance,
    balance,
    advancePercent,
    isFullyPaid: total > 0 && balance === 0,
  };
}

export interface TrackedOrderView {
  orderCode: string;
  customerName: string;
  workType: string;
  stage: string;
  dueDate: string;
  referenceImageUrl: string;
  payment: PaymentSummary;
  updatedAt: string;
}

export function formatDisplayDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }
  return trimmed;
}

export function toDateInputValue(value: string): string {
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : "";
}

export function getTodayIstIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
