/* Peças de tela comuns às calculadoras: tabela, eixo de tempo, frases e CSV. */
import { moeda, moedaCurta, prazo } from './formato.js';

export const $ = (id) => document.getElementById(id);

export const el = (tag, texto, classe) => {
  const e = document.createElement(tag);
  if (texto != null) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
};

/** Monta uma tabela; a primeira coluna vira cabeçalho de linha. Células podem ser elementos. */
export function tabela(alvo, colunas, linhas, colunaForte) {
  const cab = document.createElement('thead'), corpo = document.createElement('tbody');
  const trc = cab.appendChild(el('tr'));
  for (const c of colunas) { const th = el('th', c); th.scope = 'col'; trc.append(th); }
  for (const l of linhas) {
    const tr = corpo.appendChild(el('tr'));
    l.forEach((v, i) => {
      const c = el(i ? 'td' : 'th', null, i === colunaForte ? 'forte' : '');
      if (!i) c.scope = 'row';
      c.append(v);
      tr.append(c);
    });
  }
  alvo.replaceChildren(cab, corpo);
}

/** Lista de frases com o começo em negrito: [[forte, resto], ...]. Some quando vazia. */
export function frases(alvo, itens) {
  alvo.hidden = !itens.length;
  alvo.replaceChildren(...itens.map(([forte, resto]) => {
    const li = el('li');
    li.append(el('b', forte), resto);
    return li;
  }));
}

export function eixoTempo(total, cabem) {
  const emAnos = total >= 24, un = emAnos ? 12 : 1, qtd = Math.floor(total / un);
  const passo = [1, 2, 3, 5, 10, 15, 20].find((p) => qtd / p <= cabem) || 30;
  const t = [];
  for (let k = 0; k <= qtd; k += passo)
    t.push({ i: k * un, texto: k ? k + (emAnos ? (k === 1 ? ' ano' : ' anos') : (k === 1 ? ' mês' : ' meses')) : 'Hoje' });
  return t;
}

/** Configuração de gráfico em reais, com um ponto por mês a partir de hoje. */
export const graficoMensal = {
  formatoY: moeda, formatoYCurto: moedaCurta, eixoX: eixoTempo, tituloX: (i) => (i ? 'Após ' + prazo(i) : 'Hoje'),
};

/** Baixa um CSV. Números saem com vírgula e duas casas; textos e meses (inteiros da 1ª coluna) saem como estão. */
export function baixarCsv(arquivo, colunas, linhas) {
  const texto = [colunas, ...linhas.map(([mes, ...v]) => [mes, ...v.map((x) => x.toFixed(2).replace('.', ','))])]
    .map((l) => l.join(';')).join('\r\n');
  // BOM e ponto e vírgula: o Excel em português abre com acentos e colunas certas.
  const url = URL.createObjectURL(new Blob(['\ufeff' + texto], { type: 'text/csv;charset=utf-8' }));
  const a = el('a');
  a.href = url;
  a.download = arquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Esmaece os resultados e bloqueia o CSV enquanto houver campo inválido. */
export function marcarDesatualizado(invalido) {
  document.querySelectorAll('.resultados').forEach((r) => r.classList.toggle('desatualizado', invalido));
  if ($('baixar')) $('baixar').disabled = invalido;
}

/** Liga um grupo de botões de escolha ou uma lista de opções. */
export function aoEscolher(nome, fazer) {
  document.querySelectorAll(`[name=${nome}]`).forEach((r) => r.addEventListener('change', () => fazer(r.value)));
}

export function marcarEscolha(nome, valor) {
  const lista = document.querySelector(`select[name=${nome}]`);
  if (lista) lista.value = valor;
  else document.querySelector(`[name=${nome}][value="${valor}"]`).checked = true;
}
