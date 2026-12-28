import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/lib/salario.js';
import { TABELAS } from '../src/data/tabelas-trabalho.js';

/* Exemplos publicados pela Receita Federal ("Exemplos de Aplicação da Lei 15.270/2025"), com o INSS que ela informa. */
test('exemplos oficiais da Receita Federal', () => {
  const casos = [
    { salario: 3036, inss: 257.73, simplificado: true, tabela: 0, reducao: 0, valor: 0 },
    { salario: 4000, inss: 373.41, simplificado: true, tabela: 114.76, reducao: 114.76, valor: 0 },
    { salario: 5000, inss: 509.60, simplificado: true, tabela: 312.89, reducao: 312.89, valor: 0 },
    { salario: 6000, inss: 649.60, simplificado: false, tabela: 562.63, reducao: 179.75, valor: 382.88 },
    { salario: 7607.20, inss: 0, simplificado: true, tabela: 1016.27, reducao: 0, valor: 1016.27 },
  ];
  for (const { salario, inss, ...esperado } of casos) {
    const r = S.irrf({ salario, inss });
    for (const k in esperado) assert.equal(r[k], esperado[k], `${salario}: ${k}`);
  }
});

test('INSS progressivo, faixa a faixa e com teto', () => {
  assert.equal(S.inss(1621).valor, 121.58);
  assert.equal(S.inss(3000).valor, 248.60); // 121,575 + 115,3656 + 97,16 × 12%
  assert.equal(S.inss(8475.55).valor, 988.09);
  assert.equal(S.inss(50000).valor, 988.09);
  assert.equal(S.inss(1000).faixas[1].valor, 0);
});

test('salário completo de R$ 6.000', () => {
  const r = S.calcular({ salario: 6000 });
  // INSS: 121,575 + 115,3656 + 174,1716 + 1.645,73 × 14% = 641,51. IR: (6.000 − 641,51) × 27,5% − 908,73 − 179,75
  assert.equal(r.inss.valor, 641.51);
  assert.equal(r.irrf.valor, 385.10);
  assert.equal(r.liquido, 4973.39);
  assert.equal(r.fgts, 480);
});

test('dependentes e pensão diminuem o imposto; outros descontos não', () => {
  const base = S.calcular({ salario: 9000 });
  const dep = S.calcular({ salario: 9000, dependentes: 2 });
  assert.ok(Math.abs(base.irrf.valor - dep.irrf.valor - 2 * 189.59 * 0.275) < 0.011); // cada imposto é arredondado
  const pensao = S.calcular({ salario: 9000, pensao: 1000 });
  assert.equal(S.centavos(base.irrf.valor - pensao.irrf.valor), 275);
  const outros = S.calcular({ salario: 9000, outros: 1000 });
  assert.equal(outros.irrf.valor, base.irrf.valor);
  assert.equal(S.centavos(base.liquido - outros.liquido), 1000);
});

test('o líquido nunca cai quando o bruto sobe', () => {
  for (const extras of [{}, { dependentes: 3 }, { pensao: 800 }]) {
    let antes = -Infinity;
    for (let c = 0; c <= 1200000; c += 37) {
      const { liquido } = S.calcular({ salario: c / 100, ...extras });
      assert.ok(liquido >= antes - 0.011, `caiu em ${c / 100}`); // arredondamento de cada parcela: até 1 centavo
      antes = liquido;
    }
  }
});

test('bruto para um líquido desejado', () => {
  for (const extras of [{}, { dependentes: 2, pensao: 700, outros: 300 }])
    for (const l of [0.01, 1500, 4498.49, 5000, 6200, 30000, 1e9]) {
      const bruto = S.brutoPara(l, extras);
      const r = S.calcular({ salario: bruto, ...extras });
      assert.ok(r.liquido >= l && r.liquido - l <= 0.02, `${l}: ${bruto} -> ${r.liquido}`);
    }
});

test('tabelas coerentes entre as faixas', () => {
  const f = TABELAS.irrf.faixas;
  for (let i = 1; i < f.length; i++)
    assert.ok(Math.abs(f[i - 1].ate * (f[i].aliquota - f[i - 1].aliquota) - (f[i].deduzir - f[i - 1].deduzir)) < 0.02);
  const r = TABELAS.irrf.reducao;
  assert.ok(Math.abs(r.constante - r.fator * r.parcialAte) < 0.01);
  assert.ok(Math.abs(r.constante - r.fator * r.totalAte - r.maxima) < 0.01);
});
