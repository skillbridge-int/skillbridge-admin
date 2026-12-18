'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Shell, { Msg } from '../../components/Shell';
import { supabase, money } from '../../lib/supabase';

const ROLES = ['admin', 'accountant'];

function Currencies() {
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ code: '', name_en: '', name_ar: '' });
  const [msg, setMsg] = useState(null);
  const load = useCallback(async () => { const r = await supabase.from('currencies').select('*').order('sort').order('code'); setRows(r.data || []); }, []);
  useEffect(() => { load(); }, [load]);
  const add = async (e) => {
    e.preventDefault(); setMsg(null);
    const { error } = await supabase.from('currencies').insert({ code: f.code.trim().toUpperCase(), name_en: f.name_en.trim(), name_ar: f.name_ar.trim(), sort: 50 });
    if (error) return setMsg({ type: 'err', text: error.message });
    setF({ code: '', name_en: '', name_ar: '' }); load();
  };
  const toggle = async (c) => { await supabase.from('currencies').update({ active: !c.active }).eq('code', c.code); load(); };
  return (
    <>
      <Msg msg={msg} />
      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Currencies accepted</h2>
        <div className="scroll"><table><thead><tr><th>Code</th><th>English name</th><th>Arabic name</th><th>In the payment form</th><th /></tr></thead>
          <tbody>{rows.map((c) => <tr key={c.code}><td><b>{c.code}</b></td><td>{c.name_en}</td><td dir="rtl">{c.name_ar}</td><td>{c.active ? 'Yes' : 'Hidden'}</td><td>{c.code !== 'LYD' && <button className="small ghost" onClick={() => toggle(c)}>{c.active ? 'Hide' : 'Show'}</button>}</td></tr>)}</tbody></table></div>
      </div>
      <form className="card" onSubmit={add}>
        <h2>Add a currency</h2>
        <div className="fields">
          <label>Code (3 letters, e.g. EGP)<input required maxLength={4} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} /></label>
          <label>English name<input required value={f.name_en} onChange={(e) => setF({ ...f, name_en: e.target.value })} /></label>
          <label>Arabic name<input required dir="rtl" value={f.name_ar} onChange={(e) => setF({ ...f, name_ar: e.target.value })} /></label>
        </div>
        <button style={{ marginTop: 8 }}>Add</button>
      </form>
    </>
  );
}

function List() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [ser, setSer] = useState('all');
  const load = useCallback(async () => { const r = await supabase.from('receipts').select('*').order('paid_on', { ascending: false }).order('id', { ascending: false }); setRows(r.data || []); }, []);
  useEffect(() => { load(); }, [load]);
  const shown = useMemo(() => rows.filter((r) => (ser === 'all' || r.series === ser) && (!q || (r.payer_name + ' ' + r.receipt_no + ' ' + (r.purpose || '')).toLowerCase().includes(q.toLowerCase()))), [rows, q, ser]);
  const toggleVoid = async (r) => {
    if (!confirm(r.status === 'void' ? 'Restore this receipt?' : 'Cancel (void) this receipt? It stays in the list marked VOID.')) return;
    await supabase.from('receipts').update({ status: r.status === 'void' ? 'issued' : 'void' }).eq('id', r.id); load();
  };
  return (
    <div className="card">
      <div className="fields" style={{ marginBottom: 10 }}>
        <label>Search<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, number or course" /></label>
        <label>Series<select value={ser} onChange={(e) => setSer(e.target.value)}><option value="all">All</option><option value="new">New receipts</option><option value="archive">Old receipts (archive)</option></select></label>
      </div>
      <div className="scroll"><table>
        <thead><tr><th>No.</th><th>Date</th><th>Received from</th><th>For</th><th className="right">Amount</th><th>Method</th><th /></tr></thead>
        <tbody>{shown.length === 0 && <tr><td colSpan="7" className="muted">No receipts yet.</td></tr>}
          {shown.map((r) => (
            <tr key={r.id} style={r.status === 'void' ? { opacity: 0.5 } : undefined}>
              <td>{r.receipt_no}{r.status === 'void' && <span className="pill unpaid" style={{ marginInlineStart: 6 }}>void</span>}</td>
              <td>{r.paid_on || '—'}</td><td>{r.payer_name}</td><td>{r.purpose || '—'}</td>
              <td className="right">{money(r.amount_paid)} {r.currency}</td><td>{r.method}</td>
              <td style={{ display: 'flex', gap: 6 }}><Link href={`/receipt/?id=${r.id}`}><button className="small">Open</button></Link><button className="small ghost" onClick={() => toggleVoid(r)}>{r.status === 'void' ? 'Restore' : 'Void'}</button></td>
            </tr>))}</tbody>
      </table></div>
    </div>
  );
}

function Inner() {
  const [tab, setTab] = useState('list');
  return (
    <>
      <div className="tabs"><button className={tab === 'list' ? 'on' : ''} onClick={() => setTab('list')}>Receipts</button><button className={tab === 'cur' ? 'on' : ''} onClick={() => setTab('cur')}>Currencies</button></div>
      {tab === 'list' ? <List /> : <Currencies />}
    </>
  );
}

export default function Receipts() {
  return (
    <Shell title="Receipts" subtitle="Every receipt issued, old and new" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
