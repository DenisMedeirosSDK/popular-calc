import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/lib/financiamento.js';

const perto = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const soma = (ls, k) => ls.reduce((s, l) => s + l[k], 0);

test('Price: 10.000 a 1% em 12 vezes = 888,49', () => {
  assert.equal(F.parcelaPrice(10000, 0.01, 12).toFixed(2), '888.49');
  const l = F.simular({ valor: 10000, taxaMensal: 0.01, meses: 12, sistema: 'price' });
  for (const x of l) perto(x.parcela, 888.4878867834);
});

test('SAC: 12.000 a 1% em 12 vezes vai de 1.120 a 1.010, com 780 de juros', () => {
  const r = F.resumir(F.simular({ valor: 12000, taxaMensal: 0.01, meses: 12, sistema: 'sac' }));
  perto(r.primeira, 1120); perto(r.ultima, 1010); perto(r.juros, 780); perto(r.total, 12780);
});

test('a amortização soma o valor financiado e o saldo termina em zero', () => {
  for (const sistema of ['sac', 'price'])
    for (const taxaMensal of [0, 0.0001, 0.008, 0.05, 0.2211])
      for (const meses of [2, 13, 360, 720])
        for (const extra of [0, 150]) {
          const l = F.simular({ valor: 240000, taxaMensal, meses, sistema, extra });
          perto(soma(l, 'amortizacao') + soma(l, 'extra'), 240000);
          assert.equal(l.at(-1).saldo, 0);
          assert.ok(l.every((x) => x.extra >= -1e-6 && x.extra <= extra + 1e-6 && x.parcela > 0));
        }
});

test('bate com a conta direta, mês a mês, com e sem extra', () => {
  const valor = 240000, i = 0.0083, n = 360;
  for (const sistema of ['sac', 'price'])
    for (const extra of [0, 500]) {
      const fixa = (valor * i) / (1 - Math.pow(1 + i, -n));
      let saldo = valor;
      for (const l of F.simular({ valor, taxaMensal: i, meses: n, sistema, extra })) {
        const juros = saldo * i;
        perto(l.juros, juros, 1e-6);
        saldo -= Math.min(saldo, (sistema === 'sac' ? valor / n : fixa - juros) + extra);
        assert.ok(Math.abs(l.saldo - saldo) < 0.01);
      }
    }
});

test('SAC paga menos juros; sem juros, os sistemas são iguais', () => {
  const r = (sistema, taxaMensal) => F.resumir(F.simular({ valor: 50000, taxaMensal, meses: 48, sistema }));
  assert.ok(r('sac', 0.015).juros < r('price', 0.015).juros);
  assert.ok(r('sac', 0.015).primeira > r('price', 0.015).primeira);
  assert.equal(r('sac', 0).juros, 0);
  perto(r('sac', 0).primeira, r('price', 0).primeira);
});

test('extra encurta o prazo; extra maior que a dívida quita na primeira parcela', () => {
  for (const sistema of ['sac', 'price']) {
    const s = (extra) => F.simular({ valor: 10000, taxaMensal: 0.01, meses: 24, sistema, extra });
    assert.ok(s(200).length < 24);
    assert.ok(F.resumir(s(200)).juros < F.resumir(s(0)).juros);
    assert.equal(s(50000).length, 1);
    perto(F.resumir(s(50000)).total, 10100);
  }
});

test('porAno soma parcelas e aceita ano incompleto', () => {
  const l = F.simular({ valor: 10000, taxaMensal: 0.01, meses: 27, sistema: 'sac' }), a = F.porAno(l);
  assert.deepEqual(a.map((x) => x.mes), [12, 24, 27]);
  perto(soma(a, 'parcela'), soma(l, 'parcela'));
});

test('cruzamento das parcelas', () => {
  const s = (sistema, taxaMensal) => F.simular({ valor: 12000, taxaMensal, meses: 12, sistema });
  // Price = 1.066,19; SAC no mês k = 1.120 − 10(k−1), então k = 7 (1.060)
  assert.equal(F.mesSacFicaMenor(s('sac', 0.01), s('price', 0.01)), 7);
  assert.equal(F.mesSacFicaMenor(s('sac', 0), s('price', 0)), null);
});
