'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell, { Msg } from '../../components/Shell';
import { supabase, money, today, BASE } from '../../lib/supabase';
import Link from 'next/link';
import { useClassLabels } from '../../lib/labels';

const ROLES = ['admin', 'accountant'];

function Inner() {
  const L = useClassLabels();
  const [pays, setPays] = useState([]);
  const [fin, setFin] = useState([]);
  const [names, setNames] = useState({});
  const [msg, setMsg] = useState(null);
  const [f, setF] = useState({ key: '', amount: '', paid_on: today(), method: 'cash', receipt_no: '', notes: '', currency: 'LYD', rate: '' });
  const [curs, setCurs] = useState([{ code: 'LYD', name_en: 'Libyan dinar' }]);
  const [rcp, setRcp] = useState({});

  const load = useCallback(async () => {
    const [p, v, s, cu, rc] = await Promise.all([
      supabase.from('payments').select('*').order('paid_on', { ascending: false, nullsFirst: false }).order('id', { ascending: false }),
      supabase.from('v_enrollment_finance').select('*').order('student_id'),
      supabase.from('students').select('id,name'),
      supabase.from('currencies').select('*').eq('active', true).order('sort').order('code'),
      supabase.from('receipts').select('id,payment_id'),
    ]);
    setCurs(cu.data || []); setRcp(Object.fromEntries((rc.data || []).filter((x) => x.payment_id).map((x) => [x.payment_id, x.id])));
    setPays(p.data || []); setFin(v.data || []);
    setNames(Object.fromEntries((s.data || []).map((x) => [x.id, x.name])));
  }, []);
  useEffect(() => { load(); }, [load]);

  const sel = fin.find((x) => x.student_id + '|' + x.class_id === f.key);

  const submit = async (e) => {
    e.preventDefault(); setMsg(null);
    const [student_id, class_id] = f.key.split('|');
    const foreign = f.currency !== 'LYD';
    const rate = foreign ? Number(f.rate) : 1;
    if (foreign && !(rate > 0)) return setMsg({ type: 'err', text: `Enter the exchange rate: how many LYD is 1 ${f.currency} worth today.` });
    const paid = Number(f.amount);
    const { data, error } = await supabase.from('payments').insert({
      student_id, class_id, amount: Math.round(paid * rate * 100) / 100, amount_paid: paid, currency: f.currency, rate, paid_on: f.paid_on || null, method: f.method,
      receipt_no: f.receipt_no || null, notes: f.notes || null,
    }).select('id').single();
    if (error) return setMsg({ type: 'err', text: error.message });
    const r = await supabase.rpc('issue_receipt', { pid: data.id });
    if (r.error) { setMsg({ type: 'err', text: 'Payment recorded, but the receipt could not be issued: ' + r.error.message }); load(); return; }
    window.location.href = `${BASE}/receipt/?id=${r.data}`;
  };

  return (
    <>
      <Msg msg={msg} />
      <form className="card" onSubmit={submit} style={{ marginBottom: 16 }}>
        <h2>Record a payment</h2>
        <div className="fields">
          <label>Student · class
            <select required value={f.key} onChange={(e) => setF({ ...f, key: e.target.value })}>
              <option value="">—</option>
              {fin.filter((x) => Number(x.net_fee) > 0).map((x) => <option key={x.student_id + x.class_id} value={x.student_id + '|' + x.class_id}>{x.student_id} {names[x.student_id]} · {L(x.class_id)}</option>)}
            </select></label>
          <label>Currency
            <select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{curs.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name_en}</option>)}</select></label>
          <label>Amount paid ({f.currency})<input type="number" step="0.01" min="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></label>
          {f.currency !== 'LYD' && <label>Exchange rate (LYD for 1 {f.currency})<input type="number" step="0.0001" min="0.0001" required value={f.rate} onChange={(e) => setF({ ...f, rate: e.target.value })} /></label>}
          <label>Date<input type="date" value={f.paid_on} onChange={(e) => setF({ ...f, paid_on: e.target.value })} /></label>
          <label>Method
            <select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
              {['cash', 'bank_transfer', 'card', 'other'].map((m) => <option key={m}>{m}</option>)}</select></label>
                    <label>Notes<input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></label>
        </div>
        {f.currency !== 'LYD' && Number(f.amount) > 0 && Number(f.rate) > 0 && <p className="muted">Equals <b>{money(Math.round(Number(f.amount) * Number(f.rate) * 100) / 100)} LYD</b>, which is what is credited to the student's fee.</p>}
        {sel && <p className="muted">Net fee {money(sel.net_fee)} · paid {money(sel.paid)} · balance <b>{money(sel.balance)}</b></p>}
        <button style={{ marginTop: 8 }}>Save payment and open the receipt</button>
      </form>
      <div className="card"><h2>History ({pays.length})</h2>
        <div className="scroll"><table>
          <thead><tr><th>Date</th><th>Student</th><th>Class</th><th className="right">Amount</th><th>Method</th><th>Receipt</th><th>Notes</th></tr></thead>
          <tbody>{pays.map((p) => (
            <tr key={p.id}><td>{p.paid_on || '—'}</td><td>{names[p.student_id]}</td><td>{L(p.class_id)}</td>
              <td className="right">{p.currency && p.currency !== 'LYD' ? <>{money(p.amount_paid)} {p.currency}<div className="muted" style={{ fontSize: 11 }}>= {money(p.amount)} LYD</div></> : money(p.amount)}</td><td>{p.method}</td><td>{rcp[p.id] ? <Link href={`/receipt/?id=${rcp[p.id]}`}><button type="button" className="small">{p.receipt_no || 'Receipt'}</button></Link> : <button type="button" className="small ghost" onClick={async () => { const r = await supabase.rpc('issue_receipt', { pid: p.id }); if (!r.error) window.location.href = `${BASE}/receipt/?id=${r.data}`; }}>Issue receipt</button>}</td><td>{p.notes}</td></tr>))}</tbody>
        </table></div></div>
    </>
  );
}

export default function Payments() {
  return (
    <Shell title="Payments" subtitle="Student fees received" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
