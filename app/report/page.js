'use client';
import { useEffect, useState } from 'react';
import Shell from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { FONTS_URL } from '../../lib/certcss';
import { SCALE, CRITERIA, NEXT, OUTCOME } from '../../lib/reportq';

const ROLES = ['admin', 'coordinator', 'teacher', 'parent'];
const CSS = `
.rp{position:relative;overflow:hidden;width:210mm;min-height:297mm;margin:0 auto;background:#fff;color:#1b2b44;padding:16mm 15mm;box-sizing:border-box;font-family:'Arimo','Cairo',sans-serif;border:1px solid #dfe5ee}
.rp h1{margin:0;font-family:'Libre Caslon Text',serif;font-size:24px;color:#0a2a5e}
.rp .ar{font-family:'Cairo',sans-serif}
.rp .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0a2a5e;padding-bottom:10px;margin-bottom:14px}
.rp .brand{font-weight:700;color:#0a2a5e}
.rp .meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px;margin:10px 0 14px;font-size:13px}
.rp .meta b{display:block;font-size:11px;color:#6b7a90;font-weight:600}
.rp .facts{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px}
.rp .facts span{background:#eef3fa;border-radius:6px;padding:4px 10px;font-size:12px}
.rp table{width:100%;border-collapse:collapse;font-size:13px}
.rp td{padding:6px 4px;border-bottom:1px solid #e6ebf2;vertical-align:middle}
.rp .bar{display:flex;gap:3px;justify-content:flex-end}.rp .bar i{width:26px;height:9px;border-radius:2px;background:#dbe3ee;display:block}
.rp .bar i.on{background:#0a2a5e}
.rp .wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}.wm img{width:120mm;opacity:.15}.rp>*:not(.wm){position:relative;z-index:1}
.lv{font-size:22px;font-weight:700;color:#0a2a5e;font-family:'Libre Caslon Text',serif}
.rp h3{font-size:13px;margin:14px 0 3px;color:#0a2a5e}
.rp p{margin:2px 0;white-space:pre-wrap;font-size:13px;line-height:1.5}
.rp .sig{margin-top:22px;display:flex;justify-content:space-between;font-size:12px}.rp .sig div{border-top:1px solid #1b2b44;padding-top:4px;min-width:55mm;text-align:center}
@page{size:A4;margin:0}
@media print{.wm img{opacity:.15;-webkit-print-color-adjust:exact;print-color-adjust:exact}.side,.pagehead,.noprint{display:none!important}body,.main,main{background:#fff!important;padding:0!important;margin:0!important}.rp{border:none;margin:0}}
`;

function Inner() {
  const L = useClassLabels();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS_URL; document.head.appendChild(l);
    (async () => {
      const id = new URLSearchParams(window.location.search).get('id');
      if (!id) return setErr('Open this page from the report list.');
      const r = await supabase.from('student_reports').select('*').eq('id', id).maybeSingle();
      if (!r.data) return setErr('This report is not available.');
      if (r.data.status !== 'published') return setErr('This report is still a draft.');
      const s = await supabase.from('students').select('name').eq('id', r.data.student_id).maybeSingle();
      setD({ r: r.data, student: s.data?.name || r.data.student_id });
    })().catch((e) => setErr(e.message));
  }, []);
  if (err) return <div className="card"><p>{err}</p></div>;
  if (!d) return <div className="card muted">Preparing the report…</div>;
  const { r, student } = d;
  const F = r.facts || {};
  return (
    <>
      <style>{CSS}</style>
      <p className="noprint"><button onClick={() => window.print()}>Print or save as PDF</button></p>
      <div className="rp">
        <div className="wm"><img src={`${BASE}/logo-report.png`} alt="" /></div>
        <div className="top">
          <div><h1>Student Progress Report</h1><div className="ar" dir="rtl" style={{ fontSize: 17, fontWeight: 700 }}>تقرير تقدم الطالب</div></div>
          <div style={{ textAlign: 'right' }}><div className="brand">SkillBridge International</div><div className="ar brand" dir="rtl">جسر المهارة الدولية</div></div>
        </div>
        <div className="meta">
          <div><b>Student · الطالب</b>{student}</div>
          <div><b>Course · الدورة</b>{L(r.class_id)}</div>
          <div><b>Teacher · المعلم</b>{r.author_name || '—'}</div>
          <div><b>Date · التاريخ</b>{new Date(r.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        {F.sessions_held != null && (
          <div className="facts">
            <span>Attendance · الحضور: <b>{F.present}/{F.sessions_held}</b></span>
            <span>Assignments submitted · الواجبات المسلّمة: <b>{F.tasks_submitted}/{F.tasks_total}</b></span>
            <span>Corrected · المصحّحة: <b>{F.tasks_corrected}</b></span>
          </div>
        )}
        {r.template === 'conversation'
          ? <div style={{ margin: '4px 0 10px', fontSize: 13 }}>Conversation course, no level awarded · <span className="ar" dir="rtl">دورة محادثة، لا يُمنح فيها مستوى</span></div>
          : <div style={{ margin: '4px 0 12px', display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'baseline' }}>
              {r.level_reached && <div><span style={{ fontSize: 12 }}>Level studied · المستوى الدراسي</span><div className="lv">{r.level_reached}</div></div>}
              {r.outcome && <div><span style={{ fontSize: 12 }}>Outcome · النتيجة</span><div style={{ fontWeight: 700, fontSize: 15 }}>{OUTCOME[r.outcome][0]} <span className="ar" dir="rtl">· {OUTCOME[r.outcome][1]}</span></div></div>}
            </div>}
        <table><tbody>
          {CRITERIA[r.template].map((c) => {
            const v = r.ratings[c[0]] || 0;
            return (
              <tr key={c[0]}>
                <td>{c[1]}<br /><span className="ar" dir="rtl" style={{ fontSize: 12, color: '#53627a' }}>{c[2]}</span></td>
                <td style={{ width: 150 }}><div className="bar">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= v ? 'on' : ''} />)}</div></td>
                <td style={{ width: 130, fontSize: 12, textAlign: 'right' }}>{SCALE[v - 1]?.[0]}<br /><span className="ar" dir="rtl">{SCALE[v - 1]?.[1]}</span></td>
              </tr>
            );
          })}
        </tbody></table>
        {r.strengths && <><h3>Strengths · نقاط القوة</h3><p dir="auto">{r.strengths}</p></>}
        {r.improve && <><h3>Areas to improve · ما يحتاج إلى تحسين</h3><p dir="auto">{r.improve}</p></>}
        {r.next_step && <><h3>Recommended next step · الخطوة التالية</h3><p>{NEXT[r.next_step][0]}{r.next_step === 'extend' && r.extension_sessions ? ` (${r.extension_sessions})` : ''}<br /><span className="ar" dir="rtl">{NEXT[r.next_step][1]}</span></p></>}
        {r.comment && <><h3>Teacher's comment · تعليق المعلم</h3><p dir="auto">{r.comment}</p></>}
        <div className="sig"><div>Teacher · المعلم<br />{r.author_name}</div><div>SkillBridge International</div></div>
      </div>
    </>
  );
}

export default function Report() {
  return (
    <Shell title="Progress report" subtitle="" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
