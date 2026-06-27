import type { RecurrenceFrequency } from "@/app/generated/prisma/client";

export const RECURRENCE_FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  BIWEEKLY: "Every 2 weeks",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

export const RECURRENCE_FREQUENCY_OPTIONS = Object.entries(
  RECURRENCE_FREQUENCY_LABELS,
).map(([value, label]) => ({ value, label }));

export function advanceDueDate(date: Date, frequency: RecurrenceFrequency): Date {
  const next = new Date(date);

  switch (frequency) {
    case "DAILY":
      next.setDate(next.getDate() + 1);
      break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      break;
    case "BIWEEKLY":
      next.setDate(next.getDate() + 14);
      break;
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      break;
    case "YEARLY":
      next.setFullYear(next.getFullYear() + 1);
      break;
  }

  return next;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isDue(nextDueDate: Date, asOf = new Date()): boolean {
  return startOfDay(nextDueDate).getTime() <= startOfDay(asOf).getTime();
}

export function getRecurringStatus(template: {
  isActive: boolean;
  nextDueDate: Date;
}) {
  if (!template.isActive) {
    return { label: "Paused", color: "gray" as const };
  }
  if (isDue(template.nextDueDate)) {
    return { label: "Due", color: "orange" as const };
  }
  return { label: "Active", color: "teal" as const };
}
