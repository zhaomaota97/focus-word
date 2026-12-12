(() => {
  const EQUIVALENTS = new Map([
    [178, ['2']], [179, ['3']], [185, ['1']], [224, ['a']], [225, ['a']], [226, ['a']],
    [228, ['a']], [229, ['a']], [230, ['a', 'e']], [231, ['c']], [232, ['e']], [233, ['e']],
    [234, ['e']], [235, ['e']], [237, ['i']], [238, ['i']], [239, ['i']], [241, ['n']],
    [243, ['o']], [244, ['o']], [246, ['o']], [251, ['u']], [252, ['u']], [257, ['a']],
    [263, ['c']], [269, ['c']], [331, ['n']], [333, ['o']], [339, ['o', 'e']], [945, ['a']],
    [946, ['b']], [947, ['g', 'y']], [949, ['e']], [951, ['n']], [953, ['i']], [954, ['k']],
    [956, ['u']], [957, ['v']], [959, ['o']], [961, ['p']], [964, ['t']], [967, ['x']],
    [1072, ['a']], [1077, ['e']], [1082, ['k']], [1086, ['o']], [1088, ['p']], [1089, ['c']],
    [1091, ['y']], [1093, ['x']], [1109, ['s']], [1110, ['i']], [1112, ['j']], [1169, ['r']],
    [1211, ['h']], [1231, ['l']], [1281, ['d']], [8304, ['0']], [8308, ['4']], [8309, ['5']],
    [8310, ['6']], [8311, ['7']], [8312, ['8']], [8313, ['9']], [8320, ['0']], [8321, ['1']],
    [8322, ['2']], [8323, ['3']], [8324, ['4']], [8325, ['5']], [8326, ['6']], [8327, ['7']],
    [8328, ['8']], [8329, ['9']],
  ]);
  const LIGATURES = new Map([[339, ['oe']], [230, ['ae']]]);
  const OPTIONAL = new Set([946, 947]);

  function normalize(value) {
    return String(value || '').replace(/\s+/g, '').toLowerCase();
  }

  function pieces(char) {
    const codePoint = char.codePointAt(0);
    const equivalents = EQUIVALENTS.get(codePoint) || [];
    if (LIGATURES.has(codePoint)) return [char, ...equivalents, ...LIGATURES.get(codePoint)];
    return [char, ...equivalents];
  }

  function variants(answer) {
    const text = normalize(answer);
    let result = [''];
    const chars = Array.from(text);
    for (let index = 0; index < chars.length; index += 1) {
      const char = chars[index];
      const codePoint = char.codePointAt(0);
      let options;
      if (OPTIONAL.has(codePoint)) {
        const equivalents = EQUIVALENTS.get(codePoint) || [];
        if (chars[index + 1] === '-') {
          options = [`${char}-`, ...equivalents.map((item) => `${item}-`), char, ...equivalents, '-', ''];
          index += 1;
        } else {
          options = [char, ...equivalents, ''];
        }
      } else {
        options = pieces(char);
      }
      const next = [];
      for (const prefix of result) {
        for (const option of options) next.push(prefix + option);
      }
      result = next;
    }
    if (text.startsWith('co₂-')) result.push(...variants(text.slice(4)));
    return [...new Set(result)];
  }

  function isAnswerCorrect(actual, expected) {
    const input = normalize(actual);
    const answer = normalize(expected);
    if (!input || !answer) return false;
    return variants(answer).some((candidate) => candidate === input);
  }

  function charactersEquivalent(actualCharacter, expectedCharacter) {
    const actual = actualCharacter.toLowerCase();
    const expected = expectedCharacter.toLowerCase();
    if (actual === expected) return true;
    return (EQUIVALENTS.get(expected.codePointAt(0)) || []).includes(actual);
  }

  function buildDiff(expectedValue, actualValue) {
    const expected = String(expectedValue || '');
    const actual = String(actualValue || '');
    if (!expected.length || !actual.length) return null;
    const rows = expected.length + 1;
    const columns = actual.length + 1;
    const board = Array.from({ length: rows }, () => Array(columns));
    board[0][0] = { action: 'INIT', start: 0, end: 0, text: '', distance: 0, previous: null };
    for (let column = 1; column < columns; column += 1) {
      board[0][column] = { action: 'DELETE', start: 0, end: column, text: actual, distance: column, previous: null };
    }
    for (let row = 1; row < rows; row += 1) {
      board[row][0] = { action: 'INSERT', start: 0, end: row, text: actual, distance: row, previous: null };
    }
    for (let row = 1; row < rows; row += 1) {
      for (let column = 1; column < columns; column += 1) {
        if (charactersEquivalent(actual[column - 1], expected[row - 1])) {
          const previous = board[row - 1][column - 1];
          board[row][column] = { action: 'NOOP', start: row - 1, end: row, text: expected, distance: previous.distance, previous };
          continue;
        }
        const deleteStep = board[row - 1][column];
        const insertStep = board[row][column - 1];
        const replaceStep = board[row - 1][column - 1];
        if (insertStep.distance <= deleteStep.distance && insertStep.distance <= replaceStep.distance) {
          board[row][column] = { action: 'INSERT', start: column - 1, end: row, text: actual, distance: insertStep.distance + 1, previous: insertStep };
        } else if (deleteStep.distance > insertStep.distance || deleteStep.distance > replaceStep.distance) {
          board[row][column] = { action: 'REPLACE', start: row - 1, end: column, text: actual, distance: replaceStep.distance + 1, previous: replaceStep };
        } else {
          board[row][column] = { action: 'DELETE', start: row - 1, end: column, text: actual, distance: deleteStep.distance + 1, previous: deleteStep };
        }
      }
    }
    const steps = [];
    for (let step = board[rows - 1][columns - 1]; step && step.action !== 'INIT'; step = step.previous) steps.push(step);
    steps.reverse();
    return steps.map((step) => {
      if (step.action === 'NOOP') return { action: step.action, text: expected.slice(step.start, step.end) };
      if (step.action === 'INSERT') return { action: step.action, text: '_' };
      return { action: step.action, text: actual.slice(step.start, step.end) };
    });
  }

  window.SpellAnswer = { normalize, variants, isAnswerCorrect, buildDiff };
})();
