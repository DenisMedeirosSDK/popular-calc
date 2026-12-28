/* Tela da calculadora de salário líquido. */
import * as S from '../lib/salario.js';
import { TABELAS } from '../data/tabelas-trabalho.js';
import * as F from '../lib/formato.js';
import { criarGrafico } from '../lib/graficos.js';
import { criarFormulario, MAX_REAIS, ERRO_REAIS } from '../lib/formulario.js';
import { desenharPassos, avisarAno, TETO_INSS as teto } from '../lib/passos-salario.js';
import { $, tabela, frases, marcarDesatualizado } from '../lib/tela.js';

const PONTOS = 200;
const { totalAte, parcialAte } = TABELAS.irrf.reducao;

const estado = { salario: 6000, dependentes: 0, pensao: 0, outros: 0, aumento: 10, desejado: 6000 };
const grafico = criarGrafico($('grafico-peso'));
const form = criarFormulario(estado, calcular);
const reais = { max: MAX_REAIS, erroMax: ERRO_REAIS, moeda: true };

const comDescontos = (mudancas) => S.calcular({ ...estado, ...mudancas });

form.campo('salario', { ...reais, chave: 's', erroZero: 'Informe o salário bruto.', reler: ['outros'] });
form.campo('dependentes', {
  chave: 'd', omitir: 0, max: 30, erroMax: 'Use até 30 dependentes.',
  validar: (v) => (Number.isInteger(v) ? '' : 'Use um número inteiro.'), reler: ['outros'],
});
form.campo('pensao', { ...reais, chave: 'pa', omitir: 0, reler: ['outros'] });
form.campo('outros', {
  ...reais, chave: 'o', omitir: 0,
  validar: (v) => (comDescontos({ outros: v }).liquido < 0 ? 'Os descontos somados passam do salário.' : ''),
});
form.campo('aumento', { chave: 'au', omitir: 10, taxa: true, max: 1000, erroMax: 'Use um aumento de até 1.000%.', erroZero: 'Use um aumento maior que zero.' });
form.campo('desejado', { ...reais, chave: 'ld', erroZero: 'Informe quanto você quer receber.' });

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  if (invalido) return;

  const r = comDescontos(), { salario } = r;
  const parte = (v) => F.porcento(v / salario, 1);
  $('principal').textContent = F.moeda(r.liquido);
  $('frase').textContent = `De ${F.moeda(salario)}, saem ${F.moeda(r.descontos)} em descontos. Você fica com ${parte(r.liquido)}.`;

  tabela($('tabela-descontos'), ['', 'Valor', 'Do bruto'], [
    ['Salário bruto', salario], ['INSS', -r.inss.valor], ['Imposto de renda', -r.irrf.valor],
    ...(r.pensao ? [['Pensão alimentícia', -r.pensao]] : []),
    ...(r.outros ? [['Outros descontos', -r.outros]] : []),
    ['Salário líquido', r.liquido],
  ].map(([nome, v]) => [nome, v ? F.moeda(v) : F.moeda(0), parte(Math.abs(v))]), 1);

  desenharFrases(r);
  desenharAumentos(r);
  desenharPeso(r);
  desenharPassos(r);
  form.salvarEndereco();
}

function desenharFrases({ salario, irrf, fgts }) {
  const itens = [];
  if (irrf.reducao > 0) itens.push([
    irrf.valor > 0 ? `A redução tira ${F.moeda(irrf.reducao)} do seu imposto` : 'Você não paga imposto de renda no salário',
    irrf.valor > 0 ? `, porque o salário está entre ${F.moeda(totalAte)} e ${F.moeda(parcialAte)}.` : `: a redução zera os ${F.moeda(irrf.reducao)} que a tabela cobraria.`,
  ]);
  else if (irrf.valor === 0) itens.push(['Você não paga imposto de renda no salário', ', porque a base de cálculo está na faixa isenta.']);
  if (salario > teto) itens.push(['Seu INSS já está no máximo', `: o que passa de ${F.moeda(teto)} não aumenta a contribuição.`]);
  itens.push([`A empresa deposita ${F.moeda(fgts)} de FGTS`, ' por mês. Esse valor não sai do seu salário.']);
  frases($('frases'), itens);
}

function desenharAumentos(r) {
  const { aumento, desejado, dependentes, pensao, outros } = estado;
  const opcoes = [...new Set([5, 10, 20, 50, aumento])].sort((a, b) => a - b);
  tabela($('tabela-aumentos'), ['Aumento', 'Líquido a mais', 'Fica com você', 'Novo líquido', 'Novo bruto'],
    opcoes.map((p) => {
      const novo = comDescontos({ salario: S.centavos(r.salario * (1 + p / 100)) });
      const aMais = novo.liquido - r.liquido, noBruto = novo.salario - r.salario;
      return [F.numero(p) + '%' + (p === aumento ? ' (seu)' : ''), F.moeda(aMais),
        noBruto >= 0.01 ? F.porcento(aMais / noBruto, 1) : '–', F.moeda(novo.liquido), F.moeda(novo.salario)];
    }), 1);
  const bruto = S.brutoPara(desejado, { dependentes, pensao, outros }), diferenca = bruto / r.salario - 1;
  frases($('frase-desejado'), [[`Para receber ${F.moeda(desejado)} líquidos, o bruto precisa ser de ${F.moeda(bruto)}`,
    Math.abs(diferenca) < 0.0005 ? ', o mesmo de hoje.' : `, ${F.porcento(Math.abs(diferenca), 1)} ${diferenca > 0 ? 'acima' : 'abaixo'} do atual.`]]);
}

function desenharPeso(r) {
  const alvo = Math.max(12000, r.salario * 1.4), p = 10 ** (Math.floor(Math.log10(alvo)) - 1);
  const limite = Math.ceil(alvo / p) * p, bruto = (i) => (i * limite) / PONTOS;
  // Só INSS e imposto, com os mesmos dependentes e pensão. No zero, repete o começo da curva.
  const pontos = Array.from({ length: PONTOS + 1 }, (_, i) => {
    const salario = bruto(i || 1), o = S.calcular({ salario, dependentes: estado.dependentes, pensao: estado.pensao });
    return { inss: (o.inss.valor / salario) * 100, irrf: (o.irrf.valor / salario) * 100 };
  });
  grafico({
    rotulo: `Peso do INSS e do imposto de renda em salários de até ${F.moeda(limite)}. No seu, INSS de ${F.porcento(r.inss.valor / r.salario, 1)} e imposto de ${F.porcento(r.irrf.valor / r.salario, 1)}. Use as setas para percorrer os salários.`,
    empilhado: true, nomeTotal: 'Total', tituloX: (i) => 'Salário de ' + F.moeda(bruto(i)),
    formatoY: F.porcentoCurto, formatoYCurto: F.porcentoCurto,
    eixoX: (_, cabem) => {
      const base = 10 ** Math.floor(Math.log10(limite / cabem)), t = [];
      const passo = [1, 2, 5, 10, 20].map((m) => m * base).find((x) => limite / x <= cabem);
      for (let v = 0; v <= limite * 1.0001; v += passo) t.push({ i: (v / limite) * PONTOS, texto: F.moedaCurta(v) });
      return t;
    },
    marco: { i: (r.salario / limite) * PONTOS, nome: 'Seu salário', nomeCurto: 'Seu salário' },
    series: [
      { nome: 'INSS', classe: 's-azul', valores: pontos.map((o) => o.inss) },
      { nome: 'Imposto de renda', classe: 's-destaque', valores: pontos.map((o) => o.irrf) },
    ],
  });
}

avisarAno();
form.iniciar();
