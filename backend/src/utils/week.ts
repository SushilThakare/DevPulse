/** ISO-8601 week helpers. Weeks start on Monday; week 1 contains the year's first Thursday. */

export interface IsoWeek {
  weekNumber: number;
  year: number;
}

/** Returns the ISO week number and ISO week-year for a date (defaults to now). */
export function getIsoWeek(date: Date = new Date()): IsoWeek {
  // Normalise to midnight UTC so DST/timezone shifts can't move the day.
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

  // Sunday (0) is day 7 in ISO terms.
  const dayNumber = d.getUTCDay() || 7;

  // Move to the Thursday of the current week — the week's "owning" year is that Thursday's year.
  d.setUTCDate(d.getUTCDate() + 4 - dayNumber);

  const year = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const weekNumber = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);

  return { weekNumber, year };
}
