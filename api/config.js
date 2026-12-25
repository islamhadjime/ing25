export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.statusCode = 405; return res.end(JSON.stringify({ error: 'Method not allowed' })); }
  res.end(JSON.stringify({ schoolName: process.env.SCHOOL_NAME || 'МБОУ «Гимназия»', chatReady: Boolean(process.env.GIGACHAT_AUTH_KEY?.trim()) }));
}
