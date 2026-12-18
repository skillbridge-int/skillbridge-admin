// Amount in words, English and Arabic (whole units; the fraction is written as n/100).
const EN1 = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function en999(n) {
  const out = [];
  if (n >= 100) { out.push(EN1[Math.floor(n / 100)] + ' hundred'); n %= 100; }
  if (n >= 20) { out.push(EN10[Math.floor(n / 10)] + (n % 10 ? '-' + EN1[n % 10] : '')); } else if (n) out.push(EN1[n]);
  return out.join(' and ');
}
export function enWords(num) {
  let n = Math.floor(num);
  if (n === 0) return 'zero';
  const parts = [];
  for (const [v, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) {
    if (n >= v) { parts.push(en999(Math.floor(n / v)) + ' ' + name); n %= v; }
  }
  if (n) parts.push((parts.length && n < 100 ? 'and ' : '') + en999(n));
  return parts.join(' ');
}

const A1 = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const A10 = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AH = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
function ar999(n) {
  const p = [];
  const h = Math.floor(n / 100), r = n % 100;
  if (h) p.push(AH[h]);
  if (r) {
    if (r < 20) p.push(A1[r]);
    else { const o = r % 10, t = Math.floor(r / 10); p.push(o ? A1[o] + ' و' + A10[t] : A10[t]); }
  }
  return p.join(' و');
}
function arScale(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return ar999(n) + ' ' + few;
  return ar999(n) + ' ' + many;
}
export function arWords(num) {
  let n = Math.floor(num);
  if (n === 0) return 'صفر';
  const parts = [];
  if (n >= 1e9) { parts.push(arScale(Math.floor(n / 1e9), 'مليار', 'ملياران', 'مليارات', 'مليار')); n %= 1e9; }
  if (n >= 1e6) { parts.push(arScale(Math.floor(n / 1e6), 'مليون', 'مليونان', 'ملايين', 'مليون')); n %= 1e6; }
  if (n >= 1e3) { parts.push(arScale(Math.floor(n / 1e3), 'ألف', 'ألفان', 'آلاف', 'ألف')); n %= 1e3; }
  if (n) parts.push(ar999(n));
  return parts.join(' و');
}
const CUR_AR = { LYD: ['دينار ليبي', 'دنانير ليبية'], USD: ['دولار أمريكي', 'دولارات أمريكية'], EUR: ['يورو', 'يورو'] };
export function amountWords(amount, cur) {
  const a = Number(amount) || 0, whole = Math.floor(a), frac = Math.round((a - whole) * 100);
  const en = `${enWords(whole)}${frac ? ` & ${String(frac).padStart(2, '0')}/100` : ''} ${cur.code}${/^(?:[A-Z]{3,4})$/.test(cur.code) && cur.name_en ? ` (${cur.name_en})` : ''} only`;
  const names = CUR_AR[cur.code] || [cur.name_ar, cur.name_ar];
  const ar = `فقط ${arWords(whole)}${frac ? ` و${String(frac).padStart(2, '0')}/100` : ''} ${whole >= 3 && whole <= 10 ? names[1] : names[0]} لا غير`;
  return { en: en.charAt(0).toUpperCase() + en.slice(1), ar };
}
