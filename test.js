/* Run with: node test.js */
const assert = require('assert');
const T = require('./core.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('ok   ' + name);
  } catch (err) {
    console.error('FAIL ' + name);
    console.error('     ' + err.message);
    process.exitCode = 1;
  }
}

test('trims stray spaces at both ends by default', () => {
  assert.strictEqual(T.cleanCell('  Ana Ruiz  ').text, 'Ana Ruiz');
});

test('leaves the text alone when there is nothing to fix', () => {
  const result = T.cleanCell('Ana Ruiz');
  assert.strictEqual(result.text, 'Ana Ruiz');
  assert.strictEqual(result.changed, false);
});

test('removes a zero-width space', () => {
  assert.strictEqual(T.cleanCell('Lis\u200Bbon').text, 'Lisbon');
});

test('removes a byte order mark in the middle of a cell', () => {
  assert.strictEqual(T.cleanCell('A\uFEFFna').text, 'Ana');
});

test('turns a non-breaking space into a normal space', () => {
  assert.strictEqual(T.cleanCell('Ana\u00A0Ruiz').text, 'Ana Ruiz');
});

test('collapses double spaces when asked', () => {
  assert.strictEqual(T.cleanCell('Ana   Ruiz', { collapse: true }).text, 'Ana Ruiz');
});

test('leaves double spaces alone when not asked', () => {
  assert.strictEqual(T.cleanCell('Ana   Ruiz').text, 'Ana   Ruiz');
});

test('removes control characters when asked', () => {
  assert.strictEqual(T.cleanCell('Ana\u0007Ruiz', { control: true }).text, 'AnaRuiz');
});

test('keeps control characters by default', () => {
  assert.strictEqual(T.cleanCell('Ana\u0007Ruiz').text, 'Ana\u0007Ruiz');
});

test('straightens curly quotes when asked', () => {
  assert.strictEqual(T.cleanCell('\u201Cquoted\u201D', { quotes: true }).text, '"quoted"');
  assert.strictEqual(T.cleanCell('it\u2019s', { quotes: true }).text, "it's");
});

test('keeps curly quotes by default', () => {
  assert.strictEqual(T.cleanCell('\u201Cquoted\u201D').text, '\u201Cquoted\u201D');
});

test('a multi-line cell keeps its line breaks but loses the spaces around them', () => {
  const out = T.cleanCell('line one\n   line two   ', {}).text;
  assert.strictEqual(out, 'line one\nline two');
});

test('an empty cell stays empty and counts as unchanged', () => {
  const result = T.cleanCell('');
  assert.strictEqual(result.text, '');
  assert.strictEqual(result.changed, false);
});

test('null becomes an empty cell', () => {
  assert.strictEqual(T.cleanCell(null).text, '');
});

test('finds which problems a cell has', () => {
  assert.deepStrictEqual(T.findInvisible(' Ana\u00A0Ruiz  '), ['non-breaking space', 'stray space', 'double space']);
});

test('finds a typographic character', () => {
  assert.deepStrictEqual(T.findInvisible('it\u2019s'), ['typographic character']);
});

test('reports nothing for a clean cell', () => {
  assert.deepStrictEqual(T.findInvisible('Ana Ruiz'), []);
});

test('cleans the chosen column only', () => {
  const rows = [['name', 'note'], [' Ana ', ' keep '], [' Ben ', ' keep ']];
  const out = T.cleanRows(rows, { columns: [0] });
  assert.deepStrictEqual(out.rows[1], ['Ana', ' keep ']);
  assert.strictEqual(out.count, 2);
});

test('cleans every column when asked', () => {
  const rows = [['name', 'note'], [' Ana ', ' keep ']];
  const out = T.cleanRows(rows, { columns: 'all' });
  assert.deepStrictEqual(out.rows[1], ['Ana', 'keep']);
  assert.strictEqual(out.count, 2);
});

test('the header row is never rewritten', () => {
  const rows = [[' name ', 'note'], [' Ana ', 'x']];
  const out = T.cleanRows(rows, { columns: 'all' });
  assert.deepStrictEqual(out.rows[0], [' name ', 'note']);
});

test('records the before and after of each change with a reason', () => {
  const rows = [['name'], [' Ana\u00A0']];
  const out = T.cleanRows(rows, { columns: 'all' });
  assert.strictEqual(out.changes.length, 1);
  assert.strictEqual(out.changes[0].before, ' Ana\u00A0');
  assert.strictEqual(out.changes[0].after, 'Ana');
  assert.ok(out.changes[0].reasons.indexOf('non-breaking space') > -1);
});

test('counts changed rows separately from changed cells', () => {
  const rows = [['a', 'b'], [' x ', ' y '], [' z ', 'ok']];
  const out = T.cleanRows(rows, { columns: 'all' });
  assert.strictEqual(out.count, 3);
  assert.strictEqual(out.rowsChanged, 2);
});

test('the input rows are not modified', () => {
  const rows = [['name'], [' Ana ']];
  const copy = JSON.parse(JSON.stringify(rows));
  T.cleanRows(rows, { columns: 'all' });
  assert.deepStrictEqual(rows, copy);
});

test('invisible characters can be shown for a preview', () => {
  assert.strictEqual(T.visible('a\u00A0b'), 'a\u2423b');
  assert.strictEqual(T.visible('a\u200Bb'), 'a\u2421b');
});

test('CSV quoting survives a round trip', () => {
  const rows = T.parseCsv('a,b\n"x, y","said ""hi"""\n');
  assert.deepStrictEqual(rows, [['a', 'b'], ['x, y', 'said "hi"']]);
  assert.strictEqual(T.toCsv(rows), 'a,b\n"x, y","said ""hi"""');
});

test('semicolon files are detected', () => {
  assert.deepStrictEqual(T.parseCsv('a;b\n1;2\n'), [['a', 'b'], ['1', '2']]);
});

test('removes the invisible direction marks Arabic picks up from Word', () => {
  const out = T.cleanCell('\u200F\u0645\u062D\u0645\u062F\u200F', {});
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
  assert.strictEqual(out.changed, true);
  assert.ok(T.findInvisible('\u200F\u0645\u062D\u0645\u062F').indexOf('direction mark') > -1);
});

test('removes the bidi embedding controls a PDF copy leaves behind', () => {
  assert.strictEqual(T.cleanCell('\u202B\u0645\u062D\u0645\u062F\u202C', {}).text, '\u0645\u062D\u0645\u062F');
  assert.strictEqual(T.cleanCell('\u2066\u0645\u062D\u0645\u062F\u2069', {}).text, '\u0645\u062D\u0645\u062F');
});

test('leaves an ordinary Arabic cell alone', () => {
  const out = T.cleanCell('\u0645\u062D\u0645\u062F \u0639\u0644\u064A', {});
  assert.strictEqual(out.changed, false);
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = T.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = T.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
