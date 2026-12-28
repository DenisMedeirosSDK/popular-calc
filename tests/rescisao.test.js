import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/lib/rescisao.js';
import { calcular as salario, centavos } from '../src/lib/salario.js';

const base = { tipo: 'semjusta', salario: 3000, admissao: '2024-03-01', saida: '2026-06-20', aviso: 'indenizado', fgts: 6000 };

test('datas: soma de meses e contagem com os dois dias incluídos', () => {
  assert.equal(R.somarMeses('2024-01-31', 1), '2024-02-29');
  assert.equal(R.somarMeses('2025-11-30', 3), '2026-02-28');
  assert.deepEqual(R.mesesEntre('2025-01-01', '2025-12-31'), { meses: 12, dias: 0 });
  assert.deepEqual(R.mesesEntre('2025-01-10', '2025-02-23'), { meses: 1, dias: 14 });
  assert.equal(R.somarDias('2026-12-20', 33), '2027-01-22');
});

test('avos do décimo terceiro: mês com 15 dias ou mais', () => {
  assert.equal(R.avosDecimo('2020-01-01', 2026, '2026-06-14'), 5);
  assert.equal(R.avosDecimo('2020-01-01', 2026, '2026-06-15'), 6);
  assert.equal(R.avosDecimo('2026-03-17', 2026, '2026-06-30'), 4); // 17 a 31 de março são 15 dias
  assert.equal(R.avosDecimo('2026-03-18', 2026, '2026-06-30'), 3);
  assert.equal(R.avosDecimo('2020-01-01', 2026, '2027-01-22'), 13); // aviso passa para o ano seguinte
});

test('aviso proporcional: 3 dias por ano completo, até 90', () => {
  const dias = (admissao) => R.contagem({ ...base, admissao }).diasAviso;
  assert.equal(dias('2025-06-22'), 30);
  assert.equal(dias('2025-06-21'), 33); // completa um ano no último dia
  assert.equal(dias('2024-03-01'), 36);
  assert.equal(dias('2006-01-01'), 90);
  assert.equal(dias('1990-01-01'), 90);
});

test('demissão sem justa causa, conta completa feita à mão', () => {
  const r = R.calcular({ ...base, vencidas: 1 });
  assert.equal(r.anos, 2);
  assert.equal(r.fim, '2026-07-26'); // 36 dias de aviso
  assert.equal(r.saldo, 2000); // 20 dias
  assert.equal(r.aviso, 3600); // 36 dias
  assert.equal(r.avosDecimo, 7);
  assert.equal(r.decimo, 1750);
  assert.equal(r.avosFerias, 5); // de 01/03 a 26/07: 4 meses e 26 dias
  assert.equal(r.feriasProporcionais, 1666.67); // 1.250 + 416,67
  assert.equal(r.feriasVencidas, 4000);
  assert.equal(r.verbas, 13016.67);
  assert.equal(r.descontos, centavos(155.69 + 133.19)); // INSS do saldo e do décimo terceiro; imposto zero
  assert.equal(r.empresa, 12727.79);
  // FGTS: 6.000 + 8% de (2.000 + 3.600 + 1.750); multa sem o aviso: 6.000 + 8% de (2.000 + 1.500)
  assert.equal(r.contaFgts, 6588);
  assert.equal(r.baseMulta, 6280);
  assert.equal(r.multa, 2512);
  assert.equal(r.saque, 9100);
  assert.equal(r.total, 21827.79);
});

test('regras de cada tipo de saída', () => {
  const de = (tipo, x) => R.calcular({ ...base, tipo, vencidas: 1, ...x });
  const pedido = de('pedido');
  assert.deepEqual([pedido.aviso, pedido.multa, pedido.saque, pedido.fim], [0, 0, 0, '2026-06-20']);
  assert.equal(pedido.decimo, 1500);
  assert.equal(centavos(pedido.empresa - de('pedido', { avisoPedido: 'naocumprido' }).empresa), 3000);
  const acordo = de('acordo');
  assert.equal(acordo.aviso, 1800);
  assert.equal(acordo.multa, 1256);
  assert.equal(acordo.saque, centavos(acordo.contaFgts * 0.8 + 1256));
  assert.equal(acordo.decimo, 1750); // as demais verbas são integrais
  const justa = de('justa');
  assert.deepEqual([justa.decimo, justa.feriasProporcionais, justa.saque], [0, 0, 0]);
  assert.equal(justa.feriasVencidas, 4000); // direito já adquirido
  const termo = R.calcular({ ...base, tipo: 'termo', admissao: '2026-04-01', saida: '2026-06-29', fgts: 480 });
  assert.deepEqual([termo.aviso, termo.multa, termo.avosDecimo, termo.avosFerias], [0, 0, 3, 3]);
  assert.equal(termo.saque, termo.contaFgts);
});

test('aviso trabalhado não projeta o contrato nem paga o aviso à parte', () => {
  const r = R.calcular({ ...base, aviso: 'trabalhado' });
  assert.deepEqual([r.aviso, r.fim, r.avosDecimo], [0, '2026-06-20', 6]);
  assert.equal(r.multa, 2512); // igual: a multa nunca conta o aviso indenizado
});

test('férias: a projeção pode passar de 12 avos, e só o último período vencido é simples', () => {
  assert.equal(R.contagem({ ...base, admissao: '2024-07-01' }).avosFerias, 13); // de 01/07/2025 a 23/07/2026
  const r = R.calcular({ ...base, vencidas: 2 });
  assert.equal(r.feriasVencidas, 4000);
  assert.equal(r.feriasDobro, 8000);
});

test('saldo de salário: mês inteiro vale 30 dias', () => {
  assert.equal(R.diasDeSaldo('2024-01-01', '2026-02-28'), 30);
  assert.equal(R.diasDeSaldo('2024-01-01', '2026-03-31'), 30);
  assert.equal(R.diasDeSaldo('2024-01-01', '2026-03-30'), 30);
  assert.equal(R.diasDeSaldo('2026-03-10', '2026-03-20'), 11);
});

test('INSS e imposto só sobre saldo de salário e décimo terceiro, em separado', () => {
  const r = R.calcular({ ...base, salario: 9000, saida: '2026-06-30', dependentes: 1, vencidas: 1 });
  const s = salario({ salario: 9000, dependentes: 1 });
  assert.deepEqual(r.doSaldo, { inss: s.inss.valor, irrf: s.irrf.valor });
  const d = salario({ salario: r.decimo, dependentes: 1 });
  assert.equal(r.descontos, centavos(s.descontos + d.descontos));
});

test('saque-aniversário libera só a multa; estimativa do FGTS', () => {
  const r = R.calcular({ ...base, aniversario: true });
  assert.equal(r.saque, r.multa);
  // De março/2024 a maio/2026 são 27 meses; décimos: 10/12 + 12/12
  assert.equal(R.estimarFgts({ remuneracao: 3000, admissao: '2024-03-01', saida: '2026-06-20' }), centavos(3000 * 0.08 * (27 + 22 / 12)));
  assert.equal(R.estimarFgts({ remuneracao: 3000, admissao: '2026-06-01', saida: '2026-06-20' }), 0);
});

test('descontos maiores que as verbas não geram valor negativo a receber', () => {
  const r = R.calcular({ ...base, tipo: 'pedido', admissao: '2026-05-20', saida: '2026-06-05', avisoPedido: 'naocumprido', fgts: 0 });
  assert.ok(r.empresa < 0);
  assert.equal(r.receber, 0);
  assert.equal(r.total, 0);
});
