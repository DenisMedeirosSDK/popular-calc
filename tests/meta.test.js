import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/lib/meta.js';
import { simular } from '../src/lib/juros-compostos.js';

const perto = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('sem juros: 12.000 em 12 meses = 1.000 por mês', () => {
  assert.equal(M.aporteNecessario({ meta: 12000, inicial: 0, taxaMensal: 0, meses: 12 }), 1000);
  assert.equal(M.aporteNecessario({ meta: 12000, inicial: 6000, taxaMensal: 0, meses: 12 }), 500);
});

test('inverte a conta conhecida: 1.268,25 a 1% em 12 meses = 100 por mês', () => {
  assert.equal(M.aporteNecessario({ meta: 1268.2503, inicial: 0, taxaMensal: 0.01, meses: 12 }).toFixed(2), '100.00');
});

test('o aporte calculado chega exatamente à meta, e o tempo devolve o mesmo prazo', () => {
  for (const inicial of [0, 5000])
    for (const taxaMensal of [0, 0.0001, 0.008, 0.02])
      for (const inflacaoAnual of [0, 0.045])
        for (const meses of [1, 13, 60, 240]) {
          const base = { meta: 80000, inicial, taxaMensal, inflacaoAnual };
          const aporte = M.aporteNecessario({ ...base, meses });
          if (!aporte) continue;
          perto(simular({ inicial, aporte, taxaMensal, meses }).at(-1).saldo, M.metaCorrigida(80000, inflacaoAnual, meses));
          assert.equal(M.tempoNecessario({ ...base, aporte }), meses);
        }
});

test('valor guardado que chega sozinho pede aporte zero', () => {
  assert.equal(M.aporteNecessario({ meta: 1000, inicial: 900, taxaMensal: 0.02, meses: 12 }), 0);
  assert.equal(M.tempoNecessario({ meta: 1000, inicial: 900, aporte: 0, taxaMensal: 0.02 }), 6); // 900 × 1,02^6 = 1.013
});

test('meta inalcançável devolve null; meta já atingida devolve 0', () => {
  assert.equal(M.tempoNecessario({ meta: 1000, inicial: 0, aporte: 0, taxaMensal: 0.01 }), null);
  assert.equal(M.tempoNecessario({ meta: 1e6, inicial: 0, aporte: 10, taxaMensal: 0, inflacaoAnual: 0.05 }), null);
  assert.equal(M.tempoNecessario({ meta: 1000, inicial: 1000, aporte: 0, taxaMensal: 0 }), 0);
});

test('alternativas não repetem nem passam do limite', () => {
  assert.deepEqual(M.alternativas(60, Math.round, 720), [30, 45, 60, 90, 120]);
  assert.deepEqual(M.alternativas(1, Math.round, 720), [1, 2]);
  assert.deepEqual(M.alternativas(600, Math.round, 720), [300, 450, 600]);
});
