import { getIsoWeek } from '../src/utils/week';

// Known ISO-8601 values (https://en.wikipedia.org/wiki/ISO_week_date#Calculation)
describe('getIsoWeek', () => {
  const atNoon = (isoDate: string) => new Date(`${isoDate}T12:00:00Z`);

  it.each([
    // [date, expected week, expected week-year]
    ['2026-01-01', 1, 2026], // Thursday → week 1
    ['2026-01-04', 1, 2026], // Sunday belongs to the previous ISO week
    ['2026-01-05', 2, 2026], // Monday starts week 2
    ['2021-01-01', 53, 2020], // week 53 of the previous year
    ['2020-12-31', 53, 2020], // 2020 is a 53-week ISO year
    ['2024-02-29', 9, 2024], // leap day
    ['2026-12-17', 51, 2026], // today-ish
  ])('%s → week %i of %i', (date, weekNumber, year) => {
    expect(getIsoWeek(atNoon(date))).toEqual({ weekNumber, year });
  });

  it('defaults to the current date when called with no argument', () => {
    const result = getIsoWeek();
    expect(result.weekNumber).toBeGreaterThanOrEqual(1);
    expect(result.weekNumber).toBeLessThanOrEqual(53);
    expect(result.year).toBeGreaterThanOrEqual(2000);
  });
});
