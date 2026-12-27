const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** The same question always gets the same order, so options don't move while it's on screen. */
function shuffled(options, seed) {
  let state = [...seed].reduce((hash, char) => (hash * 31 + char.codePointAt(0)) >>> 0, 7);
  const result = [...options];
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const other = Math.floor((state / 2 ** 32) * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/**
 * Read the quiz layout the AI is asked for ("Q:", "Correct:", three "Wrong:", "Why:") and
 * mix up the options. Questions without one correct and one wrong answer are left out.
 */
export function parseQuiz(text) {
  return text
    .split(/^\s*(?:\d+[.)]\s*)?Q\d*\s*[:.]\s*/m)
    .slice(1)
    .map((block) => {
      const [question = '', ...lines] = block.split('\n').map((line) => line.trim());
      const read = (label) => lines
        .map((line) => line.match(new RegExp(`^${label}\\s*:\\s*(.+)`, 'i'))?.[1].trim())
        .filter(Boolean);
      const [correct] = read('Correct');
      const wrong = [...new Set(read('Wrong'))].filter((option) => option !== correct);
      const options = shuffled([correct, ...wrong], question).map((option, index) => ({ letter: LETTERS[index], text: option }));
      return {
        question,
        options,
        answer: options.find((option) => option.text === correct)?.letter,
        why: read('Why')[0] ?? '',
        valid: Boolean(question && correct && wrong.length),
      };
    })
    .filter((item) => item.valid);
}
