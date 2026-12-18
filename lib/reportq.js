// End-of-course student report: criteria follow the usual practice of language and professional
// training institutions (skills described on a four-step scale, CEFR level for languages).
export const SCALE = [['Needs support', 'يحتاج إلى دعم'], ['Developing', 'في تطور'], ['Good', 'جيد'], ['Excellent', 'ممتاز']];
const COMMON = [['par', 'Participation in class', 'المشاركة في الحصص'], ['hom', 'Homework and effort', 'الواجبات والجهد'], ['prg', 'Progress during the course', 'التقدم خلال الدورة']];
export const CRITERIA = {
  language: [
    ['spk', 'Speaking and interaction', 'التحدث والتفاعل'], ['lis', 'Listening', 'الاستماع'], ['rea', 'Reading', 'القراءة'],
    ['wri', 'Writing', 'الكتابة'], ['gra', 'Grammar and accuracy', 'القواعد والدقة'], ['voc', 'Vocabulary', 'المفردات'], ...COMMON,
  ],
  general: [
    ['und', 'Understanding of the content', 'فهم المحتوى'], ['app', 'Applying concepts', 'تطبيق المفاهيم'],
    ['com', 'Communication and discussion', 'التواصل والنقاش'], ...COMMON,
  ],
};
export const TEMPLATES = { language: ['Language course', 'دورة لغة'], general: ['Other course', 'دورة أخرى'] };
export const LEVELS = ['Below A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const NEXT = {
  continue: ['Continue to the next level', 'المتابعة إلى المستوى التالي'],
  practice: ['Practise and consolidate first', 'المراجعة والتثبيت قبل المتابعة'],
  repeat: ['Repeat this level', 'إعادة هذا المستوى'],
  done: ['Course completed, no further step needed', 'اكتملت الدورة ولا خطوة تالية'],
};
export const templateFor = (name) => (/english|italian|french|german|spanish|arabic|language|لغة|انجليزية|إنجليزية|ايطالية|إيطالية|فرنسية/i.test(name || '') ? 'language' : 'general');
export const isFinished = (cls) => cls && (cls.status === 'completed' || (cls.total && cls.held >= cls.total));
