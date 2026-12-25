import test from 'node:test';
import assert from 'node:assert/strict';
import { loadHistory, saveHistory, removeChat } from '../src/chatHistory.js';
const fresh=()=>({id:'new',title:'New',messages:[]});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
test('chat history survives reload and rename',()=>{const s=storage();const chats=[{id:'a',title:'изменено',messages:[{role:'user',content:'hi'}]}];assert.ok(saveHistory(s,chats,'a'));assert.deepEqual(loadHistory(s,fresh),{chats,active:'a'});});
test('removing active chat selects remaining one',()=>{const a={id:'a'},b={id:'b'};assert.deepEqual(removeChat([a,b],'a',new Set(['a']),fresh),{chats:[b],active:'b'});});
test('clearing all creates blank chat',()=>{assert.deepEqual(removeChat([{id:'a'}],'a',new Set(['a']),fresh),{chats:[fresh()],active:'new'});});
test('storage failure keeps app usable',()=>{const s={getItem(){throw Error()},setItem(){throw Error()}};assert.equal(loadHistory(s,fresh).active,'new');assert.equal(saveHistory(s,[],'new'),false);});
