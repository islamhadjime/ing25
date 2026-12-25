import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, extractGrades, analyzeSheets, demoStudents } from '../src/analytics.js';

test('CSV handles semicolons, quoted cells and line endings', () => {
  assert.deepEqual(parseCSV('\uFEFFФИО;Предмет;Оценки\r\n"Иванов; Иван";Математика;"5 4 5"'),
    [['ФИО','Предмет','Оценки'], ['Иванов; Иван','Математика','5 4 5']]);
});
test('grade lists exclude unrelated numbers and decimals', () => {
  assert.deepEqual(extractGrades('5, 4, 3, 5'), [5,4,3,5]);
  assert.deepEqual(extractGrades('4.75'), []);
  assert.deepEqual(extractGrades(12), []);
});
test('long tables aggregate grades and apply a separate breadth bonus', () => {
  const rows = [['ФИО','Класс','Предмет','Оценки'], ...Array.from({length: 8}, (_,i) => ['Анна','9А','Предмет '+i,'5 4'])];
  const [s] = analyzeSheets([{name:'Журнал', rows}]);
  assert.equal(s.subjects.length, 8);
  assert.equal(s.avg, 4.5);
  assert.equal(s.bonus, 0.03);
  assert.equal(s.count, 16);
});
test('one student per sheet supports the supplied journal layout', () => {
  const rows = [...Array.from({length:8}, () => []), ['', 'Предметы', 'Оценки'], ['', 'Физика', '5 4 5']];
  const [s] = analyzeSheets([{name:'Иван Петров', rows}]);
  assert.equal(s.name, 'Иван Петров');
  assert.equal(s.subjects[0].name, 'Физика');
  assert.equal(s.count, 3);
});
test('demo has ranked students and readable achievements', () => {
  const students = demoStudents();
  assert.equal(students.length, 3);
  assert.equal(students[0].position, 1);
  assert.ok(students[0].score >= students[1].score);
  assert.ok(students[0].badges.length);
});
