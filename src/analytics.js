// All spreadsheet processing stays in the browser.
export function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const delimiter = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === delimiter) { row.push(cell); cell = ''; }
    else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function extractGrades(value) {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 2 && value <= 5 ? [value] : [];
  const text = String(value ?? '').trim();
  // A single decimal is an average. Commas in a list separate grades.
  if (/^\d[.,]\d+$/.test(text)) return [];
  return (text.match(/(?<![\d.])[2-5](?![\d.])/g) || []).map(Number);
}

const norm = v => String(v ?? '').trim().toLowerCase().replace(/ё/g, 'е');
const aliases = {
  name: /^(фио|ф\.?\s*и\.?\s*о\.?|ученик|ученица|имя|фамилия|фамилия и имя|учащийся|student|name)$/,
  subject: /^(предмет|предметы|дисциплина|subject)$/,
  grades: /^(оценка|оценки|баллы|grades|grade)$/,
  class: /^(класс|class)$/
};

function summarize(groups) {
  const students = [...groups.values()].map(g => {
    const subjects = [...g.subjects.entries()].map(([name, grades]) => ({
      name, grades, avg: grades.reduce((a, b) => a + b, 0) / grades.length
    })).sort((a, b) => b.avg - a.avg || a.name.localeCompare(b.name, 'ru'));
    const all = subjects.flatMap(s => s.grades);
    const avg = all.reduce((a, b) => a + b, 0) / all.length;
    // Breadth bonus rewards studying more subjects; the average remains unchanged.
    const bonus = Math.min(0.15, Math.max(0, subjects.length - 5) * 0.01);
    const badges = [];
    if (avg >= 4.8) badges.push({ icon: '💎', name: 'Отличник', desc: 'Средний балл от 4,8' });
    if (subjects.length >= 8) badges.push({ icon: '🌐', name: 'Широкий кругозор', desc: 'От 8 предметов' });
    if (all.length >= 40) badges.push({ icon: '⚡', name: 'Активный ученик', desc: 'От 40 оценок' });
    if (subjects.some(s => s.avg === 5)) badges.push({ icon: '🏆', name: 'Пятёрочный результат', desc: 'Есть предмет со средним 5,0' });
    if (subjects.length >= 3 && subjects.every(s => s.avg >= 4)) badges.push({ icon: '🌟', name: 'Стабильный результат', desc: 'Все предметы от 4,0' });
    return { name: g.name, className: g.className, subjects, avg, bonus, score: avg + bonus, count: all.length, badges };
  }).filter(s => s.subjects.length);
  return students.sort((a, b) => b.score - a.score || b.avg - a.avg || a.name.localeCompare(b.name, 'ru'))
    .map((s, i) => ({ ...s, position: i + 1, rank: s.score >= 4.95 ? 'S' : s.score >= 4.7 ? 'A' : s.score >= 4.3 ? 'B' : 'C' }));
}

export function analyzeSheets(sheets) {
  const groups = new Map();
  function add(name, className, subject, value) {
    name = String(name ?? '').trim(); subject = String(subject ?? '').trim();
    const grades = extractGrades(value);
    if (!name || !subject || !grades.length) return;
    const key = name + '\u0000' + String(className ?? '').trim();
    if (!groups.has(key)) groups.set(key, { name, className: String(className ?? '').trim(), subjects: new Map() });
    const g = groups.get(key);
    g.subjects.set(subject, [...(g.subjects.get(subject) || []), ...grades]);
  }
  for (const { name: sheetName, rows } of sheets) {
    if (!Array.isArray(rows)) continue;
    let header = -1, columns;
    for (let i = 0; i < Math.min(rows.length, 20); i++) {
      const row = rows[i] || [];
      const found = Object.fromEntries(Object.entries(aliases).map(([k, re]) => [k, row.findIndex(v => re.test(norm(v)))]));
      if (found.name >= 0 && found.subject >= 0 && found.grades >= 0) { header = i; columns = found; break; }
    }
    if (header >= 0) {
      for (const row of rows.slice(header + 1)) add(row[columns.name], columns.class >= 0 ? row[columns.class] : '', row[columns.subject], row[columns.grades]);
      continue;
    }
    // Google Sheets layout supplied by the user: one student per sheet,
    // subject in column B and grades in column C, starting at row 9.
    let className = '';
    for (const row of rows.slice(0, 8)) {
      const match = String(row[0] ?? '').match(/\(([^)]*класс[^)]*)\)/i);
      if (match) className = match[1].replace(/класс/ig, '').trim();
    }
    for (const row of rows.slice(8)) {
      if (norm(row[1]) !== 'предметы') add(sheetName, className, row[1], row[2]);
    }
  }
  return summarize(groups);
}

export function demoStudents() {
  const rows = [
    ['Алина Соколова', '9А', 'Математика', '5 5 5 4 5'],
    ['Алина Соколова', '9А', 'Русский язык', '5 5 4 5'],
    ['Алина Соколова', '9А', 'Физика', '5 4 5 5'],
    ['Алина Соколова', '9А', 'История', '5 5 5'],
    ['Алина Соколова', '9А', 'Информатика', '5 5 5 5'],
    ['Алина Соколова', '9А', 'Литература', '4 5 4 5'],
    ['Алина Соколова', '9А', 'Английский язык', '5 5 4'],
    ['Алина Соколова', '9А', 'Химия', '4 4 5'],
    ['Максим Волков', '9А', 'Математика', '5 4 5 4'],
    ['Максим Волков', '9А', 'Физика', '5 5 4 5'],
    ['Максим Волков', '9А', 'История', '4 4 5'],
    ['Максим Волков', '9А', 'Информатика', '5 5 5'],
    ['София Морозова', '9А', 'Литература', '5 5 5'],
    ['София Морозова', '9А', 'Математика', '4 4 5'],
    ['София Морозова', '9А', 'Русский язык', '5 4 5'],
    ['София Морозова', '9А', 'История', '4 5 4']
  ];
  return analyzeSheets([{ name: 'Пример', rows: [['ФИО', 'Класс', 'Предмет', 'Оценки'], ...rows] }]);
}
