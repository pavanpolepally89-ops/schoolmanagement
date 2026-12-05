'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Save, FileDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { supabase } from '@/lib/supabase';
import type { ClassRow, Examination, Student, Subject } from '@/lib/types';
import { TERM_LABELS, TERMS } from '@/lib/grade-utils';
import { toCsv, downloadCsv } from '@/lib/csv';
import { toast } from 'sonner';

type MarkState = { value: string; absent: boolean; markId?: string };

export default function TeacherMarksPage() {
  const params = useSearchParams();
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classId, setClassId] = useState(params.get('class') ?? '');
  const [subjectId, setSubjectId] = useState(params.get('subject') ?? '');
  const [examId, setExamId] = useState('');
  const [marks, setMarks] = useState<Record<string, MarkState>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: cl }, { data: su }] = await Promise.all([
        supabase.from('classes').select('*').order('grade_level'),
        supabase.from('subjects').select('*').order('name'),
      ]);
      setClasses((cl ?? []) as ClassRow[]);
      setSubjects((su ?? []) as Subject[]);
      if (!classId && cl?.length) setClassId(cl[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!classId || !subjectId) { setExams([]); return; }
    (async () => {
      const { data: ex } = await supabase
        .from('examinations')
        .select('*')
        .eq('class_id', classId)
        .eq('subject_id', subjectId)
        .order('exam_date');
      setExams((ex ?? []) as Examination[]);
      setExamId('');
    })();
  }, [classId, subjectId]);

  const loadMarks = useCallback(async () => {
    if (!examId || !classId) return;
    setLoading(true);
    const { data: st } = await supabase
      .from('students').select('*').eq('class_id', classId).eq('is_active', true).order('full_name');
    const list = (st ?? []) as Student[];
    setStudents(list);

    const { data: mk } = await supabase
      .from('student_marks').select('*').eq('examination_id', examId);
    const markMap = new Map((mk ?? []).map((m) => [m.student_id, m]));
    setMarks(Object.fromEntries(
      list.map((s) => {
        const m = markMap.get(s.id);
        return [s.id, {
          value: m?.marks !== null && m?.marks !== undefined ? String(m.marks) : '',
          absent: m?.is_absent ?? false,
          markId: m?.id,
        }];
      })
    ));
    setLoading(false);
  }, [examId, classId]);

  useEffect(() => { loadMarks(); }, [loadMarks]);

  const exam = exams.find((e) => e.id === examId);
  const maxMarks = exam ? Number(exam.max_marks) : 0;

  const exportCsv = () => {
    if (!exam) return;
    const csv = toCsv(
      ['Admission No.', 'Student', 'Marks', 'Max Marks', 'Result'],
      students.map((s) => {
        const m = marks[s.id];
        return [
          s.admission_number,
          s.full_name,
          m?.absent ? 'AB' : m?.value !== '' && m?.value !== undefined ? m.value : '',
          maxMarks,
          m?.absent ? 'AB' : m?.value !== '' && m?.value !== undefined
            ? (Number(m.value) / maxMarks) * 100 >= 35 ? 'Pass' : 'Fail'
          : '',
        ];
      })
    );
    downloadCsv(`marks-${exam.term}-${exam.id.slice(0, 8)}.csv`, csv);
  };

  const setValue = (sid: string, value: string) => {
    const num = value === '' ? '' : String(Math.min(Math.max(Number(value) || 0, 0), maxMarks));
    setMarks((m) => ({ ...m, [sid]: { ...m[sid], value: num } }));
  };

  const toggleAbsent = (sid: string) => {
    setMarks((m) => ({ ...m, [sid]: { ...m[sid], absent: !m[sid].absent, value: '' } }));
  };

  const save = async (publish?: boolean) => {
    if (!exam) return;
    setSaving(true);
    try {
      const rows = students
        .filter((s) => marks[s.id] && (marks[s.id].value !== '' || marks[s.id].absent))
        .map((s) => ({
          examination_id: examId,
          student_id: s.id,
          marks: marks[s.id].absent ? null : Number(marks[s.id].value),
          is_absent: marks[s.id].absent,
          school_id: exam.school_id,
        }));
      if (!rows.length) { toast.error('Enter marks for at least one student.'); return; }

      const { error } = await supabase
        .from('student_marks')
        .upsert(rows, { onConflict: 'examination_id,student_id' });
      if (error) { toast.error(error.message); return; }

      if (publish !== undefined) {
        const { error: pubErr } = await supabase
          .from('examinations').update({ is_published: publish }).eq('id', examId);
        if (pubErr) { toast.error(pubErr.message); return; }
      }
      toast.success(publish === true ? 'Marks saved and results published' : publish === false ? 'Marks saved and results unpublished' : 'Marks saved');
      loadMarks();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <label className="text-xs font-medium text-slate-500 block mb-1">Class</label>
          <select className="rounded-md border px-3 py-2 text-sm bg-white" value={classId}
            onChange={(e) => { setClassId(e.target.value); setSubjectId(''); setExamId(''); }}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500 block mb-1">Subject</label>
          <select className="rounded-md border px-3 py-2 text-sm bg-white" value={subjectId}
            onChange={(e) => { setSubjectId(e.target.value); setExamId(''); }}>
            <option value="">Select subject…</option>
            {subjects.filter((s) => s.class_id === classId).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-500 block mb-1">Examination</label>
          <select className="rounded-md border px-3 py-2 text-sm bg-white" value={examId}
            onChange={(e) => setExamId(e.target.value)}>
            <option value="">Select exam…</option>
            {exams.map((e) => (
              <option key={e.id} value={e.id}>
                {TERM_LABELS[e.term]} · max {e.max_marks} {e.is_published ? '· published' : ''}
              </option>
            ))}
          </select>
        </div>
        {exam && <Badge variant="outline">Out of {maxMarks}</Badge>}
        <div className="flex-1" />
        {exam && (
          <div className="flex flex-wrap gap-1.5">
            <Button variant="outline" className="h-10 min-h-[44px]" onClick={exportCsv} disabled={!students.length}>
              <FileDown className="h-4 w-4 mr-1.5" />Export CSV
            </Button>
            <Button variant="outline" className="h-10 min-h-[44px]" onClick={() => save(false)} disabled={saving}>Save & unpublish</Button>
            <Button variant="outline" className="h-10 min-h-[44px]" onClick={() => save(true)} disabled={saving}>Save & publish</Button>
            <Button className="h-10 min-h-[44px]" onClick={() => save()} disabled={saving}>
              <Save className="h-4 w-4 mr-1.5" />{saving ? 'Saving…' : 'Save marks'}
            </Button>
          </div>
        )}
      </div>

      {exam && (
        <div className="rounded-lg border bg-white overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admission no.</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Marks (out of {maxMarks})</TableHead>
                <TableHead>Absent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-slate-500">Loading…</TableCell></TableRow>
              ) : students.length ? students.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="sticky left-0 bg-white font-mono text-xs">{s.admission_number}</TableCell>
                  <TableCell className="sticky left-[88px] bg-white font-medium">{s.full_name}</TableCell>
                  <TableCell className="w-36">
                    {marks[s.id]?.absent ? (
                      <span className="inline-flex h-[44px] items-center rounded-md bg-slate-100 px-3 text-sm font-bold text-slate-600">AB</span>
                    ) : (
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={maxMarks}
                        className="h-[44px] min-h-[44px] text-base"
                        disabled={marks[s.id]?.absent}
                        value={marks[s.id]?.value ?? ''}
                        onChange={(e) => setValue(s.id, e.target.value)}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <label className="inline-flex min-h-[44px] items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="h-5 w-5"
                        checked={marks[s.id]?.absent ?? false}
                        onChange={() => toggleAbsent(s.id)}
                      />
                      AB
                    </label>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow><TableCell colSpan={4} className="text-center py-10 text-slate-500">No students in this class.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {!exam && (
        <div className="rounded-lg border bg-white p-10 text-center text-sm text-slate-500">
          Select a class, subject and examination to enter marks.
        </div>
      )}
    </div>
  );
}
