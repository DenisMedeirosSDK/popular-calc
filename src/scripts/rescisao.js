/* Tela da calculadora de rescisão. */
import * as R from '../lib/rescisao.js';
import { centavos } from '../lib/salario.js';
import * as F from '../lib/formato.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { avisarAno } from '../lib/passos-salario.js';
import { $, el, tabela, frases, marcarDesatualizado } from '../lib/tela.js';

const MAX_MESES = 720, DIAS_PARA_PAGAR = 10, MAX_EXPERIENCIA = 90;
const estado = {
  tipo: 'semjusta', admissao: '2023-03-06', saida: '2026-10-20', salario: 3000, variaveis: 0,
  aviso: 'indenizado', avisoPedido: 'cumprido', vencidas: 0, decimoRecebido: 0, fgts: null, aniversario: 'nao', dependentes: 0, outros: 0,
};
const form = criarFormulario(estado, calcular, {
  escolhas: {
    tipo: Object.keys(R.TIPOS), aviso: ['indenizado', 'trabalhado'], avisoPedido: ['cumprido', 'naocumprido'], aniversario: ['nao', 'sim'],
  },
});
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };
const inteiro = (v) => (Number.isInteger(v) ? '' : 'Use um número inteiro.');

const rescisao = (mudancas) => R.calcular({ ...estado, aniversario: estado.aniversario === 'sim', ...mudancas });
const datasValidas = () => estado.saida >= estado.admissao;

form.campo('admissao', { data: true, chave: 'ad', reler: ['saida', 'vencidas'] });
form.campo('saida', {
  data: true, chave: 'sa', reler: ['vencidas'],
  validar: (v) => {
    if (v < estado.admissao) return 'Use uma data depois da entrada.';
    return R.mesesEntre(estado.admissao, v).meses > MAX_MESES ? 'Use um contrato de até 60 anos.' : '';
  },
});
form.campo('salario', { ...reais, chave: 's', erroZero: 'Informe o salário bruto.' });
form.campo('variaveis', { ...reais, chave: 'va', omitir: 0 });
form.campo('vencidas', {
  chave: 've', omitir: 0, max: 60, erroMax: 'Confira o número de períodos.',
  validar: (v) => {
    if (inteiro(v) || !datasValidas()) return inteiro(v);
    const { anos } = R.contagem(estado);
    return v > anos ? (anos ? `Neste contrato, são no máximo ${anos}.` : 'Ainda não há um ano completo de trabalho. Use 0.') : '';
  },
});
form.campo('decimoRecebido', { ...reais, chave: 'dr', omitir: 0 });
form.campo('fgts', { ...reais, chave: 'fg', opcional: true });
form.campo('dependentes', { chave: 'd', omitir: 0, max: 30, erroMax: 'Use até 30 dependentes.', validar: inteiro });
form.campo('outros', { ...reais, chave: 'o', omitir: 0 });

const data = (iso) => iso.split('-').reverse().join('/');
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const dinheiro = (linhas) => linhas.filter(([, v, sempre]) => v || sempre).map(([nome, v]) => [nome, F.moeda(v || 0)]);

function calcular() {
  const regra = R.TIPOS[estado.tipo];
  $('bloco-aviso').hidden = !regra.aviso;
  $('bloco-aviso-pedido').hidden = estado.tipo !== 'pedido';
  $('bloco-aniversario').hidden = !regra.saque;
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const r = rescisao(), tempo = R.mesesEntre(estado.admissao, estado.saida);
  avisarAno(Number(estado.saida.slice(0, 4)));
  $('principal').textContent = F.moeda(r.receber);
  $('frase').textContent = `${regra.nome}, com ${tempo.meses ? F.prazo(tempo.meses) : plural(tempo.dias, 'dia', 'dias')} de trabalho. O pagamento deve sair até ${data(R.somarDias(estado.saida, DIAS_PARA_PAGAR))}.`;
  $('fgts-sacar').textContent = F.moeda(r.saque);
  $('tudo').textContent = F.moeda(r.total);

  tabela($('tabela-verbas'), ['', 'Valor'], dinheiro([
    [`Saldo de salário, ${plural(r.dias, 'dia', 'dias')}`, r.saldo, true],
    [`Aviso prévio, ${r.diasAviso} dias${regra.aviso === 0.5 ? ' pela metade' : ''}`, r.aviso],
    [`Décimo terceiro, ${r.avosDecimo}/12`, r.decimo],
    ['Férias vencidas, com um terço', r.feriasVencidas],
    [`Férias em dobro, ${plural(estado.vencidas - 1, 'período', 'períodos')}`, r.feriasDobro],
    [`Férias proporcionais, ${r.avosFerias}/12, com um terço`, r.feriasProporcionais],
    ['INSS', -(r.doSaldo.inss + r.doDecimo.inss), true], ['Imposto de renda', -(r.doSaldo.irrf + r.doDecimo.irrf), true],
    ['Aviso não cumprido, 30 dias', -r.descontoAviso], ['Décimo terceiro já recebido', -r.decimoRecebido], ['Outros descontos', -r.outros],
    ['A empresa paga', r.empresa, true],
  ]), 1);

  tabela($('tabela-fgts'), ['', 'Valor'], dinheiro([
    [estado.fgts === null ? 'Saldo estimado, sem juros' : 'Saldo informado', r.depositado, true],
    ['Depósitos do acerto', r.depositoFinal, true],
    [`Multa de ${regra.multa * 100}%`, r.multa],
    ['Fica na conta do FGTS', centavos(r.saque - r.contaFgts - r.multa)],
    ['Para sacar', r.saque, true],
  ]), 1);

  desenharFrases(r, regra);
  desenharTipos(r);
  desenharDetalhes(r);
  form.salvarEndereco();
}

function desenharFrases(r, regra) {
  const itens = [];
  if (r.empresa < 0) itens.push([`Os descontos passam das verbas em ${F.moeda(-r.empresa)}`, '. Por isso, não há valor a receber da empresa. Confira o cálculo dela antes de aceitar qualquer cobrança.']);
  if (estado.fgts === null) itens.push(['O FGTS é uma estimativa', ', feita com o salário atual. O valor certo está no aplicativo FGTS.']);
  if (regra.aviso === 1) itens.push(['Você pode ter direito ao seguro-desemprego', ', que não entra nesta conta.']);
  if (estado.tipo === 'acordo') itens.push(['O acordo não dá direito ao seguro-desemprego', '.']);
  if (estado.aniversario === 'sim' && regra.saque) itens.push(['Com o saque-aniversário, o saldo do FGTS fica na conta', regra.multa ? '. Você saca só a multa.' : '.']);
  if (estado.tipo === 'termo' && R.somarDias(estado.admissao, MAX_EXPERIENCIA) <= estado.saida) itens.push(['Confira o tipo de saída', `: o contrato de experiência dura no máximo ${MAX_EXPERIENCIA} dias.`]);
  frases($('frases'), itens);
}

function desenharTipos(atual) {
  const curto = R.somarDias(estado.admissao, MAX_EXPERIENCIA) > estado.saida; // só um contrato curto pode ser de experiência
  const linhas = Object.entries(R.TIPOS).filter(([tipo]) => tipo !== 'termo' || curto || tipo === estado.tipo)
    .map(([tipo, { curto: nome }]) => [tipo, nome, tipo === estado.tipo ? atual : rescisao({ tipo })]);
  const maior = Math.max(...linhas.map(([, , r]) => r.total));
  tabela($('tabela-tipos'), ['Saída', 'Tudo somado', '', 'Da empresa', 'FGTS para sacar'], linhas.map(([tipo, nome, r]) => {
    const sua = tipo === estado.tipo, barra = el('div', null, 'barra unica' + (sua ? ' escolhida' : ''));
    barra.setAttribute('aria-hidden', 'true');
    barra.append(el('i'));
    barra.firstChild.style.width = (maior ? (r.total / maior) * 100 : 0) + '%';
    return [nome + (sua ? ' (sua)' : ''), F.moeda(r.total), barra, F.moeda(r.receber), F.moeda(r.saque)];
  }), 1);
}

function desenharDetalhes(r) {
  tabela($('tabela-prazos'), ['', 'Contagem'], [
    ['Anos completos de trabalho', String(r.anos)],
    ...(r.diasAviso ? [['Aviso prévio: 30 dias, mais 3 por ano completo', `${r.diasAviso} dias`]] : []),
    [r.indenizado ? 'Fim do contrato, contando o aviso' : 'Fim do contrato', data(r.fim)],
    ['Décimo terceiro: meses do ano com 15 dias ou mais', plural(r.avosDecimo, 'mês', 'meses')],
    ['Férias proporcionais: meses desde o último ano completo', plural(r.avosFerias, 'mês', 'meses')],
  ], 1);
  tabela($('tabela-descontos'), ['', 'Valor', 'INSS', 'Imposto'], [
    ['Saldo de salário', F.moeda(r.saldo), F.moeda(r.doSaldo.inss), F.moeda(r.doSaldo.irrf)],
    ['Décimo terceiro', F.moeda(r.decimo), F.moeda(r.doDecimo.inss), F.moeda(r.doDecimo.irrf)],
  ]);
}

form.iniciar();
