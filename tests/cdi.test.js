import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/lib/cdi.js';

const perto = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const dados = { inicial: 10000, aporte: 0, meses: 12, cdi: 0.1365, selic: 0.1375, tr: 0.001686, cdb: 1, lci: 0.9 };

test('taxas publicadas pelo Banco Central em 23/12/2026', () => {
  assert.equal((C.cdiDiario(0.1365) * 100).toFixed(6), '0.050788'); // série 12
  assert.equal((C.poupancaMensal(0.1375, 0.001686) * 100).toFixed(4), '0.6694'); // série 195
});

test('100% do CDI em 12 meses rende o CDI do ano', () => {
  const { cdb } = C.simular(dados);
  perto(cdb.bruto[12], 11365);
  perto(cdb.liquido[12], 10000 + 1365 * 0.825); // 365 dias: 17,5%
});

test('o percentual vale sobre a taxa diária', () => {
  const doze = (1 + C.taxaMensal(0.1365, 1.1)) ** 12 - 1;
  perto(doze, (1 + (1.1365 ** (1 / 252) - 1) * 1.1) ** 252 - 1);
  assert.ok(doze > 0.1365 * 1.1);
});

test('faixas do imposto do CDB por prazo', () => {
  assert.deepEqual([1, 5, 6, 11, 12, 23, 24, 60].map(C.irCdb), [0.225, 0.225, 0.2, 0.2, 0.175, 0.175, 0.15, 0.15]);
});

test('LCI e LCA: 5% nas novas; isento só o depósito antigo', () => {
  const d = { ...dados, aporte: 500 }, novas = C.simular(d).lci, antigas = C.simular({ ...d, letrasAntigas: true }).lci;
  perto(novas.bruto[12] - novas.liquido[12], (novas.bruto[12] - novas.investido[12]) * 0.05);
  const taxa = C.taxaMensal(0.1365, 0.9);
  perto(antigas.liquido[12] - novas.liquido[12], 10000 * ((1 + taxa) ** 12 - 1) * 0.05);
});

test('cada aporte paga imposto pela própria idade', () => {
  const { cdb } = C.simular({ ...dados, aporte: 500, meses: 30 });
  const i = C.taxaMensal(0.1365, 1);
  let esperado = 10000 * (1 + ((1 + i) ** 30 - 1) * 0.85);
  for (let k = 1; k <= 30; k++) esperado += 500 * (1 + ((1 + i) ** (30 - k) - 1) * (1 - C.irCdb(30 - k)));
  perto(cdb.liquido[30], esperado);
  assert.equal(cdb.investido[30], 25000);
});

test('CDB equivalente empata com a LCI', () => {
  for (const meses of [3, 6, 12, 24, 60]) for (const isenta of [false, true]) {
    const cdb = C.cdbEquivalente({ cdi: 0.1365, lci: 0.9, meses, isenta });
    const r = C.simular({ ...dados, meses, cdb, letrasAntigas: isenta });
    perto(r.cdb.liquido[meses], r.lci.liquido[meses]);
  }
});

test('poupança muda de regra com a Selic até 8,5%', () => {
  perto(C.poupancaMensal(0.085, 0), 1.0595 ** (1 / 12) - 1);
  perto(C.poupancaMensal(0.0851, 0), 0.005);
});

test('empate com aportes usa a simulação inteira', () => {
  const d = { ...dados, aporte: 500, meses: 24 }, cdb = C.cdbQueEmpata(d), r = C.simular({ ...d, cdb });
  perto(r.cdb.liquido[24], r.lci.liquido[24]);
  assert.ok(cdb > C.cdbEquivalente(d)); // aportes recentes pagam mais imposto no CDB
  perto(C.cdbQueEmpata({ ...d, aporte: 0 }), C.cdbEquivalente(d));
});

test('com a Selic baixa, a simulação considera TR zero', () => {
  const r = C.simular({ ...dados, cdi: 0.049, selic: 0.05 });
  perto(r.poupanca.liquido[12], 10350);
});
