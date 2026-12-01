import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import core from './load-core.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const students = core.parseCsv(read('./fixtures/students.csv'));
const supervisors = core.parseCsv(read('./fixtures/supervisors.csv'));

// ---- minimal in-memory Apps Script fakes ----
function fakeSheet() {
  let data = [], maxRows = 1000;
  const grow = (r, c) => {
    while (data.length < r) data.push([]);
    for (let i = 0; i < r; i++) while (data[i].length < c) data[i].push('');
  };
  return {
    getMaxRows: () => maxRows,
    insertRowsAfter(_after, n) { maxRows += n; },
    getMaxColumns: () => 26,
    getLastRow: () => data.length,
    getRange(r, c, nr = 1, nc = 1) {
      return {
        setNumberFormat() { return this; },
        setValues(v) { if (r - 1 + nr > maxRows) throw new Error('out of bounds'); grow(r - 1 + nr, c - 1 + nc); v.forEach((row, i) => row.forEach((x, j) => { data[r - 1 + i][c - 1 + j] = x; })); },
        getDisplayValues() { grow(r - 1 + nr, c - 1 + nc); return data.slice(r - 1, r - 1 + nr).map((row) => row.slice(c - 1, c - 1 + nc).map(String)); },
        clearContent() { data.splice(r - 1, nr); },
      };
    },
  };
}

function makeEnv() {
  const sheets = {}, props = {}, logs = [];
  let now = Date.parse('2026-06-01T10:00:30Z');
  const ctx = vm.createContext({
    SpreadsheetApp: { getActiveSpreadsheet: () => ({
      getSheetByName: (n) => sheets[n] || null,
      insertSheet: (n) => (sheets[n] = fakeSheet()),
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      computeHmacSha256Signature: (msg, key) => [...crypto.createHmac('sha256', key).update(msg).digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this; }, getContent() { return this.t; } }) },
    Logger: { log: (m) => logs.push(m) },
    console,
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
  });
  vm.runInContext(read('../apps-script/Core.gs') + '\n' + read('../apps-script/Code.gs'), ctx);
  const call = (req) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(req) } }).getContent());
  return { ctx, call, logs, props, sheets, setNow: (t) => { now = t; } };
}

function setupEnv(start = true) {
  const env = makeEnv();
  env.ctx.initSecrets();
  const adminKey = env.props.ADMIN_KEY;
  const res = env.call({ action: 'setup', adminKey, students, supervisors: supervisors.map(({ name, email, classroom, expected_students }) => ({ name, email, classroom, expected_students })) });
  if (start) env.call({ action: 'setRegistration', adminKey, open: true });
  return { ...env, adminKey, tokens: res.supervisors.map((s) => s.token), sups: res.supervisors, setupRes: res };
}

const roomOf = (id) => students.find((s) => s.id === id).assigned_classroom;
const supA = supervisors[0];
const otherRoom = students.find((s) => s.assigned_classroom !== supA.classroom);
const inA = students.filter((s) => s.assigned_classroom === supA.classroom);

test('doGet and initSecrets', () => {
  const env = makeEnv();
  assert.equal(env.ctx.doGet().t, 'TestRegister OK');
  env.ctx.initSecrets();
  const key = env.props.ADMIN_KEY;
  assert.ok(key.length >= 20 && env.props.SELF_SECRET);
  env.ctx.initSecrets();
  assert.equal(env.props.ADMIN_KEY, key);
  assert.ok(env.logs[0].includes(key));
});

test('setup returns long unique tokens; bad admin key rejected', () => {
  const e = setupEnv();
  assert.equal(e.sups.length, supervisors.length);
  assert.ok(e.tokens.every((t) => t.length >= 64));
  assert.equal(new Set(e.tokens).size, e.tokens.length);
  assert.equal(e.call({ action: 'listSupervisors', adminKey: 'nope' }).error, 'bad_admin_key');
  assert.equal(e.call({ action: 'listSupervisors', adminKey: e.adminKey }).supervisors.length, supervisors.length);
});

test('bad token, bad action, bad json', () => {
  const e = setupEnv();
  assert.equal(e.call({ action: 'session', token: 'x' }).error, 'bad_token');
  assert.equal(e.call({ action: 'constructor' }).error, 'bad_request');
  assert.equal(JSON.parse(e.ctx.doPost({ postData: { contents: '{' } }).getContent()).error, 'server_error');
});

test('session returns directory and co-supervisors', () => {
  const e = setupEnv();
  const r = e.call({ action: 'session', token: e.tokens[0] });
  assert.equal(r.supervisor.classroom, supA.classroom);
  assert.equal(Object.keys(r.directory).length, students.length);
  assert.deepEqual(r.directory[inA[0].id], [inA[0].name, supA.classroom]);
  assert.deepEqual(r.coSupervisors, [supervisors[1].name]);
});

test('register: ok / wrong_room / unknown / invalid / idempotent / duplicate', () => {
  const e = setupEnv();
  const items = [
    { id: inA[0].id, method: 'scan', client_ts: '2026-06-01T10:00:00Z', client_id: 'c1' },
    { id: otherRoom.id, method: 'manual', client_ts: '2026-06-01T10:00:01Z', client_id: 'c2' },
    { id: '999999999', method: 'scan', client_ts: '2026-06-01T10:00:02Z', client_id: 'c3' },
    { id: '123', method: 'scan', client_ts: '2026-06-01T10:00:03Z', client_id: 'c4' },
  ];
  const r = e.call({ action: 'register', token: e.tokens[0], items });
  assert.deepEqual(r.results.map((x) => x.status), ['ok', 'wrong_room', 'unknown', 'invalid']);
  assert.ok(r.results.every((x) => !x.duplicate));
  // same batch again: idempotent, nothing new written
  const r2 = e.call({ action: 'register', token: e.tokens[0], items });
  assert.deepEqual(r2.results.map((x) => x.status), ['ok', 'wrong_room', 'unknown', 'invalid']);
  assert.ok(r2.results.every((x) => !x.duplicate));
  assert.equal(e.call({ action: 'classroomStatus', token: e.tokens[0] }).registrations.length, 3);
  // new client_id, same id: duplicate with existing, nothing written
  const r3 = e.call({ action: 'register', token: e.tokens[0], items: [{ id: inA[0].id, method: 'manual', client_ts: 'x', client_id: 'c9' }] });
  assert.equal(r3.results[0].duplicate, true);
  assert.equal(r3.results[0].existing.client_id, 'c1');
  assert.equal(e.call({ action: 'classroomStatus', token: e.tokens[0] }).registrations.length, 3);
  const reg = e.call({ action: 'classroomStatus', token: e.tokens[0] }).registrations[0];
  assert.equal(reg.registered_by, supA.name);
  assert.equal(reg.registered_at, '2026-06-01T10:00:00Z');
  assert.equal(reg.id, inA[0].id);
});

test('co-supervisors share a classroom: duplicate across them', () => {
  const e = setupEnv();
  const mk = (cid) => [{ id: inA[1].id, method: 'scan', client_ts: 't', client_id: cid }];
  assert.equal(e.call({ action: 'register', token: e.tokens[0], items: mk('a') }).results[0].duplicate, false);
  assert.equal(e.call({ action: 'register', token: e.tokens[1], items: mk('b') }).results[0].duplicate, true);
  assert.equal(e.call({ action: 'classroomStatus', token: e.tokens[1] }).registrations.length, 1);
});

test('selfCode -> selfRegister ok; expired -> bad_code; wrong_room; no names', () => {
  const e = setupEnv();
  const { code, classroom, expires_in } = e.call({ action: 'selfCode', token: e.tokens[0] });
  assert.equal(classroom, supA.classroom);
  assert.equal(code.length, 10);
  assert.equal(expires_in, 30);
  const r = e.call({ action: 'selfRegister', classroom, code, id: inA[2].id });
  assert.deepEqual(r, { ok: true, status: 'ok', duplicate: false, assigned_classroom: '' });
  assert.equal(e.call({ action: 'selfRegister', classroom, code, id: inA[2].id }).duplicate, true);
  const w = e.call({ action: 'selfRegister', classroom, code, id: otherRoom.id });
  assert.equal(w.status, 'wrong_room');
  assert.equal(w.assigned_classroom, otherRoom.assigned_classroom);
  assert.ok(!JSON.stringify(w).includes(otherRoom.name));
  // previous bucket still accepted, two buckets back is not
  e.setNow(Date.parse('2026-06-01T10:01:10Z'));
  assert.equal(e.call({ action: 'selfRegister', classroom, code, id: inA[3].id }).ok, true);
  e.setNow(Date.parse('2026-06-01T10:02:10Z'));
  assert.equal(e.call({ action: 'selfRegister', classroom, code, id: inA[4].id }).error, 'bad_code');
  assert.equal(e.call({ action: 'selfRegister', classroom: 'nope', code, id: inA[4].id }).error, 'bad_code');
  const rows = e.call({ action: 'classroomStatus', token: e.tokens[0] }).registrations;
  assert.ok(rows.some((x) => x.method === 'self' && x.registered_by === 'autoregistro'));
});

test('dashboard counts and report statuses incl. absent', () => {
  const e = setupEnv();
  e.call({ action: 'register', token: e.tokens[0], items: [
    { id: inA[0].id, method: 'scan', client_ts: '2026-06-01T10:00:00Z', client_id: '1' },
    { id: otherRoom.id, method: 'scan', client_ts: '2026-06-01T10:00:01Z', client_id: '2' },
    { id: '999999999', method: 'manual', client_ts: '2026-06-01T10:00:02Z', client_id: '3' },
  ] });
  const d = e.call({ action: 'dashboard', adminKey: e.adminKey });
  assert.deepEqual(d.totals, { students: students.length, registered: 3, wrong_room: 1, unknown: 1, absent: students.length - 2 });
  const roomA = d.classrooms.find((c) => c.classroom === supA.classroom);
  assert.equal(roomA.registered, 3);
  assert.equal(roomA.wrong_room, 1);
  assert.deepEqual(roomA.supervisors, [supervisors[0].name, supervisors[1].name]);
  const rows = e.call({ action: 'report', adminKey: e.adminKey }).rows;
  const st = (id) => rows.find((r) => r.id === id).status;
  assert.equal(st(inA[0].id), 'ok');
  assert.equal(st(otherRoom.id), 'wrong_room');
  assert.equal(st('999999999'), 'unknown');
  assert.equal(st(inA[5].id), 'absent');
});

test('setup replaces data and clears registrations', () => {
  const e = setupEnv();
  e.call({ action: 'register', token: e.tokens[0], items: [{ id: inA[0].id, method: 'scan', client_ts: 't', client_id: '1' }] });
  const r = e.call({ action: 'setup', adminKey: e.adminKey, students, supervisors: [{ name: 'X', email: '', classroom: supA.classroom, expected_students: '5' }] });
  assert.equal(r.supervisors.length, 1);
  assert.equal(e.call({ action: 'report', adminKey: e.adminKey }).rows.filter((x) => x.status !== 'absent').length, 0);
  assert.equal(e.call({ action: 'session', token: e.tokens[0] }).error, 'bad_token');
});

test('setup grows the sheet past its default 1000 rows', () => {
  const env = makeEnv();
  env.ctx.initSecrets();
  const many = Array.from({ length: 1500 }, (_, i) => ({ ...students[i % students.length], id: String(100000000 + i) }));
  const sups = supervisors.map(({ name, email, classroom, expected_students }) => ({ name, email, classroom, expected_students }));
  const res = env.call({ action: 'setup', adminKey: env.props.ADMIN_KEY, students: many, supervisors: sups });
  assert.equal(res.ok, true);
  assert.equal(env.call({ action: 'dashboard', adminKey: env.props.ADMIN_KEY }).totals.students, 1500);
});

test('setRegistration: closed gating, pre-close grace, reopen, setup clears', () => {
  const e = setupEnv();
  const t = e.tokens[0], adminKey = e.adminKey;
  const code = e.call({ action: 'selfCode', token: t });
  assert.equal(e.call({ action: 'dashboard', adminKey }).closed_at, '');
  assert.equal(e.call({ action: 'setRegistration', adminKey: 'bad', open: false }).error, 'bad_admin_key');
  const c = e.call({ action: 'setRegistration', adminKey, open: false });
  assert.equal(c.ok, true);
  assert.equal(e.call({ action: 'dashboard', adminKey }).closed_at, c.closed_at);
  e.setNow(Date.parse('2026-06-01T11:00:00Z'));
  assert.equal(e.call({ action: 'setRegistration', adminKey, open: false }).closed_at, c.closed_at); // keeps first value
  for (const action of ['session', 'classroomStatus', 'selfCode']) {
    assert.equal(e.call({ action, token: t }).error, 'closed', action);
  }
  assert.equal(e.call({ action: 'selfRegister', classroom: supA.classroom, code: code.code, id: inA[0].id }).error, 'closed');
  const r = e.call({ action: 'register', token: t, items: [
    { id: inA[0].id, method: 'scan', client_ts: '2026-06-01T09:59:00Z', client_id: 'p1' },
    { id: inA[1].id, method: 'scan', client_ts: '2026-06-01T10:30:00Z', client_id: 'p2' },
    { id: inA[2].id, method: 'scan', client_ts: 'garbage', client_id: 'p3' },
  ] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.results.map((x) => x.status), ['ok', 'closed', 'closed']);
  assert.equal(e.call({ action: 'report', adminKey }).rows.filter((x) => x.status !== 'absent').length, 1);
  assert.equal(e.call({ action: 'setRegistration', adminKey, open: true }).closed_at, '');
  assert.equal(e.call({ action: 'session', token: t }).ok, true);
  // setup clears the flag
  e.call({ action: 'setRegistration', adminKey, open: false });
  const s2 = e.call({ action: 'setup', adminKey, students, supervisors: [{ name: 'X', email: '', classroom: supA.classroom, expected_students: '5' }] });
  assert.equal(e.call({ action: 'session', token: s2.supervisors[0].token }).started, false);
  assert.equal(e.call({ action: 'dashboard', adminKey }).closed_at, '');
});

test('not started: gated until setRegistration open:true; setup resets', () => {
  const e = setupEnv(false), adminKey = e.adminKey, t = e.tokens[0];
  const s0 = e.call({ action: 'session', token: t });
  assert.equal(s0.ok, true); assert.equal(s0.started, false);
  for (const action of ['classroomStatus', 'selfCode']) assert.equal(e.call({ action, token: t }).error, 'not_started', action);
  const item = { id: inA[0].id, method: 'scan', client_ts: '2026-06-01T09:59:00Z', client_id: 'n1' };
  assert.equal(e.call({ action: 'register', token: t, items: [item] }).error, 'not_started');
  assert.equal(e.call({ action: 'selfRegister', classroom: supA.classroom, code: 'x', id: inA[0].id }).error, 'not_started');
  assert.equal(e.call({ action: 'dashboard', adminKey }).started_at, '');
  const s = e.call({ action: 'setRegistration', adminKey, open: true });
  assert.ok(s.started_at && s.closed_at === '');
  assert.equal(e.call({ action: 'dashboard', adminKey }).started_at, s.started_at);
  assert.equal(e.call({ action: 'session', token: t }).started, true);
  e.call({ action: 'setup', adminKey, students, supervisors: [{ name: 'X', email: '', classroom: supA.classroom, expected_students: '5' }] });
  assert.equal(e.call({ action: 'dashboard', adminKey }).started_at, '');
});
