/**
 * Duke's terms, first day of classes to the end of finals, split around the
 * long breaks. From registrar.duke.edu; add each new year when it's published.
 * Past the last date, weekly gatherings we list ourselves simply stop showing.
 */
const TERMS: [string, string][] = [
  ["2026-08-24", "2026-11-24"],
  ["2026-11-30", "2026-12-14"],
  ["2027-01-06", "2027-03-05"],
  ["2027-03-15", "2027-05-01"],
];

export const inTerm = (dateKey: string) =>
  TERMS.some(([from, to]) => dateKey >= from && dateKey <= to);
