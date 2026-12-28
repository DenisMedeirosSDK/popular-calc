import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../src/lib/juros-compostos.js';
import * as T from '../src/lib/taxas.js';
import * as F from '../src/lib/formato.js';

const perto = (a, b, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const fim = (e) => J.simular(e).at(-1);

test('sem aporte: 1.000 a 1% ao mês por 12 meses = 1.126,83', () => {
  assert.equal(fim({ inicial: 1000, aporte: 0, taxaMensal: 0.01, meses: 12 }).saldo.toFixed(2), '1126.83');
});

test('só aportes: 100 por mês a 1% por 12 meses = 1.268,25', () => {
  assert.equal(fim({ inicial: 0, aporte: 100, taxaMensal: 0.01, meses: 12 }).saldo.toFixed(2), '1268.25');
});

test('simulação bate com a fórmula fechada', () => {
  for (const inicial of [0, 1000, 250000])
    for (const aporte of [0, 300])
      for (const i of [0.001, 0.0079741, 0.05])
        for (const n of [1, 13, 360]) {
          const f = Math.pow(1 + i, n);
          perto(fim({ inicial, aporte, taxaMensal: i, meses: n }).saldo, inicial * f + aporte * (f - 1) / i);
        }
});

test('taxa zero: o saldo é só o que foi investido', () => {
  const l = fim({ inicial: 500, aporte: 100, taxaMensal: 0, meses: 24 });
  assert.equal(l.saldo, 2900);
  assert.equal(l.juros, 0);
});

test('conversão de taxas: equivalente, não proporcional', () => {
  perto(T.mensalParaAnual(0.01), 0.12682503013196977);
  perto(T.anualParaMensal(0.12), 0.009488792934583046);
  for (const a of [0, 0.05, 0.1375, 10]) perto(T.mensalParaAnual(T.anualParaMensal(a)), a);
});

test('taxa anual por 12 meses rende exatamente a taxa anual', () => {
  perto(fim({ inicial: 1000, aporte: 0, taxaMensal: T.anualParaMensal(0.1), meses: 12 }).saldo, 1100);
});

test('porAno: último período parcial e juros somam o total', () => {
  const l = J.simular({ inicial: 1000, aporte: 50, taxaMensal: 0.01, meses: 27 });
  const anos = J.porAno(l);
  assert.deepEqual(anos.map((x) => x.mes), [12, 24, 27]);
  perto(anos.reduce((s, x) => s + x.jurosPeriodo, 0), l.at(-1).juros);
});

test('marcos', () => {
  const l = J.simular({ inicial: 1000, aporte: 0, taxaMensal: 0.01, meses: 100 });
  assert.equal(J.mesJurosSuperamInvestido(l), 70); // 1,01^70 = 2,007
  assert.equal(J.mesJurosSuperamAporte(l, 0), null);
  const c = J.simular({ inicial: 0, aporte: 100, taxaMensal: 0.01, meses: 100 });
  assert.equal(J.mesJurosSuperamAporte(c, 100), 71);
  assert.equal(J.mesJurosSuperamInvestido(l.slice(0, 10)), null);
});

test('valor de hoje desconta a inflação', () => perto(J.valorDeHoje(1100, 0.1, 12), 1000));

test('leitura de números brasileiros', () => {
  assert.equal(F.ler('1.234,56'), 1234.56);
  assert.equal(F.ler('R$ 1.000'), 1000);
  assert.equal(F.ler('0.8', { milhar: false }), 0.8);
  assert.equal(F.ler('1.125', { milhar: false }), 1.125);
  assert.equal(F.ler('10,5'), 10.5);
  assert.equal(F.ler(''), null);
  assert.ok(Number.isNaN(F.ler('abc')));
  assert.ok(Number.isNaN(F.ler('1,2,3')));
});

test('prazo por extenso', () => {
  assert.equal(F.prazo(1), '1 mês');
  assert.equal(F.prazo(12), '1 ano');
  assert.equal(F.prazo(27), '2 anos e 3 meses');
});

test('moeda curta para eixos e rótulos', () => {
  const c = (v) => F.moedaCurta(v).replace(/\u00a0/g, ' ');
  assert.deepEqual([0, 2.5, 672.24, 999.7, 2110.82, 80000].map(c), ['R$ 0', 'R$ 2,50', 'R$ 672', 'R$ 1.000', 'R$ 2,1 mil', 'R$ 80 mil']);
});
