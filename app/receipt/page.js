'use client';
import { useEffect, useState } from 'react';
import Shell from '../../components/Shell';
import { supabase, BASE } from '../../lib/supabase';
import { RECEIPT_CSS, FONTS_HREF, receiptHtml } from '../../lib/receipthtml';

const ROLES = ['admin', 'accountant'];
function Inner() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    const l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = FONTS_HREF;
    document.head.appendChild(l);
    (async () => {
      const id = new URLSearchParams(window.location.search).get('id');
      if (!id) return setErr('Open a receipt from the Receipts list.');
      const r = await supabase.from('receipts').select('*').eq('id', id).maybeSingle();
      if (!r.data) return setErr('Receipt not found.');
      const c = await supabase.from('currencies').select('*').eq('code', r.data.currency).maybeSingle();
      const sg = await supabase.from('private_assets').select('data_url').eq('key', 'signature').maybeSingle();
      setD({ sig: sg.data?.data_url || '', r: r.data, cur: c.data || { code: r.data.currency, name_en: '', name_ar: r.data.currency } });
    })().catch((e) => setErr(e.message));
  }, []);
  if (err) return <div className="card"><p>{err}</p></div>;
  if (!d) return <div className="card muted">Preparing the receipt…</div>;
  const { r, cur, sig } = d;
  return (
    <>
      <style>{RECEIPT_CSS}</style>
      <p className="noprint"><button onClick={() => window.print()}>Print or save as PDF</button> <span className="muted">Paper size A5, landscape, margins none, and tick “Background graphics”.</span></p>
      <div dangerouslySetInnerHTML={{ __html: receiptHtml(r, cur, BASE, sig) }} />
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
