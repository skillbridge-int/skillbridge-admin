'use client';
import { useEffect, useState } from 'react';
import Shell from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';
import { amountWords } from '../../lib/words';

const ROLES = ['admin', 'accountant'];
const METHOD = { cash: ['Cash', 'نقداً'], bank_transfer: ['Bank transfer', 'تحويل مصرفي'], card: ['Card', 'بطاقة'], other: ['Other', 'أخرى'], bank: ['Bank transfer', 'تحويل مصرفي'], transfer: ['Bank transfer', 'تحويل مصرفي'] };
const CSS = `
.rc{width:210mm;height:148mm;margin:0 auto;background:#fff;color:#14233b;box-sizing:border-box;padding:7mm 9mm 6mm;position:relative;overflow:hidden;font-family:'Arimo','Cairo',sans-serif;border:1px solid #cfd8e5;display:flex;flex-direction:column}
.rc .wm{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}
.rc .wm img{width:78mm;opacity:.07}
.rc>*:not(.wm){position:relative}
.rc .ar{font-family:'Cairo',sans-serif}
.rc .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2.2px solid #0a2a5e;padding-bottom:3mm}
.rc .head img{height:15mm}
.rc h1{margin:0;font-size:19px;letter-spacing:.04em;color:#0a2a5e;font-family:'Libre Caslon Text',serif}
.rc .title{text-align:center;line-height:1.15}
.rc .no{text-align:right;font-size:11px}.rc .no b{display:block;font-size:14px;color:#0a2a5e;letter-spacing:.03em}
.rc .row{display:flex;align-items:center;gap:3mm;margin-top:4.2mm}
.rc .lab{width:34mm;font-size:10px;line-height:1.2;color:#475a78}.rc .lab .ar{display:block;font-size:10px}
.rc .box{flex:1;min-height:7.2mm;border:1.2px solid #14233b;border-radius:1.2mm;padding:1mm 2.5mm;font-size:13px;display:flex;align-items:center}
.rc .digits{display:flex;gap:1.2mm}.rc .digits i{width:5.6mm;height:7.2mm;border:1.2px solid #14233b;border-radius:1mm;font-style:normal;text-align:center;line-height:7.2mm;font-size:13px}
.rc .cur{display:flex;gap:3mm;align-items:center;font-size:11px}.rc .cur span{display:inline-flex;gap:1.2mm;align-items:center}
.rc .cur em{width:4mm;height:4mm;border:1.2px solid #14233b;display:inline-block;border-radius:.6mm;position:relative}
.rc .cur em.on:after{content:'';position:absolute;left:.7mm;top:-.6mm;width:1.5mm;height:3mm;border:solid #0a2a5e;border-width:0 .6mm .6mm 0;transform:rotate(40deg)}
.rc .amt{font-size:21px;font-weight:700;color:#0a2a5e;letter-spacing:.02em}
.rc .words{font-size:11px;line-height:1.5;margin-top:3mm}
.rc .foot{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:4mm}
.rc .stamps{display:flex;gap:3mm;align-items:center}.rc .stamps img{height:31mm;width:31mm;object-fit:contain}
.rc .sig{text-align:center;font-size:10px;min-width:48mm}
.rc .hand{font-family:'Caveat','Segoe Script',cursive;font-size:25px;color:#0a2a5e;line-height:1;transform:rotate(-3deg);display:block;margin-bottom:1mm}
.rc .sig div{border-top:1px solid #14233b;padding-top:1mm}
.rc .small{font-size:9.5px;color:#475a78}
.rc .void{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:90px;font-weight:700;color:rgba(200,30,30,.25);transform:rotate(-18deg);letter-spacing:.1em}
@page{size:A5 landscape;margin:0}
@media print{.side,.pagehead,.noprint{display:none!important}body,.main,main{background:#fff!important;padding:0!important;margin:0!important}.rc{border:none;margin:0}.rc .wm img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;

function Inner() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Cairo:wght@400;600;700&family=Libre+Caslon+Text:wght@400;700&family=Caveat:wght@600&display=swap';
    document.head.appendChild(l);
    (async () => {
      const id = new URLSearchParams(window.location.search).get('id');
      if (!id) return setErr('Open a receipt from the Receipts list.');
      const r = await supabase.from('receipts').select('*').eq('id', id).maybeSingle();
      if (!r.data) return setErr('Receipt not found.');
      const c = await supabase.from('currencies').select('*').eq('code', r.data.currency).maybeSingle();
      setD({ r: r.data, cur: c.data || { code: r.data.currency, name_en: '', name_ar: r.data.currency } });
    })().catch((e) => setErr(e.message));
  }, []);
  if (err) return <div className="card"><p>{err}</p></div>;
  if (!d) return <div className="card muted">Preparing the receipt…</div>;
  const { r, cur } = d;
  const w = amountWords(r.amount_paid, cur);
  const m = METHOD[r.method] || [r.method || '—', r.method || ''];
  const fmt = (v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const foreign = r.currency !== 'LYD';
  const phone = String(r.payer_phone || '').replace(/[^\d+]/g, '');
  const date = r.paid_on ? new Date(r.paid_on + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (
    <>
      <style>{CSS}</style>
      <p className="noprint"><button onClick={() => window.print()}>Print or save as PDF</button> <span className="muted">Choose paper size A5, landscape, no margins.</span></p>
      <div className="rc">
        <div className="wm"><img src={`${BASE}/logo-report.png`} alt="" /></div>
        {r.status === 'void' && <div className="void">VOID</div>}
        <div className="head">
          <img src={`${BASE}/logo-report.png`} alt="SkillBridge International" />
          <div className="title"><h1>PAYMENT RECEIPT</h1><div className="ar" dir="rtl" style={{ fontSize: 16, fontWeight: 700, color: '#0a2a5e' }}>إيصال استلام</div></div>
          <div className="no"><span className="small">No. · الرقم</span><b>{r.receipt_no}</b><span className="small">{date}</span></div>
        </div>
        <div className="row"><div className="lab">Received from<span className="ar" dir="rtl">استلمنا من السيد/ة</span></div><div className="box" dir="auto">{r.payer_name}</div></div>
        <div className="row"><div className="lab">Phone<span className="ar" dir="rtl">رقم الهاتف</span></div>
          <div className="digits" dir="ltr">{(phone || '').split('').map((ch, i) => <i key={i}>{ch}</i>)}{!phone && <i />}</div>
          <div className="lab" style={{ width: 'auto', marginInlineStart: '4mm' }}>Method · الطريقة</div><div className="box" style={{ maxWidth: '62mm', whiteSpace: 'nowrap' }}>{m[0]} · <span className="ar" dir="rtl">&nbsp;{m[1]}</span></div></div>
        <div className="row"><div className="lab">For<span className="ar" dir="rtl">وذلك عن</span></div><div className="box" dir="auto">{r.purpose || '—'}</div></div>
        <div className="row"><div className="lab">Amount paid<span className="ar" dir="rtl">المبلغ المدفوع</span></div>
          <div className="box"><span className="amt">{fmt(r.amount_paid)}&nbsp;{r.currency}</span></div>
          <div className="cur">
            <span><em className={r.currency === 'LYD' ? 'on' : ''} />LYD</span>
            <span><em className={r.currency === 'USD' ? 'on' : ''} />USD</span>
            <span><em className={!['LYD', 'USD'].includes(r.currency) ? 'on' : ''} />{['LYD', 'USD'].includes(r.currency) ? 'Other' : r.currency}</span>
          </div></div>
        <div className="words"><div>{w.en}</div><div className="ar" dir="rtl">{w.ar}</div></div>
        {foreign && r.rate && r.amount_lyd != null && <div className="small" style={{ marginTop: '1.5mm' }}>Exchange rate: 1 {r.currency} = {fmt(r.rate)} LYD · credited to the student account: <b>{fmt(r.amount_lyd)} LYD</b> · <span className="ar" dir="rtl">سعر الصرف {fmt(r.rate)} دينار، والمبلغ المقيّد {fmt(r.amount_lyd)} دينار ليبي</span></div>}
        {r.series === 'archive' && <div className="small" style={{ marginTop: '1mm' }}>Re-issued from the cashbook record of {date}. · <span className="ar" dir="rtl">إعادة إصدار من سجل الصندوق بتاريخ {date}.</span></div>}
        <div className="foot">
          <div className="small">SkillBridge International · +218 92 660 1818</div>
          <div className="stamps"><img src={`${BASE}/stamp-ar.png`} alt="" /><img src={`${BASE}/stamp-en.png`} alt="" /></div>
          <div className="sig"><span className="hand">Abdurrahman</span><div>Received by · المستلم</div></div>
        </div>
      </div>
    </>
  );
}

export default function Receipt() {
  return (
    <Shell title="Receipt" subtitle="" roles={ROLES}>
      <Inner />
    </Shell>
  );
}
