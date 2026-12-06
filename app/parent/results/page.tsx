'use client';

import { useEffect, useState } from 'react';
import { FileDown, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { useChildren } from '@/lib/children';
import { supabase, getMySchool, type School } from '@/lib/supabase';
import { fetchReportCard } from '@/lib/report';
import { generateReportCardPdf } from '@/lib/report-pdf';
import { toCsv, downloadCsv } from '@/lib/csv';
import { toast } from 'sonner';

interface MarkRow {
  exam: string;
  term: string;
  subject: string;
  marks: number | null;
  max: number;
  absent: boolean;
}

export default function ParentResultsPage() {
  const { children, loading } = useChildren();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<MarkRow[]>([]);
  const [school, setSchool] = useState<School | null>(null);

  const child = children.find((c) => c.id === selectedId) ?? children[0];

  useEffect(() => {
    getMySchool().then(setSchool);
  }, []);

  const download = async () => {
    if (!child) return;
    setBusy(true);
    try {
      const data = await fetchReportCard(child.id);
      if (!data) { toast.error('No report card data available yet.'); return; }
      generateReportCardPdf(data);
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    if (!child || !rows.length) { toast.error('Nothing to export yet.'); return; }
    const csv = toCsv(
      ['Student', 'Admission No.', 'Subject', 'Exam', 'Marks', 'Out Of', 'Result'],
      rows.map((r) => [
        child.full_name,
        child.admission_number ?? '',
        r.subject,
        r.exam,
        r.absent ? 'AB' : r.marks ?? '',
        r.max,
        r.absent ? 'AB' : r.marks !== null && r.marks / r.max >= 0.35 ? 'Pass' : 'Fail',
      ])
    );
    downloadCsv(`results-${child.admission_number || child.id.slice(0, 8)}.csv`, csv);
  };

  if (loading) {
    return <div className="h-64 rounded-lg bg-slate-100 animate-pulse" />;
  }

  if (!children.length) {
    return (
      <div className="rounded-lg border bg-white p-10 text-center text-sm text-slate-500">
        No children linked to your account.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Print-only header with school identity */}
      <div className="hidden print:flex print-items-center print:gap-3 print:pb-3 print:border-b">
        {school?.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={school.logo_url} alt="School logo" className="h-14 w-14 object-contain" />
        )}
        <div>
          <div className="text-lg font-bold">{school?.name ?? ''}</div>
          <div className="text-xs text-slate-600">
            {[school?.address, school?.city].filter(Boolean).join(', ')}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 no-print">
        {children.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedId(c.id)}
            className={`rounded-md border px-3 py-1.5 min-h-[44px] text-sm font-medium transition-colors ${
              child?.id === c.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-slate-50'
            }`}
          >
            {c.full_name}
          </button>
        ))}
        <div className="flex-1" />
        <Button variant="outline" className="min-h-[44px]" onClick={exportCsv} disabled={!rows.length}>
          <FileDown className="h-4 w-4 mr-1.5" />Export CSV
        </Button>
        <Button variant="outline" className="min-h-[44px]" onClick={() => window.print()} disabled={!child}>
          <Printer className="h-4 w-4 mr-1.5" />Print
        </Button>
        <Button variant="outline" className="min-h-[44px]" onClick={download} disabled={busy || !child}>
          <FileDown className="h-4 w-4 mr-1.5" />{busy ? 'Building…' : 'Download report card'}
        </Button>
      </div>

      {child && <ResultDetails studentId={child.id} onRows={setRows} />}
    </div>
  );
}

function ResultDetails({ studentId, onRows }: { studentId: string; onRows: (rows: MarkRow[]) => void }) {
  const [rows, setRows] = useState<MarkRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    supabase
      .from('student_marks')
      .select('marks, is_absent, examinations!inner(term, max_marks, is_published, subjects(name))')
      .eq('student_id', studentId)
      .eq('examinations.is_published', true)
      .then(({ data }) => {
        if (cancelled) return;
        const list = (data ?? []) as any[];
        const mapped: MarkRow[] = list.map((m) => ({
          exam: m.examinations.term.toUpperCase(),
          term: m.examinations.term,
          subject: m.examinations.subjects?.name ?? '',
          marks: m.is_absent ? null : m.marks !== null ? Number(m.marks) : null,
          max: Number(m.examinations.max_marks),
          absent: m.is_absent,
        }));
        setRows(mapped);
        onRows(mapped);
        setLoading(false);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const bySubject = new Map<string, { term: string; pct: number }[]>();
  for (const r of rows) {
    if (r.absent || r.marks === null) continue;
    const arr = bySubject.get(r.subject) ?? [];
    arr.push({ term: r.exam, pct: Math.round((r.marks / r.max) * 100) });
    bySubject.set(r.subject, arr);
  }

  if (loading) return <div className="h-64 rounded-lg bg-slate-100 animate-pulse" />;
  if (!rows.length) {
    return (
      <div className="rounded-lg border bg-white p-10 text-center text-sm text-slate-500">
        No published results yet for this child.
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle className="text-base">Subject performance</CardTitle></CardHeader>
        <CardContent className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...bySubject.entries()].map(([s, v]) => ({
              subject: s,
              ...Object.fromEntries(v.map((x) => [x.term, x.pct])),
            }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="subject" fontSize={10} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis domain={[0, 100]} fontSize={11} />
              <Tooltip formatter={(v) => `${v}%`} />
              {[...new Set(rows.map((r) => r.exam))].map((term, i) => (
                <Bar key={term} dataKey={term} fill={['#2563eb', '#60a5fa', '#93c5fd', '#1d4ed8'][i % 4]} radius={[3, 3, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base">All published marks</CardTitle></CardHeader>
        <CardContent className="max-h-72 overflow-y-auto">
          <div className="space-y-1.5">
            {rows.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 min-h-[44px] text-sm">
                <span className="font-medium">{r.subject}</span>
                <span className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{r.exam}</Badge>
                  <span className="font-semibold">
                    {r.absent ? 'AB' : r.marks !== null ? `${r.marks} / ${r.max}` : '—'}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
