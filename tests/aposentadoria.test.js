import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/lib/aposentadoria.js';

const perto = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);
const base = { patrimonio: 30000, aporte: 800, retirada: 5000, taxa: 0.004, mesesJuntar: 360, mesesUsar: 300 };

test('taxa real desconta a inflação', () => {
  perto(A.taxaReal(0.01, 0), 0.01);
  perto(A.taxaReal(Math.pow(1.05, 1 / 12) - 1, 0.05), 0);
  assert.ok(A.taxaReal(0.001, 0.1) < 0);
});

test('patrimônio necessário: 12 retiradas de 1.000 a 1% = 11.255,08; sem juros = 12.000', () => {
  assert.equal(A.patrimonioNecessario(1000, 0.01, 12).toFixed(2), '11255.08');
  assert.equal(A.patrimonioNecessario(1000, 0, 12), 12000);
  perto(A.retiradaPossivel(A.patrimonioNecessario(1000, 0.01, 12), 0.01, 12), 1000);
});

test('patrimônio perpétuo rende a retirada e não diminui', () => {
  assert.equal(A.patrimonioPerpetuo(1000, 0.005), 200000);
  assert.equal(A.patrimonioPerpetuo(1000, 0), null);
  const l = A.projetar({ patrimonio: 200000, aporte: 0, retirada: 1000, taxa: 0.005, mesesJuntar: 0, mesesUsar: 600 });
  perto(l.at(-1).saldo, 200000);
});

test('com o aporte necessário, o dinheiro acaba exatamente no fim do plano', () => {
  for (const taxa of [-0.002, 0, 1e-16, 0.004, 0.02])
    for (const mesesJuntar of [1, 120, 480]) {
      const p = { ...base, patrimonio: 0, taxa, mesesJuntar };
      const r = A.planejar({ ...p, aporte: A.planejar(p).aporteNecessario });
      assert.equal(r.duraAte, null);
      perto(r.acumulado, r.necessario);
      assert.ok(Math.abs(r.linhas.at(-1).saldo) < 1, `sobra ${r.linhas.at(-1).saldo}`);
    }
});

test('aporte menor acaba antes; maior sobra; o saldo nunca fica negativo', () => {
  const certo = A.planejar(base).aporteNecessario;
  const pouco = A.planejar({ ...base, aporte: certo * 0.8 }), muito = A.planejar({ ...base, aporte: certo * 1.2 });
  assert.ok(pouco.duraAte > 360 && pouco.duraAte < 660);
  assert.ok(pouco.linhas.every((l) => l.saldo >= 0));
  assert.equal(muito.duraAte, null);
  assert.ok(muito.linhas.at(-1).saldo > 0);
});

test('conta direta: 10.000 sem juros, 1.000 por mês, dura 10 meses', () => {
  const r = A.planejar({ patrimonio: 10000, aporte: 0, retirada: 1000, taxa: 0, mesesJuntar: 0, mesesUsar: 24 });
  assert.equal(r.duraAte, 10);
  assert.equal(r.aporteNecessario, null);
});

test('retirada possível dura exatamente até o fim', () => {
  const r = A.planejar(base), s = A.planejar({ ...base, retirada: r.retiradaPossivel });
  assert.equal(s.duraAte, null);
  assert.ok(Math.abs(s.linhas.at(-1).saldo) < 1);
});

test('porAno fecha com o saldo', () => {
  const r = A.planejar(base), a = A.porAno(r.linhas);
  assert.equal(a.length, 55);
  let saldo = base.patrimonio;
  for (const l of a) { saldo += l.aporte + l.rendimento - l.retirada; perto(saldo, l.saldo, 1e-6); }
});
