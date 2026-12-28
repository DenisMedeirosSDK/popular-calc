import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/lib/conversor.js';
import * as F from '../src/lib/formato.js';

const perto = (a, b, tol = 1e-10) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('valores conhecidos', () => {
  perto(C.equivalente(0.01, 'mes', 'ano', 365), 0.12682503013196977);
  perto(C.equivalente(0.21, 'ano', 'semestre', 365), 0.1); // 1,1² = 1,21
  perto(C.equivalente(0.1, 'semestre', 'ano', 365), 0.21);
  perto(C.equivalente(0.02, 'mes', 'bimestre', 365), 0.0404);
  perto(C.equivalente(0.15, 'ano', 'dia', 252), Math.pow(1.15, 1 / 252) - 1);
});

test('nominal: 12% ao ano com capitalização mensal = 1% ao mês = 12,68% ao ano', () => {
  const n = { taxa: 0.12, de: 'ano', base: 365, tipo: 'nominal', capitalizacao: 'mes' };
  perto(C.converter({ ...n, para: 'mes' }), 0.01);
  perto(C.converter({ ...n, para: 'ano' }), 0.12682503013196977);
});

test('nominal com capitalização igual ao período é a própria efetiva', () => {
  for (const p of C.PERIODOS)
    perto(C.converter({ taxa: 0.05, de: p, para: p, base: 360, tipo: 'nominal', capitalizacao: p }), 0.05);
});

test('ida e volta devolve a taxa em todos os períodos e bases', () => {
  for (const base of [252, 360, 365]) for (const de of C.PERIODOS) for (const para of C.PERIODOS)
    perto(C.equivalente(C.equivalente(0.013, de, para, base), para, de, base), 0.013);
});

test('proporcional só multiplica', () => {
  perto(C.proporcional(0.01, 'mes', 'ano', 365), 0.12);
  perto(C.proporcional(0.12, 'ano', 'dia', 360), 0.12 / 360);
});

test('a base só afeta contas com dia', () => {
  assert.equal(C.equivalente(0.01, 'mes', 'ano', 252), C.equivalente(0.01, 'mes', 'ano', 365));
  assert.notEqual(C.equivalente(0.1, 'ano', 'dia', 252), C.equivalente(0.1, 'ano', 'dia', 365));
});

test('formato de taxas', () => {
  assert.equal(F.taxa(0.12682503), '12,6825%');
  assert.equal(F.taxa(0.000261158), '0,026116%');
  assert.equal(F.taxa(0), '0%');
  assert.equal(F.porcentoCurto(61.051), '61,1%');
  assert.equal(F.porcentoCurto(2500), '2.500%');
});
