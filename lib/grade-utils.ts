import type { GradingScale } from '@/lib/types';

export function gradeForPercent(percent: number, scales: GradingScale[]): GradingScale | null {
  if (!scales.length) return null;
  return (
    scales.find((s) => percent >= Number(s.min_percent) && percent <= Number(s.max_percent)) ?? null
  );
}

export const TERMS = ['fa1', 'fa2', 'fa3', 'fa4', 'sa1', 'sa2'] as const;
export type Term = (typeof TERMS)[number];

export const TERM_LABELS: Record<Term, string> = {
  fa1: 'FA1',
  fa2: 'FA2',
  fa3: 'FA3',
  fa4: 'FA4',
  sa1: 'SA1',
  sa2: 'SA2',
};

export function formatPercent(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return `${Number(n).toFixed(1)}%`;
}

// Telangana CCE: FA tests max 20 marks, SA exams max 80 marks.
export const TERM_MAX_MARKS: Record<Term, number> = {
  fa1: 20, fa2: 20, fa3: 20, fa4: 20, sa1: 80, sa2: 80,
};

// Telangana SSC 10-point GPA scale (A1..E) by percentage.
const CCE_GRADES: { grade: string; min: number; points: number }[] = [
  { grade: 'A1', min: 91, points: 10 },
  { grade: 'A2', min: 81, points: 9 },
  { grade: 'B1', min: 71, points: 8 },
  { grade: 'B2', min: 61, points: 7 },
  { grade: 'C1', min: 51, points: 6 },
  { grade: 'C2', min: 41, points: 5 },
  { grade: 'D', min: 35, points: 4 },
  { grade: 'E', min: 0, points: 0 },
];

export function cceGradeForPercent(percent: number): { grade: string; points: number } | null {
  if (Number.isNaN(percent)) return null;
  return CCE_GRADES.find((g) => percent >= g.min) ?? null;
}

// GPA = average of subject grade points. Absent ("AB") subjects fail the student (E).
export function cceGpa(subjectPercents: (number | null)[]): { gpa: number | null; grades: (string | null)[] } {
  const grades = subjectPercents.map((p) => (p === null ? null : cceGradeForPercent(p)?.grade ?? 'E'));
  const points = subjectPercents.map((p) => (p === null ? null : cceGradeForPercent(p)?.points ?? 0));
  const counted = points.filter((p): p is number => p !== null);
  return {
    gpa: counted.length ? Number((counted.reduce((a, b) => a + b, 0) / counted.length).toFixed(2)) : null,
    grades,
  };
}
