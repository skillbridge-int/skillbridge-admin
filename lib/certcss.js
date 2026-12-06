// Certificate design: "Light Dots" (white, light blue dotted pattern, thin blue frame, gold seal)
const N = 40, pts = [];
for (let i = 0; i < N * 2; i++) {
  const a = (Math.PI * i) / N, r = i % 2 ? 46 : 50;
  pts.push(`${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`);
}
const SERRATED = `polygon(${pts.join(',')})`;

export const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Cinzel:wght@600;700&family=Montserrat:wght@400;600;700&display=swap';

export const CERT_CSS = `
.cert{box-sizing:border-box;width:297mm;height:210mm;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;text-align:center;box-shadow:0 2px 18px rgba(0,0,0,.2);
 background-color:#efe5cf;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .36  0 0 0 0 .2  0 0 0 .55 -.12'/></filter><rect width='400' height='400' filter='url(%23n)'/></svg>"),radial-gradient(ellipse 75% 80% at 50% 48%,rgba(255,250,236,.85) 40%,rgba(205,184,140,.55) 100%);background-size:90mm 90mm,100% 100%;
 color:#0d2d5b;padding-top:12mm;font-family:'Montserrat','Cairo',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cert *{box-sizing:border-box;margin:0;padding:0}
.cert:before{content:"";position:absolute;inset:7mm;border:.55mm dotted #9a7a3a}
.cert .ar{direction:rtl}.cert img{display:block}
.cert .head img{height:27mm;width:auto}
.cert h1{font-family:'Montserrat',sans-serif;font-weight:700;font-size:25pt;margin-top:9mm;color:#1a3a6e}
.cert .t2{font-family:'Cairo',sans-serif;font-weight:600;font-size:16pt;color:#9a6f1c}
.cert .mid,.cert .done{font-size:9.5pt;color:#6b5d44;margin-top:5mm}
.cert .mid span,.cert .done span{font-family:'Cairo',sans-serif;font-size:11pt;margin-inline-start:2mm}
.cert .name{color:#1a3a6e;font-weight:700;font-size:27pt;margin-top:3mm;line-height:1.25;max-width:230mm}
.cert .line{width:120mm;border-top:.4mm solid #b08d3e;margin-top:1.5mm}
.cert .done{margin-top:4mm}
.cert .course{font-weight:600;font-size:15pt;margin-top:2mm}
.cert .coursear{font-family:'Cairo',sans-serif;font-weight:600;font-size:12.5pt;color:#9a6f1c}
.cert .facts{font-size:9pt;color:#6b5d44;margin-top:3mm}.cert .facts b{color:#1a2f55;font-weight:600}
.cert .sign{position:absolute;left:30mm;right:30mm;bottom:35mm;display:flex;justify-content:space-between;align-items:flex-end}
.cert .s{width:68mm}.cert .ln{border-top:.25mm solid #1a2f55;padding-top:1.5mm}
.cert .s b{display:block;font-weight:600;font-size:10.5pt}
.cert .s i{display:block;font-style:normal;font-size:7.5pt;color:#6b5d44;margin-top:.5mm}.cert .s i span{font-family:'Cairo',sans-serif;font-size:9pt}
.cert .qr{position:absolute;width:17mm;height:17mm;left:20mm;bottom:12mm}.cert .qr svg{width:100%;height:100%;display:block}
.cert .ver{position:absolute;left:41mm;bottom:12mm;text-align:left;font-size:6pt;color:#6b5d44;line-height:1.5}
.cert .ver span{font-family:'Montserrat','Cairo',sans-serif}
.cert .ver b{display:block;font-size:8.5pt;color:#1a2f55;font-weight:600;letter-spacing:.05em}
/* gold seal */
.cert .seal{position:relative;width:27mm;height:27mm;filter:drop-shadow(0 .4mm .5mm rgba(90,60,10,.45))}
.cert .seal .disc{position:absolute;inset:0;clip-path:${SERRATED};background:radial-gradient(circle at 32% 28%,#fbeab0 0%,#e2c068 28%,#c59a3e 58%,#8e6416 100%)}
.cert .seal .ring{position:absolute;inset:3.2mm;border-radius:50%;border:.45mm solid rgba(110,72,12,.75);box-shadow:inset 0 0 0 .5mm rgba(255,238,170,.55),0 0 0 .3mm rgba(255,238,170,.5)}
.cert .seal .sb{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Cinzel','Montserrat',serif;font-weight:700;font-size:17pt;letter-spacing:.02em;color:#6f4a0c;text-shadow:0 .25mm 0 rgba(255,240,180,.85),0 -.15mm 0 rgba(70,42,4,.55)}
@media screen{.certzoom{zoom:.5}}
.certwrap{overflow:auto;padding:8px 0}
@media print{
  @page{size:297mm 210mm;margin:0}
  html,body{background:#fff!important}
  .side,.pagehead,.noprint{display:none!important}
  .layout{display:block!important}.main{padding:0!important;margin:0!important;max-width:none!important}
  .certwrap{padding:0;overflow:visible}.cert{box-shadow:none}
}`;
