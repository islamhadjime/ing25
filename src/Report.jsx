import { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Sparkles, Trophy, TrendingUp, Medal, Printer, RotateCcw, BarChart3, BookOpen, Award } from 'lucide-react';
import { analyzeSheets, parseCSV, demoStudents } from './analytics.js';

export async function readTable(file) {
  if (!file) return [];
  if (file.size > 10 * 1024 * 1024) throw new Error('Файл должен быть меньше 10 МБ.');
  const ext = file.name.split('.').pop().toLowerCase();
  let sheets;
  if (['csv', 'tsv'].includes(ext)) {
    sheets = [{ name: file.name, rows: parseCSV(await file.text()) }];
  } else if (ext === 'xlsx') {
    const { default: readXlsxFile, readSheetNames } = await import('read-excel-file');
    const names = await readSheetNames(file);
    sheets = [];
    for (const name of names) {
      sheets.push({ name, rows: await readXlsxFile(file, { sheet: name }) });
    }
  } else throw new Error('Выберите файл .xlsx, .csv или .tsv.');
  const result = analyzeSheets(sheets);
  if (!result.length) throw new Error('Не найдены оценки. Нужны столбцы «ФИО», «Предмет», «Оценки» или листы по образцу школьного журнала.');
  return result;
}

const fmt = n => Number(n).toFixed(2).replace('.', ',');

function SubjectList({ subjects, growth }) {
  return <section className={'report-card subject-list ' + (growth ? 'growth' : 'best')}>
    <h3>{growth ? <TrendingUp size={20}/> : <Trophy size={20}/>} {growth ? 'Зона роста' : 'Лучшие результаты'}</h3>
    <p className="muted">{growth ? 'Все предметы по возрастанию балла' : 'Все предметы по убыванию балла'}</p>
    {[...subjects].sort((a,b) => growth ? a.avg-b.avg : b.avg-a.avg).map(s =>
      <div className="subject-line" key={s.name}><span>{s.name}</span><strong>{fmt(s.avg)}</strong></div>)}
  </section>;
}

function SkillMap({ subjects }) {
  return <section className="report-card skills-card">
    <div className="section-title"><h3><BarChart3 size={21}/> Карта навыков</h3><span className="small-tag">Шкала 2–5</span></div>
    <p className="muted">Средний балл виден рядом с каждым предметом</p>
    <div className="skills-grid">{subjects.map(s => <div className="skill" key={s.name}>
      <div><span>{s.name}</span><strong>{fmt(s.avg)}</strong></div>
      <div className="skill-track"><i style={{width: ((s.avg-2)/3*100)+'%'}}/></div>
    </div>)}</div>
  </section>;
}

export default function Report({ students, setStudents, filename, setFilename, upload, busy, error, chooseFile }) {
  const [selected, setSelected] = useState(0);
  const [dragging, setDragging] = useState(false);
  const s = students[selected] || students[0];
  const loadDemo = () => { setStudents(demoStudents()); setFilename('Демонстрационные данные'); setSelected(0); };
  const onDrop = e => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) { setSelected(0); upload(e.dataTransfer.files[0]); } };
  return <div className="report-page" onDragOver={e => {e.preventDefault(); setDragging(true)}} onDragLeave={e => {if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false)}} onDrop={onDrop}>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> ШКОЛЬНАЯ АНАЛИТИКА</div>
      <h1>Отчёт по успеваемости</h1><p>Загрузите журнал и изучите результаты по каждому ученику.</p></div>
      {s && <div className="report-actions"><button className="secondary-button" onClick={chooseFile}><UploadCloud size={17}/> Заменить файл</button><button className="secondary-button" onClick={() => window.print()}><Printer size={17}/> Печать</button></div>}
    </div>
    {error && <div role="alert" className="error-box">{error}</div>}
    {!s ? <div className={'drop-zone ' + (dragging ? 'dragging' : '')}>
      <div className="upload-icon"><UploadCloud size={30}/></div>
      <h2>{busy ? 'Читаем таблицу…' : 'Загрузите школьную таблицу'}</h2>
      <p>Перетащите файл сюда или выберите его на устройстве</p>
      <button className="primary-button" onClick={chooseFile} disabled={busy}><FileSpreadsheet size={18}/> Выбрать файл</button>
      <small>XLSX, CSV, TSV · до 10 МБ · обработка на устройстве</small>
      <button className="text-button" onClick={loadDemo}><Sparkles size={16}/> Посмотреть пример отчёта</button>
    </div> : <>
      <div className="file-bar"><FileSpreadsheet size={19}/><span>{filename}</span><button className="text-button" onClick={() => {setStudents([]); setFilename(''); setSelected(0)}}><RotateCcw size={15}/> Закрыть</button></div>
      <div className="report-layout">
        <aside className="report-card roster"><h3><Medal size={20}/> Рейтинг</h3><p className="muted">{students.length} учеников</p>
          {students.map((p,i) => <button key={p.name+p.className} className={'roster-item ' + (s === p ? 'chosen' : '')} onClick={() => setSelected(i)}>
            <span className="place">{i+1}</span><span>{p.name}<small>{p.className ? p.className+' класс' : 'Ученик'}</small></span><strong>{fmt(p.score)}</strong>
          </button>)}
        </aside>
        <div className="report-detail">
          <section className={'profile-report rank-' + s.rank}>
            <div className="profile-top"><div className="initials">{s.name.split(/\s+/).slice(0,2).map(v => v[0]).join('')}</div>
              <div><span className="profile-label">{s.className ? s.className+' класс' : 'Профиль ученика'}</span><h2>{s.name}</h2></div>
              <span className="rank-pill">Ранг {s.rank}</span>
            </div>
            <div className="profile-metrics">
              <div><strong>{fmt(s.avg)}</strong><span>Средний балл</span></div>
              <div><strong>#{s.position}</strong><span>Место</span></div>
              <div><strong>{s.subjects.length}</strong><span>Предметов</span></div>
              <div><strong>+{fmt(s.bonus)}</strong><span>Бонус</span></div>
            </div>
            <div className="rank-note">Рейтинговый балл {fmt(s.score)} · бонус за каждый предмет сверх пяти, максимум 0,15</div>
          </section>
          <SkillMap subjects={s.subjects}/>
          <section className="report-card"><h3><Award size={21}/> Достижения</h3>
            <div className="achievement-grid">{s.badges.length ? s.badges.map(b => <div className="achievement" key={b.name}><span>{b.icon}</span><div><strong>{b.name}</strong><small>{b.desc}</small></div></div>) : <p className="muted">Достижения пока не получены.</p>}</div>
          </section>
          <div className="insights-grid"><SubjectList subjects={s.subjects}/><SubjectList subjects={s.subjects} growth/></div>
        </div>
      </div>
    </>}
    {!s && <section className="format-guide"><h3><BookOpen size={19}/> Как подготовить таблицу</h3>
      <p>Используйте столбцы «ФИО», «Класс», «Предмет», «Оценки». В оценках можно указать несколько значений через пробел.</p>
      <div className="sample-row"><span>ФИО</span><span>Класс</span><span>Предмет</span><span>Оценки</span></div>
      <div className="sample-row"><span>Анна Иванова</span><span>9А</span><span>Математика</span><span>5 4 5</span></div>
      <a href="/example.csv" download>Скачать пример CSV</a>
    </section>}
  </div>;
}
