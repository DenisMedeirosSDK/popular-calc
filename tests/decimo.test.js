import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/lib/decimo.js';
import * as S from '../src/lib/salario.js';

test('ano inteiro de R$ 4.000: metade sem desconto, INSS na segunda e imposto zerado', () => {
  const r = D.calcular({ salario: 4000 });
  // INSS: 121,575 + 115,3656 + 1.097,16 × 12% = 368,60
  assert.equal(r.bruto, 4000);
  assert.equal(r.primeira, 2000);
  assert.equal(r.inss.valor, 368.60);
  assert.equal(r.irrf.valor, 0);
  assert.equal(r.segunda, 1631.40);
  assert.equal(r.liquido, 3631.40);
});

test('proporcional: 7/12, com o desconto sobre o valor proporcional', () => {
  const r = D.calcular({ salario: 3000, meses: 7 });
  assert.equal(r.bruto, 1750);
  assert.equal(r.primeira, 875);
  assert.equal(r.inss.valor, 133.19); // 121,575 + 129 × 9%
  assert.equal(r.segunda, 741.81);
});

test('média de extras entra na base', () => {
  assert.equal(D.calcular({ salario: 3000, variaveis: 600, meses: 10 }).bruto, 3000);
});

test('os descontos são os mesmos de um salário igual, com a redução de 2026', () => {
  const r = D.calcular({ salario: 6000, dependentes: 1, pensao: 300 });
  const s = S.calcular({ salario: 6000, dependentes: 1, pensao: 300 });
  assert.equal(r.liquido, s.liquido);
  assert.equal(r.irrf.reducao, 179.75);
});

test('primeira parcela informada muda só a divisão', () => {
  const padrao = D.calcular({ salario: 8000 });
  const outra = D.calcular({ salario: 8000, primeira: 3500 });
  assert.equal(outra.liquido, padrao.liquido);
  assert.equal(S.centavos(outra.segunda - padrao.segunda), 500);
  assert.equal(D.calcular({ salario: 8000, primeira: 0 }).segunda, padrao.liquido);
});

test('as parcelas somam o líquido e a segunda nunca é negativa sem pensão', () => {
  for (let c = 1; c < 3000000; c += 9973)
    for (const meses of [1, 5, 12]) {
      const r = D.calcular({ salario: c / 100, meses });
      assert.equal(S.centavos(r.primeira + r.segunda), r.liquido);
      assert.ok(r.segunda >= 0, `${c / 100} em ${meses} meses: ${r.segunda}`);
    }
});
