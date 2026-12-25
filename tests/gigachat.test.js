import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnostic } from '../api/chat.js';
test('safe classification: denied OAuth', () => { const r = diagnostic('oauth',{upstreamStatus:401,message:'secret'}); assert.equal(r.category,'auth'); assert.match(r.message,/401/); assert.doesNotMatch(r.message,/secret/); });
test('safe classification: invalid certificate', () => assert.equal(diagnostic('oauth',{code:'UNABLE_TO_VERIFY_LEAF_SIGNATURE'}).category,'tls'));
test('safe classification: network', () => assert.equal(diagnostic('chat',{code:'ECONNRESET'}).category,'network'));
test('safe classification: quota', () => assert.equal(diagnostic('chat',{upstreamStatus:429}).category,'quota'));
