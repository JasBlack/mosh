/* What was open last time, kept in this browser only (IndexedDB). Every call fails quietly: MOSH works without it. */
(() => {
'use strict';
let db = null; const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('mosh', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); }));
const run = async (mode, f) => { try { const d = await open(); return await new Promise((ok, no) => { const t = d.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }); } catch (e) { console.warn('not kept', e?.name || e); return undefined; } };
window.MoshKeep = { get: k => run('readonly', s => s.get(k)), set: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)), keys: () => run('readonly', s => s.getAllKeys()) };
})();
