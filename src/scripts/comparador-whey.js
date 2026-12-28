/* Tela do comparador de whey: lê os dois produtos, compara e desenha. */
import * as W from '../lib/whey.js';
import * as F from '../lib/formato.js';
import { criarFormulario } from '../lib/formulario.js';
import { $, tabela, frases, marcarDesatualizado } from '../lib/tela.js';

const NOMES = ['Produto 1', 'Produto 2'];
const estado = {
  peso1: 900, porcao1: 30, proteina1: 21, preco1: 134.9, cupom1: null,
  peso2: 1000, porcao2: 40, proteina2: 24, preco2: 129.9, cupom2: null,
  porDia: 25,
};

const form = criarFormulario(estado, calcular);
const gramas = { max: 100000, erroMax: 'Use até 100.000 g (100 kg).' };
for (const n of [1, 2]) {
  const [peso, porcao, proteina] = ['peso', 'porcao', 'proteina'].map((c) => c + n);
  form.campo(peso, { ...gramas, chave: 'pe' + n, erroZero: 'Informe o peso.', reler: [porcao],
    validar: (v) => (v < 10 ? 'Use gramas: 0,9 kg são 900 g.' : '') });
  form.campo(porcao, { ...gramas, chave: 'po' + n, erroZero: 'Informe a porção.', reler: [proteina],
    validar: (v) => (v > estado[peso] ? 'A porção é maior que o pacote.' : '') });
  form.campo(proteina, { ...gramas, chave: 'pr' + n, erroZero: 'Informe a proteína.',
    validar: (v) => (v > estado[porcao] ? 'A proteína é maior que a porção.' : '') });
  form.campo('preco' + n, { max: 1e6, erroMax: 'Use até R$ 1 milhão.', moeda: true, chave: 'rs' + n, erroZero: 'Informe o preço.' });
  form.campo('cupom' + n, { max: 99, erroMax: 'Use até 99%.', taxa: true, opcional: true, chave: 'cu' + n });
}
form.campo('porDia', { max: 1000, erroMax: 'Use até 1.000 g por dia.', chave: 'dia', omitir: 25, erroZero: 'Informe quantos gramas por dia.' });

const produto = (n) => W.analisar({
  peso: estado['peso' + n], porcao: estado['porcao' + n], proteina: estado['proteina' + n],
  preco: estado['preco' + n], cupom: (estado['cupom' + n] ?? 0) / 100,
});
const g = (v) => F.numero(v, v < 100 ? 1 : 0) + ' g';
const vezes = (v, um, varios) => F.numero(v, v < 10 ? 1 : 0) + ' ' + (F.numero(v, v < 10 ? 1 : 0) === '1' ? um : varios);

function calcular() {
  const invalido = form.temErro();
  marcarDesatualizado(invalido);
  $('compartilhar').disabled = invalido;
  $('aviso-compartilhar').textContent = '';
  if (invalido) return;

  const p = [produto(1), produto(2)], r = W.comparar(...p);
  $('rotulo-final').textContent = r.melhor === null ? 'Empate.' : NOMES[r.melhor] + ' compensa mais.';
  p.forEach((x, i) => {
    const item = $('placar' + (i + 1));
    $('valor' + (i + 1)).textContent = F.moeda(x.por100g);
    item.classList.toggle('vencedor', i === r.melhor);
    item.querySelector('.selo').hidden = i !== r.melhor;
  });

  const linha = (nome, f) => [nome, ...p.map(f)];
  tabela($('tabela-produtos'), ['', ...NOMES], [
    linha('Você paga', (x) => F.moeda(x.pago)),
    linha('Proteína no pó', (x) => F.porcento(x.teor, 1)),
    linha('Proteína no pacote', (x) => g(x.total)),
    linha('Doses no pacote', (x) => F.numero(x.doses, 1)),
    linha('Custo por dose', (x) => F.moeda(x.porDose)),
    linha('Preço por quilo de pó', (x) => F.moeda(x.porQuilo)),
  ], r.melhor === null ? undefined : r.melhor + 1);
  desenharMarcos(p, r);

  const c = p.map((x) => W.consumo(x, estado.porDia));
  tabela($('tabela-consumo'), ['', ...NOMES], [
    ['Custo por mês (30 dias)', ...c.map((x) => F.moeda(x.mes))],
    ['Pó por dia', ...c.map((x) => g(x.po))],
    ['O pacote dura', ...c.map((x) => vezes(x.dias, 'dia', 'dias'))],
  ], r.melhor === null ? undefined : r.melhor + 1);
  const ano = Math.abs(c[0].mes - c[1].mes) * 12;
  frases($('marcos-consumo'), r.melhor === null ? [] : [[F.moeda(ano) + ' de economia por ano', `, escolhendo o ${NOMES[r.melhor]} nesse consumo.`]]);
  form.salvarEndereco();
}

function desenharMarcos(p, r) {
  if (r.melhor === null) return frases($('marcos'), [['Os dois custam o mesmo', ' por grama de proteína. Escolha pelo sabor, pela marca ou pelo tipo.']]);
  const pior = 1 - r.melhor, itens = [];
  itens.push([`Proteína ${F.porcento(r.economia, 1)} mais barata`, `: ${F.moeda(r.diferenca)} a menos a cada 100 g.`]);
  itens.push([`O ${NOMES[pior]} empataria por ${F.moeda(r.precoEmpate)}`, ', já com cupom.']);
  if (p[pior].pago < p[r.melhor].pago - 0.005) itens.push(['O pacote mais barato não é o que compensa', `: o ${NOMES[pior]} custa menos, mas tem menos proteína pelo preço.`]);
  if (r.economia < 0.03) itens.push(['A diferença é pequena', '. Sabor, marca e tipo de whey podem decidir.']);
  frases($('marcos'), itens);
}

$('compartilhar').addEventListener('click', async () => {
  try {
    if (navigator.share) await navigator.share({ title: 'Comparação de whey protein', url: location.href });
    else {
      await navigator.clipboard.writeText(location.href);
      $('aviso-compartilhar').textContent = 'Link copiado.';
    }
  } catch (e) {
    if (e.name !== 'AbortError') $('aviso-compartilhar').textContent = 'Não deu para compartilhar. Copie o endereço da página.';
  }
});

form.iniciar();
