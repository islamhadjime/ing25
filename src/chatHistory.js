const KEY = 'gymnasium-ai:chat-history:v1';
export function loadHistory(storage, createEmpty) {
  try {
    const data = JSON.parse(storage.getItem(KEY) || 'null');
    const chats = Array.isArray(data?.chats) ? data.chats.filter(c => typeof c?.id === 'string' && typeof c.title === 'string' && Array.isArray(c.messages) && c.messages.every(m => m && ['user','assistant'].includes(m.role) && typeof m.content === 'string')) : [];
    if (chats.length) return {chats, active: chats.some(c => c.id === data.active) ? data.active : chats[0].id};
  } catch {}
  const chat = createEmpty();
  return {chats: [chat], active: chat.id};
}
export function saveHistory(storage, chats, active) {
  try { storage.setItem(KEY, JSON.stringify({chats,active})); return true; } catch { return false; }
}
export function removeChat(chats, active, ids, createEmpty) {
  let remaining = chats.filter(c => !ids.has(c.id));
  if (!remaining.length) remaining = [createEmpty()];
  return {chats: remaining, active: remaining.some(c => c.id === active) ? active : remaining[0].id};
}
