import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../src/lib/ferias.js';
import { centavos, irrf } from '../src/lib/salario.js';

test('30 dias de R$ 3.000: férias, um terço e INSS; imposto zerado', () => {
  const r = V.calcular({ salario: 3000 });
  assert.equal(r.ferias, 3000);
  assert.equal(r.terco, 1000);
  assert.equal(r.inss.valor, 368.60); // sobre R$ 4.000
  assert.equal(r.irrf.valor, 0);
  assert.equal(r.liquido, 3631.40);
  assert.equal(r.fgts, 320);
});

test('venda de 10 dias: abono sem desconto; terço do abono só no imposto', () => {
  const r = V.calcular({ salario: 6000, vender: true });
  assert.deepEqual([r.descanso, r.vendidos], [20, 10]);
  assert.deepEqual([r.ferias, r.terco, r.abono, r.tercoAbono], [4000, 1333.33, 2000, 666.67]);
  assert.equal(r.salario, 5333.33);
  assert.equal(r.tributavel, 6000);
  // INSS: 411,1122 + (5.333,33 − 4.354,27) × 14% = 548,18. IR com o desconto simplificado de R$ 607,20:
  // 5.392,80 × 27,5% − 908,73 − 179,75 = 394,54
  assert.equal(r.inss.valor, 548.18);
  assert.equal(r.irrf.valor, 394.54);
  assert.equal(r.liquido, 7057.28);
});

test('vender não muda o bruto do recibo, só diminui os descontos', () => {
  for (const salario of [1621, 3000, 6000, 15000]) {
    const sem = V.calcular({ salario }), com = V.calcular({ salario, vender: true });
    assert.ok(Math.abs(sem.bruto - com.bruto) <= 0.02);
    assert.ok(com.descontos <= sem.descontos);
  }
});

test('faltas diminuem o direito e um terço continua divisível', () => {
  for (const [direito, vendidos] of [[30, 10], [24, 8], [18, 6], [12, 4]]) {
    const r = V.calcular({ salario: 3000, direito, vender: true });
    assert.equal(r.vendidos, vendidos);
    assert.equal(r.descanso, direito - vendidos);
    assert.equal(r.ferias, (direito - vendidos) * 100);
  }
});

test('período dividido, extras e adiantamento do décimo terceiro', () => {
  const r = V.calcular({ salario: 3000, variaveis: 600, dias: 15, adiantar13: true });
  assert.equal(r.ferias, 1800);
  assert.equal(r.decimo, 1800);
  assert.equal(r.total, centavos(r.liquido + 1800)); // o adiantamento não tem desconto
});

test('dependentes e pensão entram no imposto das férias', () => {
  const r = V.calcular({ salario: 9000, dependentes: 2, pensao: 1000 });
  assert.equal(r.irrf.valor, irrf({ salario: 12000, inss: 988.09, dependentes: 2, pensao: 1000 }).valor);
  assert.equal(r.descontos, centavos(988.09 + r.irrf.valor + 1000));
});
