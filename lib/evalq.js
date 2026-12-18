// End-of-course evaluation: questions in English and Arabic.
export const TEACHER_Q = [
  ['t1', 'The teacher explains clearly and in a way I can follow.', 'شرح المعلم واضح وسهل الفهم.'],
  ['t2', 'The teacher starts and ends sessions on time.', 'يلتزم المعلم بمواعيد الحصص.'],
  ['t3', 'The teacher encourages participation and questions.', 'يشجّع المعلم الطلاب على المشاركة والأسئلة.'],
  ['t4', 'The teacher gives homework and tasks regularly.', 'يعطي المعلم واجبات ومهام للطلاب بشكل منتظم.'],
  ['t5', 'The teacher treats students with respect and patience.', 'يعامل المعلم الطلاب باحترام وصبر.'],
];
export const COURSE_Q = [
  ['c1', 'The course content suited my level.', 'محتوى الدورة ناسب مستواي.'],
  ['c2', 'I learned what I expected to learn.', 'تعلمت من الدورة ما كنت أتوقعه.'],
];
export const CENTER_Q = [
  ['m1', 'Registration and payment were easy.', 'التسجيل والدفع كانا سهلين.'],
  ['m2', 'The schedule was clear.', 'جدول الحصص ومواعيدها كانا واضحين.'],
  ['m3', 'The center responds to my questions quickly.', 'المركز يردّ على استفساراتي بسرعة.'],
  ['m4', 'The online platform is easy to use.', 'منصة النظام (الواجبات والملاحظات) سهلة الاستخدام.'],
  ['m5', 'The price was fair for the value I received.', 'السعر مناسب لقيمة ما تلقيته.'],
];
export const ALL_Q = [...TEACHER_Q, ...COURSE_Q, ...CENTER_Q];
export const SCALE = {
  en: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
  ar: ['لا أوافق بشدة', 'لا أوافق', 'محايد', 'أوافق', 'أوافق بشدة'],
};
export const REC = { yes: ['Yes', 'نعم'], maybe: ['Maybe', 'ربما'], no: ['No', 'لا'] };
export const qText = (q, lang) => (lang === 'ar' ? q[2] : q[1]);
