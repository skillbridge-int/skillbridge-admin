import { amountWords } from './words';

export const FONTS_HREF = 'https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&family=Carlito:wght@400;700&family=EB+Garamond:wght@400;500;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap';

export const RECEIPT_CSS = `
.rc{width:210mm;height:148mm;margin:0 auto;background-color:#fff;background-image:radial-gradient(#dfe3e8 .55px,transparent .6px);background-size:1.6mm 1.6mm;color:#111;box-sizing:border-box;padding:0 7mm;position:relative;overflow:hidden;font-family:'Carlito','Arimo',sans-serif;border:1px solid #cfd5dc;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.rc *{box-sizing:border-box}
.rc .ar{font-family:'Noto Naskh Arabic','Sakkal Majalla',serif}
.rc .en{font-family:'EB Garamond','Garamond',serif}
.rc .wm{position:absolute;left:0;right:0;top:34mm;display:flex;justify-content:center;pointer-events:none}
.rc .wm img{width:84mm;opacity:.11}
.rc .sw{position:absolute;left:0;top:0;width:210mm;height:21mm}
.rc .logo{position:absolute;left:10mm;top:3.5mm;height:16.5mm;background:#fff;padding:.6mm 1.4mm;border-radius:1mm}
.rc .tt{position:absolute;right:7mm;top:23.5mm;text-align:right;line-height:1.15}
.rc .tt .a{font-size:16px;font-weight:600}.rc .tt .e{font-size:14.5px;letter-spacing:.01em}
.rc .rr{position:absolute;left:46mm;top:23.5mm;line-height:1.2}
.rc .rr .a{font-size:15px;font-weight:600;display:inline-block;margin-inline-start:6mm}.rc .rr .e{font-size:15px;display:inline-block}
.rc .rr .meta{font-size:11px;margin-top:.6mm}.rc .rr .meta b{font-size:12.5px;letter-spacing:.03em}
.rc .ack{position:absolute;left:7mm;right:7mm;top:36.2mm;display:flex;justify-content:space-between;font-size:9px}
.rc .ack .e{font-family:'Arimo',sans-serif;font-weight:700;font-size:8px}.rc .ack .a{font-size:11px}
.rc table{border-collapse:collapse;width:196mm;table-layout:fixed;position:absolute;left:7mm}
.rc td{border:1px solid #1a1a1a;padding:0 2mm;vertical-align:middle;font-size:12.5px;overflow:hidden;white-space:nowrap}
.rc td.g{background:#d1d1d1;text-align:center;font-size:11px;line-height:1.12;padding:0 1mm;white-space:normal}
.rc td.g .a{display:block;font-size:12.5px}.rc td.g .e{display:block;font-size:11.5px}
.rc td.v{background:rgba(255,255,255,.55)}
.rc td.chk{background:rgba(255,255,255,.55);padding:0 1mm}
.rc .ck{display:flex;align-items:center;justify-content:center;gap:1.2mm}.rc .ck .t{display:flex;flex-direction:column;line-height:1.1;text-align:center}
.rc .ck .a{font-size:12.5px}.rc .ck .e{font-size:10px;letter-spacing:.02em}
.rc .cb{display:inline-block;width:4mm;height:4mm;border:1px solid #2c5f9e;flex:none;position:relative;background:#fff}
.rc .cb.on:after{content:'';position:absolute;left:1.1mm;top:-.5mm;width:1.4mm;height:2.8mm;border:solid #1a3aa8;border-width:0 .55mm .55mm 0;transform:rotate(42deg)}
.rc .two{display:flex;justify-content:space-between;align-items:center;width:100%;gap:3mm}
.rc .num{font-size:15px;font-weight:700;letter-spacing:.02em}
.rc .dg{display:flex;gap:.9mm;direction:ltr}.rc .dg i{width:4.3mm;height:5.6mm;border:1px solid #1a1a1a;font-style:normal;text-align:center;line-height:5.4mm;font-size:12px;background:#fff}
.rc .sm{font-size:9px;white-space:normal;line-height:1.25}
.rc td.sigc{padding:0;overflow:visible;position:relative;background:rgba(255,255,255,.55)}.rc td.sigc img{position:absolute;height:13mm;left:50%;transform:translateX(-50%);top:-1.2mm;mix-blend-mode:multiply}
.rc .stampcell{background:rgba(255,255,255,.4);position:relative;padding:0}
.rc .stampcell img{position:absolute;height:25.5mm;width:25.5mm;mix-blend-mode:multiply;top:1mm}
.rc .ft{position:absolute;left:7mm;right:7mm;bottom:4.2mm;border-top:1px solid #9aa0a6;padding-top:1.4mm;display:flex;justify-content:space-between;font-size:8.6px;line-height:1.35}
.rc .ft .l{font-family:'Arimo',sans-serif;font-size:7.8px}.rc .ft .r{text-align:right;font-size:10px;line-height:1.3}
.rc .void{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:90px;font-weight:700;color:rgba(200,30,30,.25);transform:rotate(-18deg);letter-spacing:.1em}
@page{size:A5 landscape;margin:0}
@media print{.side,.pagehead,.noprint{display:none!important}body,.main,main{background:#fff!important;padding:0!important;margin:0!important}.rc{border:none;margin:0}}
`;

const METHOD = { cash: 'cash', bank_transfer: 'transfer', bank: 'transfer', transfer: 'transfer', cheque: 'cheque', check: 'cheque' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 });
const lab = (ar, en) => `<td class="g" ><span class="a ar" dir="rtl">${ar}</span><span class="e en">${en}</span></td>`;

// Swoosh of lines across the top, like the centre's letterhead.
const SWOOSH = `<svg class="sw" viewBox="0 0 210 21" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
 <g fill="none" stroke="#111" stroke-linecap="round">
  <path d="M0 4.2 C70 3 140 4.8 210 3.6" stroke-width=".55"/>
  <path d="M0 6.4 C70 5.2 140 7 210 5.4" stroke-width=".25"/>
  <path d="M0 8.4 C70 7.4 140 9.2 210 7.4" stroke-width=".7"/>
  <path d="M0 10.6 C70 9.6 140 11.2 210 9.2" stroke-width=".3"/>
  <path d="M0 12.4 C70 11.6 140 13.2 210 11.2" stroke-width=".9"/>
  <path d="M0 14.6 C70 13.8 140 15.2 210 13.2" stroke-width=".35"/>
  <path d="M0 16.6 C70 16 140 17.2 210 15.4" stroke-width=".6"/>
  <path d="M0 18.6 C70 18.2 140 19 210 17.6" stroke-width=".25"/>
 </g></svg>`;

export function receiptHtml(r, cur, base, sig) {
  const w = amountWords(r.amount_paid, cur);
  const mk = METHOD[r.method] || 'other';
  const foreign = r.currency !== 'LYD';
  const phone = String(r.payer_phone || '').replace(/[^\d+]/g, '').slice(0, 18);
  const date = r.paid_on ? new Date(r.paid_on + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const box = (k, ar, en) => `<td class="chk"><div class="ck"><span class="cb ${mk === k ? 'on' : ''}"></span><span class="t"><span class="a ar" dir="rtl">${ar}</span><span class="e en">${en}</span></span></div></td>`;
  const phoneBoxes = phone.split('').map((c) => `<i>${esc(c)}</i>`).join('') || '<i></i>';
  const rate = foreign && r.rate && r.amount_lyd != null
    ? `<div class="sm" style="position:absolute;left:7mm;top:90.2mm;width:196mm;text-align:center">Exchange rate: 1 ${esc(r.currency)} = ${fmt(r.rate)} LYD · credited to the student account: <b>${fmt(r.amount_lyd)} LYD</b> · <span class="ar" dir="rtl">سعر الصرف ${fmt(r.rate)} دينار، والمبلغ المقيّد ${fmt(r.amount_lyd)} دينار ليبي</span></div>` : '';
  const arch = r.series === 'archive'
    ? `<div class="sm" style="position:absolute;left:7mm;top:90.2mm;width:196mm;text-align:center">Re-issued from the cashbook record · <span class="ar" dir="rtl">إعادة إصدار من سجل الصندوق</span></div>` : '';
  return `
<div class="rc">
  <div class="wm"><img src="${base}/logo-report.png" alt=""></div>
  ${r.status === 'void' ? '<div class="void">VOID</div>' : ''}
  ${SWOOSH}
  <img class="logo" src="${base}/logo-report.png" alt="SkillBridge International">
  <div class="rr"><span class="a ar" dir="rtl">إيصال قبض</span><span class="e en">Receipt</span>
    <div class="meta">No. · الرقم <b>${esc(r.receipt_no)}</b> &nbsp;·&nbsp; ${esc(date)}</div></div>
  <div class="tt"><div class="a ar" dir="rtl">مركز سكيلبريدج الدولي لتنمية المهارات</div><div class="e en">SkillBridge International Center</div></div>
  <div class="ack"><span class="e">The Center acknowledges receipt of the amount stated, in accordance with the following details:</span><span class="a ar" dir="rtl">يُقرّ المركز باستلام القيمة المدوّنة وفقاً للبيانات التالية:</span></div>

  <table style="top:42mm"><colgroup><col style="width:20mm"><col style="width:20mm"><col style="width:20mm"><col style="width:20mm"><col style="width:20mm"><col style="width:36mm"><col style="width:30mm"><col style="width:30mm"></colgroup>
    <tr style="height:8mm"><td class="v" colspan="7" dir="auto"><b>${esc(r.payer_name)}</b></td>${lab('الاســـــــــم', 'NAME')}</tr>
    <tr style="height:9mm">
      ${box('other', 'أخرى', 'OTHER')}${box('transfer', 'تحويل', 'TRANSFER')}${box('cheque', 'صك', 'CHEQUE')}${box('cash', 'نقدي', 'CASH')}
      ${lab('طريقة الدفع', 'PAYMENT MODE')}
      <td class="v" style="text-align:center"><span class="num">${fmt(r.amount_paid)}&nbsp;${esc(r.currency)}</span></td>
      ${lab('بالأرقام', 'IN NUMBERS')}
      <td class="g" rowspan="2"><span class="a ar" dir="rtl">القيمة</span><span class="e en">AMOUNT</span></td>
    </tr>
    <tr style="height:11.5mm"><td class="v" colspan="6"><div class="sm" style="font-size:10px">${esc(w.en)}<br><span class="ar" dir="rtl" style="display:block;text-align:right;font-size:11.5px">${esc(w.ar)}</span></div></td>${lab('بالحروف', 'IN LETTERS')}</tr>
    <tr style="height:8mm"><td class="v" colspan="7"><div class="dg">${phoneBoxes}</div></td>${lab('رقم الهاتف', 'PHONE NO')}</tr>
    <tr style="height:10mm"><td class="v" colspan="7"><div class="two"><span style="font-size:12.5px" dir="auto"><b>${esc(r.purpose || '')}</b></span><span class="ar" dir="rtl" style="font-size:13px">${esc(r.purpose_ar || '')}</span></div></td>${lab('مقابل القيمة', 'IN EXCHANGE FOR')}</tr>
  </table>
  ${rate}${arch}
  <table style="top:96.5mm"><colgroup><col style="width:70mm"><col style="width:20mm"><col style="width:60mm"><col style="width:46mm"></colgroup>
    <tr style="height:8.3mm"><td class="stampcell" rowspan="3"><img src="${base}/stamp-ar.png" alt="" style="left:7mm;transform:rotate(-5deg)"><img src="${base}/stamp-en.png" alt="" style="left:36mm;transform:rotate(4deg)"></td>
      <td class="g" rowspan="3"><span class="a ar" dir="rtl">الختم</span><span class="e en">STAMP</span></td>
      <td class="v" style="text-align:center;font-size:13px"><b>Abdulrahman</b></td>${lab('المستلم عن المركز', 'RECIPIENT')}</tr>
    <tr style="height:8.3mm"><td class="v" style="text-align:center">${esc(date)}</td>${lab('التاريــخ', 'DATE')}</tr>
    <tr style="height:11mm"><td class="sigc">${sig ? `<img src="${sig}" alt="">` : ''}</td>${lab('التوقيع', 'SIGNATURE')}</tr>
  </table>
  <div class="ft">
    <div class="l"><b>SkillBridge Training and Consulting Company Limited</b><br>Commercial Registration: 05010202549134<br>IBAN No (Jumhouria Bank): LY04002159159201000001885<br>IBAN No (Aman Bank): LY800130010011310023</div>
    <div class="r ar" dir="rtl"><b>شركة جسر المهارة للتدريب والاستشارات</b><br>سجل تجاري: 05010202549134<br>رقم حساب دولي (الجمهورية) آيبان: LY04002159159201000001885<br>رقم حساب مصرفي دولي (الأمان): LY800130010011310023</div>
  </div>
</div>`;
}
