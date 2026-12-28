import test from 'node:test';
import assert from 'node:assert/strict';
import { analisar, comparar, consumo } from '../src/lib/whey.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const a = analisar({ peso: 900, porcao: 30, proteina: 21, preco: 134.9 });
const b = analisar({ peso: 1000, porcao: 40, proteina: 24, preco: 129.9 });

test('pacote de 900 g com 21 g de proteína por dose de 30 g', () => {
  perto(a.teor, 0.7);
  perto(a.total, 630);
  perto(a.doses, 30);
  assert.equal(a.por100g.toFixed(2), '21.41');
  assert.equal(a.porDose.toFixed(2), '4.50');
  assert.equal(a.porQuilo.toFixed(2), '149.89');
});

test('cupom reduz o preço pago', () => {
  const c = analisar({ peso: 900, porcao: 30, proteina: 21, preco: 200, cupom: 0.1 });
  perto(c.pago, 180);
  perto(c.por100g, 180 / 6.3);
});

test('o pacote mais barato pode ter a proteína mais cara', () => {
  const r = comparar(a, b);
  assert.ok(b.pago < a.pago);
  assert.equal(r.melhor, 0);
  assert.equal(comparar(b, a).melhor, 1);
  perto(r.diferenca, 21.65 - 13490 / 630);
});

test('no preço de empate, os dois custam o mesmo', () => {
  const novo = analisar({ peso: 1000, porcao: 40, proteina: 24, preco: comparar(a, b).precoEmpate });
  perto(novo.por100g, a.por100g);
  assert.equal(comparar(a, novo).melhor, null);
});

test('consumo por dia', () => {
  const c = consumo(a, 21);
  perto(c.po, 30);
  perto(c.dias, 30);
  perto(c.mes, 134.9);
});
