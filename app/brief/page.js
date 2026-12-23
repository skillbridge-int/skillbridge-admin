'use client';
import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import Shell, { useAuth } from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';
import { useClassLabels } from '../../lib/labels';
import { markSeen } from '../../lib/notify';
import { fmtDate } from '../../lib/posts';
import { SCALE, CRITERIA, OUTCOME, NEXT } from '../../lib/reportq';

const ROLES = ['teacher', 'admin'];
const LABEL = {};
Object.values(CRITERIA).flat().forEach(([k, en]) => { if (!LABEL[k]) LABEL[k] = en; });
const CSS = `
.bf .bar{display:inline-flex;gap:3px}.bf .bar i{width:22px;height:8px;border-radius:2px;background:#dbe3ee;display:block}.bf .bar i.on{background:#0a2a5e}
.bf .skill{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:3px 0;border-bottom:1px solid #eef1f6;font-size:13px}
.bf .sc{break-inside:avoid;margin-bottom:12px}
.bf .wm{display:none}
.bf h4{margin:10px 0 2px;font-size:13px}.bf p{margin:2px 0;white-space:pre-wrap}
@media print{.bf .wm{display:flex;position:fixed;inset:0;align-items:center;justify-content:center;pointer-events:none;z-index:999}.bf .wm img{width:125mm;max-width:80%;opacity:.13;-webkit-print-color-adjust:exact;print-color-adjust:exact}.side,.pagehead,.noprint,.tabs{display:none!important}body,.main,main{background:#fff!important;padding:0!important}.bf .card{box-shadow:none;border:1px solid #cfd5dc}}
`;

function StudentCard({ s, finished }) {
  const [more, setMore] = useState(false);
  const r = s.reports[0];
  if (!r) return (
    <div className="card sc"><b>{s.name}</b><p className="muted">{finished ? 'No report has been published for this student yet.' : 'No published report from an earlier course yet.'}</p></div>
  );
  const F = r.facts || {};
  const Report = ({ x, head }) => (
    <>
      {head && <div className="muted" style={{ margin: '8px 0 2px' }}>{x.course} · {fmtDate(x.published_at)}</div>}
      <div className="chips" style={{ margin: '6px 0' }}>
        {x.level && x.template !== 'conversation' && <span className="chip">Level studied <b>{x.level}</b></span>}
        {x.outcome && <span className="chip"><b>{OUTCOME[x.outcome][0]}</b></span>}
        {x.template === 'conversation' && <span className="chip">Conversation course, no level awarded</span>}
        {x.next_step && <span className="chip">Next step: <b>{NEXT[x.next_step][0]}{x.next_step === 'extend' && x.extension_sessions ? ` (${x.extension_sessions} sessions)` : ''}</b></span>}
        {x.facts?.sessions_held != null && <span className="chip">Attended <b>{x.facts.present}/{x.facts.sessions_held}</b></span>}
        {x.facts?.tasks_total != null && <span className="chip">Assignments <b>{x.facts.tasks_submitted}/{x.facts.tasks_total}</b></span>}
      </div>
      {CRITERIA[x.template].map(([k, en]) => {
        const v = x.ratings?.[k] || 0;
        return <div className="skill" key={k}><span>{en}</span><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="bar">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= v ? 'on' : ''} />)}</span><span style={{ width: 92, textAlign: 'right' }}>{SCALE[v - 1]?.[0]}</span></span></div>;
      })}
      {x.strengths && <><h4>Strengths</h4><p dir="auto">{x.strengths}</p></>}
      {x.improve && <><h4>Areas to improve</h4><p dir="auto">{x.improve}</p></>}
      {x.comment && <><h4>Comment</h4><p dir="auto">{x.comment}</p></>}
    </>
  );
  return (
    <div className="card sc">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><b style={{ fontSize: 15 }}>{s.name}</b><span className="muted">{r.current ? 'End-of-course result' : 'Latest report'}: {r.course} · {fmtDate(r.published_at)}</span></div>
      <Report x={r} />
      {s.reports.length > 1 && <p className="noprint"><button type="button" className="small ghost" onClick={() => setMore(!more)}>{more ? 'Hide earlier reports' : `Earlier reports (${s.reports.length - 1})`}</button></p>}
      {more && s.reports.slice(1).map((x) => <div key={x.id} style={{ borderTop: '1px solid #e3e8f0', marginTop: 8 }}><Report x={x} head /></div>)}
    </div>
  );
}

function Inner() {
  const L = useClassLabels();
  const me = useAuth();
  const [classes, setClasses] = useState([]);
  const [cid, setCid] = useState('');
  const [data, setData] = useState(undefined);

  useEffect(() => { supabase.from('classes').select('id,status,share_brief').order('id').then((r) => { const rows = (r.data || []).filter((c) => c.status !== 'cancelled'); setClasses(rows); if (rows.length) setCid((x) => x || rows[0].id); }); }, []);
  // `me` is a new object on every Shell render, so depend only on its id; and mark a class as seen once
  // per visit (marking triggers a Shell refresh, which would otherwise reload this page in a loop).
  const myId = me ? me.id : null;
  const seenRef = useRef({});
  const load = useCallback(async () => {
    if (!cid) return;
    setData(undefined);
    const r = await supabase.rpc('class_brief', { cid });
    setData(r.data || null);
    if (myId && r.data && !seenRef.current[cid]) { seenRef.current[cid] = true; markSeen({ id: myId }, 'brief', [cid]); }
  }, [cid, myId]);
  useEffect(() => { load(); }, [load]);

  const summary = useMemo(() => {
    if (!data) return null;
    const latest = data.students.map((s) => s.reports[0]).filter(Boolean);
    const out = { achieved: 0, partial: 0, not_yet: 0 };
    latest.forEach((r) => { if (r.outcome) out[r.outcome] += 1; });
    const sum = {};
    latest.forEach((r) => Object.entries(r.ratings || {}).forEach(([k, v]) => { (sum[k] = sum[k] || []).push(v); }));
    const avg = Object.entries(sum).filter(([k]) => LABEL[k]).map(([k, a]) => [k, a.reduce((x, y) => x + y, 0) / a.length, a.length]).sort((a, b) => a[1] - b[1]);
    return { total: data.students.length, withReport: latest.length, out, avg };
  }, [data]);

  return (
    <div className="bf">
      <style>{CSS}</style>
      <div className="wm" aria-hidden="true"><img src={`${BASE}/logo-report.png`} alt="" /></div>
      <div className="tabs">{classes.map((c) => <button key={c.id} className={cid === c.id ? 'on' : ''} onClick={() => setCid(c.id)}>{L(c.id)}</button>)}</div>
      {classes.length === 0 && <div className="card muted">No class is assigned to you yet.</div>}
      {data === null && <div className="card muted">The class brief is not available for this class.</div>}
      {data && summary && (
        <>
          <p className="noprint"><button onClick={() => window.print()}>Print or save as PDF</button></p>
          <div className="card sc">
            <h2 style={{ marginTop: 0 }}>{data.class.course}</h2>
            <p className="muted" dir="auto">{data.class.course_ar}</p>
            {data.class.finished && <h4>End-of-course results</h4>}
            <p>{summary.total} students in this class. {summary.withReport} {summary.withReport === 1 ? 'has' : 'have'} a report on file.</p>
            {summary.withReport > 0 && (
              <>
                <div className="chips" style={{ margin: '8px 0' }}>
                  {Object.entries(OUTCOME).map(([k, v]) => summary.out[k] > 0 && <span className="chip" key={k}>{v[0]}: <b>{summary.out[k]}</b></span>)}
                </div>
                <h4>Skills across the class, weakest first</h4>
                {summary.avg.slice(0, 6).map(([k, a, n]) => <div className="skill" key={k}><span>{LABEL[k]}</span><span style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="bar">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= Math.round(a) ? 'on' : ''} />)}</span><span style={{ width: 70, textAlign: 'right' }}>{a.toFixed(1)} / 4</span></span></div>)}
              </>
            )}
          </div>
          {data.students.map((s) => <StudentCard key={s.student_id} s={s} finished={data.class.finished} />)}
        </>
      )}
    </div>
  );
}

export default function Brief() {
  return (
    <Shell title="Class brief" subtitle="Where your students are, from the center's records" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
