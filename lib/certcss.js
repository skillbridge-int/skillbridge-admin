// Certificate design (A4 portrait): cream paper, gold Chinese-key frame, arched title, SB watermark, gold seal.
// Built on a 794 x 1123 px canvas (A4 at 96 dpi); all positions are in canvas pixels.
export const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:wght@400;700&family=Cairo:wght@400;600;700&family=IBM+Plex+Sans+Arabic:wght@400;600;700&family=Arimo:ital,wght@0,400;0,700;1,400&display=swap';

export const CERT_CSS = `
.cert{width:210mm;height:297mm;position:relative;overflow:hidden;background:#f1eeea;box-shadow:0 2px 18px rgba(0,0,0,.2);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cert .stage{position:absolute;left:0;top:0;width:794px;height:1123px;zoom:.99962;color:#3d3b3a;font-family:'Arimo',Arial,'Cairo',sans-serif}
.cert .stage *{box-sizing:border-box;margin:0;padding:0}
.cert .bg{position:absolute;left:0;top:0;width:794px;height:1123px;display:block}
.cert .ar{direction:rtl;font-family:'Cairo','Arimo',sans-serif;font-weight:600;color:#545454}
.cert .t{position:absolute;text-align:center;white-space:nowrap;line-height:1.4;left:0;width:794px}
.cert .arc{position:absolute;left:0;top:0;width:794px;height:420px;overflow:visible}
.cert .arc text{font-family:'Libre Caslon Text',serif;font-size:62px;letter-spacing:1.5px;fill:#545454;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))}
.cert .oc{top:328px;font-family:'Libre Caslon Text',serif;font-weight:700;font-size:22px;color:#3d3b3a}
.cert .a1{top:374px;font-size:20.7px}
.cert .it{font-style:italic}
.cert .c1{top:447px;font-size:16px}
.cert .a2{top:480px;font-size:18px}
.cert .name{top:517px;font-family:'Libre Caslon Text','Cairo',serif;text-transform:uppercase;color:#3d3b3a;line-height:1.4}
.cert .c2{top:597px;font-size:15px}
.cert .a3{top:629px;font-size:18px}
.cert .course{top:675px;font-weight:700;color:#3d3b3a}
.cert .a4{top:720px;font-size:20.7px}
.cert .facts{top:762px;font-size:13px}
.cert .sg{position:absolute;width:212px;text-align:center;top:877px}
.cert .sg b{display:block;font-size:13px;line-height:1.4;font-weight:700}
.cert .sg i{display:block;font-style:normal;font-size:12px;line-height:1.4;margin-top:4px}
.cert .sg i span{font-family:'Cairo','Arimo',sans-serif;font-weight:400}
.cert .sb{position:absolute;left:338px;top:859px;width:100px;text-align:center;font-family:'Libre Caslon Text',serif;font-weight:700;font-size:36px;line-height:1.2;color:#fff;text-shadow:0 1px 2px rgba(90,60,10,.35)}
.cert .qr{position:absolute;left:107px;top:944px;width:80px;height:80px}.cert .qr svg{width:100%;height:100%;display:block}
.cert .ver{position:absolute;left:199px;top:954px;font-size:11.7px;line-height:1.4;color:#4d4a47;text-align:left}
.cert .ver span{display:block}.cert .ver span em{font-style:normal;font-family:'Cairo','Arimo',sans-serif}
@media screen{.certzoom{zoom:.6}}
@media screen and (max-width:560px){.certzoom{zoom:.41}}
.certwrap{overflow:auto;padding:8px 0}
@media print{
  @page{size:210mm 297mm;margin:0}
  html,body{background:#fff!important}
  .side,.pagehead,.noprint,.main>:not(.certwrap){display:none!important}
  .layout{display:block!important}.main{padding:0!important;margin:0!important;max-width:none!important}
  .certwrap{padding:0;overflow:visible}.cert{box-shadow:none}
}`;
