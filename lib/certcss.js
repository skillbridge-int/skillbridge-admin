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
 background-color:#fff;background-image:radial-gradient(ellipse 56% 60% at 50% 50%,#fff 52%,rgba(255,255,255,0) 100%),radial-gradient(rgba(30,149,233,.4) 1.2px,transparent 1.3px);background-size:100% 100%,5mm 5mm;
 color:#0d2d5b;padding-top:12mm;font-family:'Montserrat','Cairo',sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cert *{box-sizing:border-box;margin:0;padding:0}
.cert:before{content:"";position:absolute;inset:7mm;border:.4mm solid #1e95e9}
.cert:after{content:"";position:absolute;inset:9.4mm;border:.15mm solid #9fd1f5}
.cert .ar{direction:rtl}.cert img{display:block}
.cert .head img{height:24.7mm;width:auto;border-radius:1.8mm}
.cert h1{font-family:'Montserrat',sans-serif;font-weight:700;font-size:25pt;margin-top:9mm;color:#134388}
.cert .t2{font-family:'Cairo',sans-serif;font-weight:600;font-size:16pt;color:#1e95e9}
.cert .mid,.cert .done{font-size:9.5pt;color:#5b6b86;margin-top:5mm}
.cert .mid span,.cert .done span{font-family:'Cairo',sans-serif;font-size:11pt;margin-inline-start:2mm}
.cert .name{color:#134388;font-weight:700;font-size:27pt;margin-top:3mm;line-height:1.25;max-width:230mm}
.cert .line{width:120mm;border-top:.4mm solid #1e95e9;margin-top:1.5mm}
.cert .done{margin-top:4mm}
.cert .course{font-weight:600;font-size:15pt;margin-top:2mm}
.cert .coursear{font-family:'Cairo',sans-serif;font-weight:600;font-size:12.5pt;color:#1e95e9}
.cert .facts{font-size:9pt;color:#5b6b86;margin-top:3mm}.cert .facts b{color:#0d2d5b;font-weight:600}
.cert .sign{position:absolute;left:30mm;right:30mm;bottom:35mm;display:flex;justify-content:space-between;align-items:flex-end}
.cert .s{width:68mm}.cert .ln{border-top:.25mm solid #0d2d5b;padding-top:1.5mm}
.cert .s b{display:block;font-weight:600;font-size:10.5pt}
.cert .s i{display:block;font-style:normal;font-size:7.5pt;color:#5b6b86;margin-top:.5mm}.cert .s i span{font-family:'Cairo',sans-serif;font-size:9pt}
.cert .qr{position:absolute;width:17mm;height:17mm;left:20mm;bottom:12mm}.cert .qr svg{width:100%;height:100%;display:block}
.cert .ver{position:absolute;left:41mm;bottom:12mm;text-align:left;font-size:6pt;color:#5b6b86;line-height:1.5}
.cert .ver span{font-family:'Montserrat','Cairo',sans-serif}
.cert .ver b{display:block;font-size:8.5pt;color:#0d2d5b;font-weight:600;letter-spacing:.05em}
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
