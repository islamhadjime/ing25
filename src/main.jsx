import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MessageSquareText, ChartNoAxesCombined, Plus, GraduationCap, Sparkles, ArrowUp, Paperclip, BookOpen, CalendarDays, Lightbulb, School, ArrowUpRight, Menu, X, ShieldCheck, FileSpreadsheet, PanelLeftClose, MessageCircle, Bot, PencilLine, Trash2 } from 'lucide-react';
import SchoolScene from './SchoolScene.jsx';
import MarkdownResponse from './MarkdownResponse.jsx';
import { loadHistory, saveHistory, removeChat } from './chatHistory.js';
import Report, { readTable } from './Report.jsx';
import './styles.css';

const suggestions = [
  { icon: School, color: 'violet', title: 'О гимназии', text: 'Что ты знаешь о нашей гимназии?' },
  { icon: BookOpen, color: 'blue', title: 'Помощь с учёбой', text: 'Помоги составить план подготовки к контрольной.' },
  { icon: CalendarDays, color: 'peach', title: 'Школьная жизнь', text: 'Какие интересные школьные мероприятия можно организовать?' },
  { icon: Lightbulb, color: 'mint', title: 'Идеи для проекта', text: 'Предложи идеи для школьного учебного проекта.' }
];
const uid = () => crypto.randomUUID();
const emptyChat = () => ({ id: uid(), messages: [], title: 'Новый диалог' });

function App() {
  const [initial] = useState(() => loadHistory(window.localStorage, emptyChat));
  const [chats, setChats] = useState(initial.chats);
  const [active, setActive] = useState(initial.active);
  const [chatAction, setChatAction] = useState(null);
  const [animatedMessage, setAnimatedMessage] = useState(null);
  const [historyWarning, setHistoryWarning] = useState(false);
  const [page, setPage] = useState('chat');
  const [school, setSchool] = useState('МБОУ «Гимназия»');
  const [ready, setReady] = useState(null);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(null);
  const [chatError, setChatError] = useState('');
  const [students, setStudents] = useState([]);
  const [filename, setFilename] = useState('');
  const [fileError, setFileError] = useState('');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const fileInput = useRef(null);
  const end = useRef(null);
  const input = useRef(null);
  const activeRef = useRef(active);
  const requestRef = useRef(null);
  const dialogRef = useRef(null);
  const current = chats.find(c => c.id === active) || chats[0];
  useEffect(() => {
    fetch('/api/config').then(r => r.json()).then(c => {
      if (c.schoolName) setSchool(c.schoolName);
      setReady(Boolean(c.chatReady));
    }).catch(() => setReady(false));
  }, []);
  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { setHistoryWarning(!saveHistory(window.localStorage, chats, active)); }, [chats, active]);
  useEffect(() => { if (chatAction && !dialogRef.current?.open) dialogRef.current?.showModal(); }, [chatAction]);
  useEffect(() => { if (current.messages.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [current.messages.length, pending, page]);

  function navigate(next) { setPage(next); setMenu(false); }
  function newChat() {
    const existing = chats.find(c => !c.messages.length);
    const chat = existing || emptyChat();
    if (!existing) setChats(old => [chat, ...old]);
    activeRef.current = chat.id; setActive(chat.id); setAnimatedMessage(null); setDraft(''); setChatError(''); navigate('chat');
  }
  function selectChat(id) { activeRef.current = id; setActive(id); setAnimatedMessage(null); setDraft(''); setChatError(''); navigate('chat'); }
  function closeAction() { dialogRef.current?.close(); setChatAction(null); }
  function confirmAction(event) {
    event.preventDefault();
    if (!chatAction) return;
    if (chatAction.type === 'rename') {
      const title = chatAction.title.trim().slice(0, 100);
      if (!title) return;
      setChats(old => old.map(c => c.id === chatAction.id ? {...c, title} : c));
    } else {
      const ids = chatAction.type === 'clear' ? new Set(chats.map(c => c.id)) : new Set([chatAction.id]);
      if (requestRef.current && ids.has(requestRef.current.id)) {
        requestRef.current.controller.abort();
        requestRef.current = null;
        setPending(null);
      }
      const result = removeChat(chats, active, ids, emptyChat);
      setChats(result.chats);
      if (result.active !== active) {
        activeRef.current = result.active; setActive(result.active); setDraft(''); setChatError(''); setAnimatedMessage(null);
      }
    }
    closeAction();
  }
  async function send(text) {
    text = text.trim();
    if (!text || pending || text.length > 6000) return;
    const id = current.id;
    const controller = new AbortController();
    requestRef.current = { id, controller };
    const messages = [...current.messages, { id: uid(), role: 'user', content: text }];
    setChats(old => old.map(c => c.id === id ? { ...c, messages, title: c.messages.length ? c.title : text.slice(0, 40) } : c));
    setDraft(''); setChatError(''); setPending(id);
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: messages.slice(-19).map(({role,content}) => ({role,content})) }), signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось получить ответ.');
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('Помощник вернул пустой ответ.');
      const replyId = uid();
      if (activeRef.current === id) setAnimatedMessage(replyId);
      setChats(old => old.map(c => c.id === id ? { ...c, messages: [...messages, { id: replyId, role: 'assistant', content: data.answer }] } : c));
    } catch (e) {
      if (e.name !== 'AbortError' && id === activeRef.current) setChatError(e.message || 'Ошибка соединения.');
    } finally { if (requestRef.current?.controller === controller) { requestRef.current = null; setPending(null); } }
  }
  async function upload(file) {
    setBusy(true); setFileError(''); navigate('report');
    try {
      const data = await readTable(file);
      setStudents(data); setFilename(file.name);
    } catch (e) { setFileError(e.message || 'Не удалось прочитать файл.'); }
    finally { setBusy(false); if (fileInput.current) fileInput.current.value = ''; }
  }
  const chooseFile = () => fileInput.current?.click();
  const visibleChats = chats.filter(c => c.messages.length);
  return <div className="app-shell">
    {menu && <button className="scrim" aria-label="Закрыть меню" onClick={() => setMenu(false)}/>}
    <aside className={'sidebar ' + (menu ? 'open' : '')}>
      <div className="brand"><div className="brand-mark"><GraduationCap size={26} strokeWidth={2.2}/></div>
        <div><strong>Гимназия</strong><span>Школьное пространство</span></div>
        <button className="mobile-close icon-button" onClick={() => setMenu(false)} aria-label="Закрыть меню"><PanelLeftClose size={20}/></button>
      </div>
      <button className="new-chat" onClick={newChat}><Plus size={19}/> Новый диалог</button>
      <div className="nav-label">РАЗДЕЛЫ</div>
      <nav className="main-nav" aria-label="Разделы сайта">
        <button className={page === 'chat' ? 'active' : ''} onClick={() => navigate('chat')}><MessageSquareText size={20}/> Школьный чат</button>
        <button className={page === 'report' ? 'active' : ''} onClick={() => navigate('report')}><ChartNoAxesCombined size={20}/> Аналитика оценок</button>
      </nav>
      <div className="nav-label history-label">ДИАЛОГИ</div>
      <div className="history-list">
        {visibleChats.length ? visibleChats.map(c => <div key={c.id} className={'history-row ' + (page === 'chat' && active === c.id ? 'selected' : '')}>
          <button className="history-select" onClick={() => selectChat(c.id)} title={c.title}><MessageCircle size={16}/><span>{c.title}</span></button>
          <div className="history-actions">
            <button type="button" className="history-action" title="Переименовать диалог" aria-label={'Переименовать диалог: ' + c.title} onClick={() => setChatAction({type:'rename', id:c.id, title:c.title})}><PencilLine size={15}/></button>
            <button type="button" className="history-action delete" title="Удалить диалог" aria-label={'Удалить диалог: ' + c.title} onClick={() => setChatAction({type:'delete', id:c.id, title:c.title})}><Trash2 size={15}/></button>
          </div>
        </div>) :
          <p>Здесь появятся ваши диалоги</p>}
      </div>
      <div className="history-privacy"><span>{historyWarning ? 'История не сохранена: хранилище недоступно.' : 'История хранится на этом устройстве.'}</span>{visibleChats.length > 0 && <button type="button" onClick={() => setChatAction({type:'clear'})}>Очистить историю</button>}</div>
      <div className="sidebar-bottom"><div className="school-icon"><School size={21}/></div><div><strong>{school}</strong><span>Школьный портал</span></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumbs">
        <button className="menu-button icon-button" onClick={() => setMenu(true)} aria-label="Открыть меню"><Menu size={21}/></button>
        <span>Рабочее пространство</span><span className="crumb-slash">/</span><strong>{page === 'chat' ? 'Школьный чат' : 'Аналитика'}</strong>
      </div><div className="portal-label"><ShieldCheck size={17}/> Школьный портал</div></header>
      <input ref={fileInput} className="visually-hidden" type="file" accept=".xlsx,.csv,.tsv" onChange={e => { if(e.target.files?.[0]) upload(e.target.files[0]); }}/>
      {page === 'chat' ? <div className="chat-page">
        <div className="chat-scroll">
          {!current.messages.length ? <div className="welcome">
            <section className="hero">
              <div className="hero-copy"><div className="hero-kicker"><Sparkles size={15}/> ШКОЛЬНЫЙ ИИ-ПОМОЩНИК</div>
                <h1>Чем поможем сегодня?</h1>
                <p>Задайте вопрос о гимназии, попросите помочь с учёбой или загрузите таблицу с оценками.</p>
              </div><SchoolScene/>
            </section>
            <div className="suggestion-heading"><div><h2>С чего начнём</h2><p>Выберите тему или напишите свой вопрос</p></div></div>
            <div className="suggestion-grid">{suggestions.map(({icon: Icon,color,title,text}) =>
              <button className="suggestion" key={title} onClick={() => send(text)}>
                <span className={'suggestion-icon ' + color}><Icon size={22}/></span>
                <span className="suggestion-copy"><strong>{title}</strong><small>{text}</small></span><ArrowUpRight className="suggestion-arrow" size={17}/>
              </button>)}</div>
            <button className="upload-banner" onClick={chooseFile}><span className="upload-banner-icon"><FileSpreadsheet size={22}/></span>
              <span><strong>Отчёт по оценкам</strong><small>Загрузите Excel или CSV и получите наглядную аналитику</small></span><ArrowUpRight size={18}/></button>
          </div> : <div className="messages">
            {current.messages.map((m,i) => <div key={m.id || current.id + ':' + i} className={'message-row ' + m.role}>
              <div className="message-avatar">{m.role === 'assistant' ? <Bot size={19}/> : 'Вы'}</div>
              <div className="message-content"><strong>{m.role === 'assistant' ? 'Школьный помощник' : 'Вы'}</strong>{m.role === 'assistant' ? <MarkdownResponse content={m.content} animate={m.id === animatedMessage}/> : <div className="user-message-text">{m.content}</div>}</div>
            </div>)}
            {pending === active && <div className="thinking" role="status"><Sparkles size={16}/> Помощник готовит ответ <span className="typing-dots" aria-hidden="true"><i/><i/><i/></span></div>}
            {chatError && <div role="alert" className="error-box">{chatError}<button className="text-button" onClick={() => {setDraft(current.messages.at(-1)?.content || ''); setChats(old => old.map(c => c.id === active ? {...c, messages: c.messages.slice(0,-1)} : c)); setChatError(''); input.current?.focus();}}>Вернуть вопрос</button></div>}
            <div ref={end}/>
          </div>}
        </div>
        <div className="composer-wrap"><form className="composer" onSubmit={e => {e.preventDefault(); send(draft);}}>
          <textarea ref={input} value={draft} onChange={e => setDraft(e.target.value)} maxLength={6000} rows={1}
            placeholder="Спросите что-нибудь о школе…" aria-label="Сообщение помощнику"
            onKeyDown={e => {if(e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {e.preventDefault(); send(draft);}}}/>
          <div className="composer-actions"><button type="button" className="attach-button" onClick={chooseFile} title="Загрузить таблицу" aria-label="Загрузить таблицу"><Paperclip size={20}/></button>
            <span>Прикрепить таблицу</span><button type="submit" className="send-button" disabled={!draft.trim() || Boolean(pending)} aria-label="Отправить сообщение"><ArrowUp size={21}/></button></div>
        </form><div className="composer-note"><ShieldCheck size={14}/> {ready === false ? 'Для ответов подключите ключ GigaChat в настройках сервера' : 'Проверяйте важную информацию у администрации школы'}</div></div>
      </div> : <Report key={filename} students={students} setStudents={setStudents} filename={filename} setFilename={setFilename}
        upload={upload} busy={busy} error={fileError} chooseFile={chooseFile}/>}
    </main>
    {chatAction && <dialog ref={dialogRef} className="chat-action-dialog" onCancel={closeAction} aria-labelledby="chat-action-heading">
      <form onSubmit={confirmAction}>
        <h2 id="chat-action-heading">{chatAction.type === 'rename' ? 'Переименовать диалог' : chatAction.type === 'clear' ? 'Очистить историю?' : 'Удалить диалог?'}</h2>
        {chatAction.type === 'rename' ? <><label htmlFor="chat-name">Название</label><input id="chat-name" autoFocus maxLength={100} value={chatAction.title} onChange={e => setChatAction(old => ({...old, title:e.target.value}))}/></> : <p>{chatAction.type === 'clear' ? 'Все сохранённые диалоги на этом устройстве будут удалены.' : 'Диалог «' + chatAction.title + '» будет удалён с этого устройства.'} Это действие нельзя отменить.</p>}
        <div className="dialog-actions"><button type="button" className="dialog-cancel" onClick={closeAction}>Отмена</button><button type="submit" className={chatAction.type === 'rename' ? 'dialog-confirm' : 'dialog-confirm danger'} disabled={chatAction.type === 'rename' && !chatAction.title.trim()}>{chatAction.type === 'rename' ? 'Сохранить' : 'Удалить'}</button></div>
      </form>
    </dialog>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
