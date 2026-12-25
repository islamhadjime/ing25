import https from 'node:https';
import { randomUUID } from 'node:crypto';

let cachedToken;
let tokenRequest;
const ca = process.env.GIGACHAT_CA_CERT_BASE64
  ? Buffer.from(process.env.GIGACHAT_CA_CERT_BASE64, 'base64')
  : undefined;

function requestJson(url, { method = 'POST', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers, ...(ca ? { ca } : {}) }, res => {
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', chunk => {
        raw += chunk;
        if (raw.length > 2_000_000) req.destroy(new Error('Response too large'));
      });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(Object.assign(new Error('GigaChat request failed'), { upstreamStatus: res.statusCode }));
          return;
        }
        try { resolve(JSON.parse(raw)); } catch { reject(new Error('Invalid upstream response')); }
      });
    });
    req.setTimeout(45000, () => req.destroy(new Error('Upstream timeout')));
    req.on('error', reject);
    req.end(body);
  });
}

async function getToken() {
  if (cachedToken && cachedToken.expires > Date.now() + 60000) return cachedToken.value;
  if (!tokenRequest) {
    tokenRequest = (async () => {
      const body = new URLSearchParams({ scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS' }).toString();
      const data = await requestJson('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', {
        headers: {
          Authorization: 'Basic ' + process.env.GIGACHAT_AUTH_KEY.trim(),
          RqUID: randomUUID(),
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json'
        }, body
      });
      if (!data.access_token) throw new Error('Missing access token');
      const expiry = Number(data.expires_at);
      cachedToken = { value: data.access_token, expires: expiry ? (expiry < 1e12 ? expiry * 1000 : expiry) : Date.now() + 25 * 60000 };
      return cachedToken.value;
    })().finally(() => { tokenRequest = undefined; });
  }
  return tokenRequest;
}

function reply(res, status, data) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  if (req.body !== undefined) {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(raw) > 40000) throw new Error('Body too large');
    return JSON.parse(raw);
  }
  let raw = '';
  for await (const chunk of req) {
    raw += chunk.toString();
    if (Buffer.byteLength(raw) > 40000) throw new Error('Body too large');
  }
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Метод не поддерживается.' });
  }
  // Reject cross-site browser requests. Non-browser callers still require deployment-level protection.
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return reply(res, 403, { error: 'Доступ запрещён.' });
    } catch { return reply(res, 403, { error: 'Доступ запрещён.' }); }
  }
  let input;
  try { input = await readBody(req); } catch { return reply(res, 400, { error: 'Некорректный запрос.' }); }
  const messages = input?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 20 ||
      messages.some(m => !m || !['user', 'assistant'].includes(m.role) ||
        typeof m.content !== 'string' || !m.content.trim() || m.content.length > 6000) ||
      messages.at(-1).role !== 'user') {
    return reply(res, 400, { error: 'Проверьте текст сообщения.' });
  }
  if (!process.env.GIGACHAT_AUTH_KEY?.trim()) {
    return reply(res, 503, { error: 'Чат ещё не подключён. Добавьте GIGACHAT_AUTH_KEY в переменные окружения Vercel.' });
  }
  const school = process.env.SCHOOL_NAME || 'МБОУ «Гимназия»';
  const context = (process.env.SCHOOL_CONTEXT || '').slice(0, 10000);
  const system = `Ты школьный помощник гимназии «${school}». Отвечай по-русски, доброжелательно и понятно. Помогай с вопросами об учёбе, расписании, школьной жизни и подготовке отчётов. Не выдумывай факты о школе. Если расписание, контакты или правила неизвестны, прямо скажи об этом и предложи обратиться к администрации. Не запрашивай персональные данные учеников. Сведения о школе от администратора: ${context || 'Дополнительные сведения не предоставлены.'}`;
  try {
    let token = await getToken();
    const send = () => requestJson('https://api.giga.chat/v1/chat/completions', {
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ model: 'GigaChat', messages: [{ role: 'system', content: system }, ...messages], temperature: 0.6, max_tokens: 1200 })
    });
    let result;
    try { result = await send(); } catch (error) {
      if (error.upstreamStatus !== 401) throw error;
      cachedToken = undefined;
      token = await getToken();
      result = await send();
    }
    const answer = result.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty response');
    return reply(res, 200, { answer });
  } catch {
    return reply(res, 502, { error: 'Не удалось связаться с GigaChat. Проверьте ключ, доступ к API и сертификаты сервера.' });
  }
}
