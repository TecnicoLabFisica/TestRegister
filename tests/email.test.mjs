import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// i18n-es.js declares `var ES`, which becomes a property of the context.
const ctx = vm.createContext({});
vm.runInContext(readFileSync(new URL('../site/js/i18n-es.js', import.meta.url), 'utf8'), ctx);
const ES = ctx.ES;

const details = {
  exam: 'Prueba Bimestral 9', subject: 'Fisica Demo (FIS000)', dateText: 'viernes, 5 de diciembre de 2026',
  start: '11h00', end: '13h00', duration: '90', pickupBy: '10h50', pickupPlace: 'Laboratorio Demo',
  contact: 'https://example.test/chat', signature: 'Firma Demo\nCargo Demo'
};
const single = { group: false, greeting: 'Estimado Prof. Demo Uno', room: 'E1/P1/Aula 01', n: 30,
  people: [{ prof: 'Prof. Demo Uno', link: 'https://example.test/supervisor.html?t=AAA' }], details };
const group = { group: true, greeting: 'Estimados profesores', room: 'E1/P1/Auditorio 9', n: 80,
  people: [{ prof: 'Prof. Demo Uno', link: 'https://example.test/supervisor.html?t=AAA' },
           { prof: 'Prof. Demo Dos', link: 'https://example.test/supervisor.html?t=BBB' }], details };

test('subject format', () => {
  assert.equal(ES.email.subject(single), 'Supervisión de la Prueba Bimestral 9 – Fisica Demo (FIS000) – E1/P1/Aula 01');
});

test('single body: greeting, link, usted wording, no undefined', () => {
  const b = ES.email.body(single);
  assert.ok(b.startsWith('Estimado Prof. Demo Uno:'));
  assert.ok(b.includes('https://example.test/supervisor.html?t=AAA'));
  assert.ok(b.includes('usted decida'));
  assert.ok(b.includes('«Escanear carnet»'));
  assert.ok(b.includes('«ID de estudiante (9 dígitos)»'));
  assert.ok(b.includes('«QR»'));
  assert.ok(!b.includes('Supervisores asignados'));
  assert.ok(b.includes('Firma Demo\nCargo Demo'));
  assert.ok(!/undefined|null|NaN/.test(b));
});

test('group body: every link, plural greeting, coordination line', () => {
  const b = ES.email.body(group);
  assert.ok(b.startsWith('Estimados profesores:'));
  assert.ok(b.includes('Prof. Demo Uno: https://example.test/supervisor.html?t=AAA'));
  assert.ok(b.includes('Prof. Demo Dos: https://example.test/supervisor.html?t=BBB'));
  assert.ok(b.includes('Basta con que uno de los dos')); // 2 supervisors
  assert.ok(!b.includes('al menos dos'));
  assert.ok(b.includes('respondan a todos en este correo para coordinar'));
  const three = ES.email.body({ ...group, people: [...group.people, { prof: 'Prof. Demo Tres', link: 'https://example.test/supervisor.html?t=CCC' }] });
  assert.ok(three.includes('basta con que al menos dos profesores'));
  assert.ok(b.includes('Supervisores asignados: 2'));
  assert.ok(!b.includes('usted'));
  assert.ok(!/undefined|null|NaN/.test(b));
});

test('empty contact leaves out WhatsApp', () => {
  for (const d of [single, group]) {
    const b = ES.email.body({ ...d, details: { ...details, contact: '' } });
    assert.ok(!b.includes('WhatsApp'));
    assert.ok(b.includes('responder a este correo.'));
  }
  assert.ok(ES.email.body(single).includes('WhatsApp:\nhttps://example.test/chat'));
});
