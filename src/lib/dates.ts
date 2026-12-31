/**
 * Date helpers for official FRO paperwork. Dates are formatted in UTC so the
 * server-rendered certificate and the emailed certificate always agree.
 */
export function toDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function addOneYear(value: Date | string): Date {
  const date = toDate(value);
  const next = new Date(date.getTime());
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next;
}

export function formatOfficialDate(value: Date | string): string {
  return toDate(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(value: Date | string): string {
  return toDate(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
