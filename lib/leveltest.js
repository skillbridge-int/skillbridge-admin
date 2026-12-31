// Level test: what a teacher compares with, and what to expect from a student in each skill.
// The questions and their answers are never written here. They stay in the database.
const SLOPE = 1.1;
  function chance(ability, k, options, guess) { var g = (guess == null ? 1 : guess) / options; return g + (1 - g) / (1 + Math.exp(-SLOPE * (ability - k))); }
  /* a student who chooses "I don't know" instead of guessing must not lose by it: the allowance for guessing shrinks */
  function guessing(answers) { var dk = 0, wrong = 0; answers.forEach(function (a) { if (a.dk) dk++; else if (!a.right) wrong++; }); return dk ? 1 - dk / (dk + wrong) : 1; }
  function estimate(answers) {                       // [{k, options, right, dk}]
    var sum = 0, mean = 0, a, i, l, w, g = guessing(answers);
    for (a = 0; a <= 11.61; a += 0.1) {
      l = -Math.pow(a - 5.5, 2) / 32;
      for (i = 0; i < answers.length; i++) l += Math.log(answers[i].right ? chance(a, answers[i].k, answers[i].options, g) : 1 - chance(a, answers[i].k, answers[i].options, g));
      w = Math.exp(l); sum += w; mean += a * w;
    }
    return mean / sum;
  }
export { chance, guessing, estimate };

export const RUBRIC = {
 "write": [
  {
   "name": "Task",
   "A1": "gives very short personal information, with gaps.",
   "A2": "answers the main points in simple sentences.",
   "B1": "covers every point, with some detail and reasons.",
   "B2": "develops a clear position with reasons and an example."
  },
  {
   "name": "Vocabulary and grammar range",
   "A1": "single words and learned phrases about self and home.",
   "A2": "basic sentence patterns and everyday words.",
   "B1": "enough language for familiar subjects, sometimes repeated.",
   "B2": "some complex sentences, and words chosen to avoid repetition."
  },
  {
   "name": "Accuracy",
   "A1": "only a few simple forms are correct.",
   "A2": "simple forms are often correct, but tenses are mixed; the meaning is usually clear.",
   "B1": "common structures are mostly correct; mistakes don’t hide the meaning.",
   "B2": "good control; mistakes are few and don’t cause misunderstanding."
  },
  {
   "name": "Organisation",
   "A1": "separate words and sentences, joined with “and”.",
   "A2": "sentences joined with “and”, “but” and “because”.",
   "B1": "a connected text with a clear order.",
   "B2": "clear paragraphs and a range of linking words."
  }
 ],
 "speak": [
  {
   "name": "Fluency",
   "A1": "very short answers, with long pauses.",
   "A2": "short answers, with clear pauses and new starts.",
   "B1": "keeps going, with pauses to plan and correct.",
   "B2": "speaks at a fairly even speed, with few long pauses."
  },
  {
   "name": "Range",
   "A1": "learned phrases about self and daily life.",
   "A2": "simple sentences about people, places and routines.",
   "B1": "describes events, feelings and plans, with simple reasons.",
   "B2": "clear descriptions and opinions, with some complex sentences."
  },
  {
   "name": "Accuracy",
   "A1": "only a few simple forms are correct.",
   "A2": "some simple forms are correct, with regular basic mistakes.",
   "B1": "mostly correct in familiar situations.",
   "B2": "good control, and often corrects own mistakes."
  },
  {
   "name": "Pronunciation",
   "A1": "a few learned words can be understood, with effort.",
   "A2": "usually clear enough, but the listener sometimes asks again.",
   "B1": "clear, even with an accent and some wrong sounds.",
   "B2": "clear and natural stress, easy to follow."
  }
 ]
};

export const LEVELS = ['Beginner 1', 'Beginner 2', 'Elementary 1', 'Elementary 2', 'Intermediate 1', 'Intermediate 2', 'Intermediate 3', 'Upper Intermediate 1', 'Upper Intermediate 2', 'Upper Intermediate 3'];
const AR = ['مبتدئ 1', 'مبتدئ 2', 'أساسي 1', 'أساسي 2', 'متوسط 1', 'متوسط 2', 'متوسط 3', 'فوق المتوسط 1', 'فوق المتوسط 2', 'فوق المتوسط 3'];
export const levelName = (k, l = 'en') => (k > 10 ? (l === 'ar' ? 'أعلى من دوراتنا' : 'Above our courses') : (l === 'ar' ? AR : LEVELS)[k - 1]);
export const band = (s) => (s <= 2 ? 'A1' : s <= 4 ? 'A2' : s <= 7 ? 'B1' : 'B2');
