/* Campos comuns às calculadoras: valores, escolhas, taxa ao mês/ao ano, prazo e simulação guardada no endereço.
   `estado` guarda os valores; taxa usa { fonte, taxa } e prazo usa { prazo, unidade }. */
import * as F from './formato.js';
import { mensalParaAnual, anualParaMensal } from './taxas.js';
import { $, aoEscolher, marcarEscolha } from './tela.js';

export const MAX_REAIS = 1e12;
export const ERRO_REAIS = 'Use um valor de até R$ 1 trilhão.';
const MAX_TAXA_ANO = 1000, MAX_MESES = 720;

export function criarFormulario(estado, aoMudar, { minMeses = 1, escolhas = {} } = {}) {
  const erros = {}, regras = {};
  const temTaxas = !!$('taxaMes'), temPrazo = !!$('prazo'); // nem toda calculadora usa esses campos

  function mostrarErro(campo, mensagem) {
    erros[campo] = mensagem || undefined;
    const p = $(campo + '-erro');
    p.textContent = mensagem || '';
    p.hidden = !mensagem;
    $(campo).setAttribute('aria-invalid', String(!!mensagem));
    $(campo).closest('.campo').classList.toggle('invalido', !!mensagem);
  }

  function erroBasico(v, exemplo) {
    if (Number.isNaN(v)) return `Digite só números, como ${exemplo}.`;
    if (v < 0) return 'Use um valor maior ou igual a zero.';
    return '';
  }

  /** Datas em texto "AAAA-MM-DD", como o navegador entrega. */
  const erroData = (v) => (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) ? 'Informe a data completa.'
    : v < '1950' || v >= '2100' ? 'Confira o ano da data.' : '');

  /* ---------- Valores ---------- */

  function lerCampo(campo) {
    const r = regras[campo];
    if (r.data) {
      const v = $(campo).value, e = erroData(v) || r.validar?.(v) || '';
      mostrarErro(campo, e);
      if (!erroData(v)) estado[campo] = v; // guarda mesmo se conflitar com outra data, para o outro campo se corrigir
      return;
    }
    let v = F.ler($(campo).value, { milhar: !r.taxa });
    if (v === null && !r.opcional) v = 0;
    let e = v === null ? '' : erroBasico(v, r.taxa ? '4,5' : '1.500,00');
    if (!e && v > r.max) e = r.erroMax;
    if (!e && r.erroZero && !(v > 0)) e = r.erroZero;
    if (!e && r.validar) e = r.validar(v);
    mostrarErro(campo, e);
    if (!e) estado[campo] = v;
  }

  /** regra: { data } para datas, ou { max, erroMax, moeda, taxa, opcional, erroZero, validar(v), reler: [campos que dependem deste] } */
  function campo(id, regra) {
    regras[id] = regra;
    $(id).addEventListener('input', () => {
      lerCampo(id);
      regra.reler?.forEach(lerCampo);
      aoMudar();
    });
    if (regra.moeda) $(id).addEventListener('blur', () => { if (!erros[id] && estado[id] !== null) $(id).value = F.decimal2(estado[id]); });
  }

  /** Preenche um campo de valor por código, como se tivesse sido digitado. */
  function definir(id, valor) {
    $(id).value = F.decimal2(valor);
    lerCampo(id);
    aoMudar();
  }

  /* ---------- Taxa: o campo digitado manda; o outro é derivado ---------- */

  const taxaMensal = () => (estado.fonte === 'taxaMes' ? estado.taxa / 100 : anualParaMensal(estado.taxa / 100));
  const taxaAnual = () => (estado.fonte === 'taxaAno' ? estado.taxa / 100 : mensalParaAnual(estado.taxa / 100));

  function preencherTaxaDerivada() {
    if (estado.fonte === 'taxaMes') $('taxaAno').value = F.numero(taxaAnual() * 100).replace(/\./g, '');
    else $('taxaMes').value = F.numero(taxaMensal() * 100);
  }

  function lerTaxa(id) {
    const outro = id === 'taxaMes' ? 'taxaAno' : 'taxaMes';
    const v = F.ler($(id).value, { milhar: false }) ?? 0;
    let e = erroBasico(v, '10,5');
    const anual = id === 'taxaMes' ? mensalParaAnual(v / 100) * 100 : v;
    if (!e && anual > MAX_TAXA_ANO + 1e-6)
      e = id === 'taxaMes' ? 'Use uma taxa de até 22,1% ao mês.' : 'Use uma taxa de até 1.000% ao ano.';
    mostrarErro(outro, '');
    mostrarErro(id, e);
    if (e) { $(outro).value = ''; return; }
    estado.fonte = id;
    estado.taxa = v;
    preencherTaxaDerivada();
  }
  for (const id of ['taxaMes', 'taxaAno']) $(id)?.addEventListener('input', () => { lerTaxa(id); aoMudar(); });

  /* ---------- Prazo ---------- */

  const meses = () => Math.round(estado.unidade === 'a' ? estado.prazo * 12 : estado.prazo);

  function lerPrazo() {
    const v = F.ler($('prazo').value, { milhar: false });
    const n = Math.round(estado.unidade === 'a' ? v * 12 : v);
    let e = '';
    if (v === null) e = 'Informe o prazo.';
    else if (Number.isNaN(v)) e = 'Digite só números, como 10.';
    else if (estado.unidade === 'm' && !Number.isInteger(v)) e = 'Use um número inteiro de meses.';
    else if (n < minMeses) e = `Use um prazo de pelo menos ${F.prazo(minMeses)}.`;
    else if (n > MAX_MESES) e = 'Use um prazo de até 60 anos (720 meses).';
    mostrarErro('prazo', e);
    if (!e) estado.prazo = v;
  }
  $('prazo')?.addEventListener('input', () => { lerPrazo(); aoMudar(); });
  aoEscolher('unidade', (unidade) => {
    // Trocar a unidade mantém o mesmo prazo: 10 anos viram 120 meses.
    if (!erros.prazo) {
      const n = meses();
      estado.unidade = unidade;
      estado.prazo = unidade === 'a' ? n / 12 : n;
      $('prazo').value = F.numero(estado.prazo).replace(/\./g, '');
    } else {
      estado.unidade = unidade;
      lerPrazo();
    }
    aoMudar();
  });

  /* ---------- Escolhas que mudam a conta: { nome: [valores] }; ficam no endereço ---------- */

  for (const nome of Object.keys(escolhas)) aoEscolher(nome, (v) => {
    estado[nome] = v;
    for (const id in regras) if (regras[id].validar) lerCampo(id); // o limite de um campo pode depender da escolha
    aoMudar();
  });
  $('formulario').addEventListener('submit', (e) => e.preventDefault());

  /* ---------- Endereço: guarda a simulação depois do # ---------- */

  const chaves = () => Object.entries(regras).filter(([, r]) => r.chave);

  function salvarEndereco() {
    const p = new URLSearchParams();
    for (const [id, r] of chaves()) if (estado[id] !== null && estado[id] !== r.omitir) p.set(r.chave, estado[id]);
    if (temTaxas) p.set(estado.fonte === 'taxaMes' ? 'tm' : 'ta', estado.taxa);
    if (temPrazo) {
      p.set('p', estado.prazo);
      p.set('u', estado.unidade);
    }
    for (const [nome, [padrao]] of Object.entries(escolhas)) if (estado[nome] !== padrao) p.set(nome, estado[nome]);
    try { history.replaceState(null, '', '#' + p); } catch { /* sem histórico, a conta segue igual */ }
  }

  function lerEndereco() {
    const p = new URLSearchParams(location.hash.slice(1));
    const num = (k, max, min = 0) => {
      const v = p.has(k) && p.get(k) !== '' ? Number(p.get(k)) : NaN;
      return v >= min && v <= max ? v : null;
    };
    for (const [id, r] of chaves()) {
      if (r.data) {
        if (p.has(r.chave) && !erroData(p.get(r.chave))) estado[id] = p.get(r.chave);
        continue;
      }
      const v = num(r.chave, r.max);
      if (v !== null && !(r.erroZero && v === 0)) estado[id] = v;
    }
    for (const [nome, valores] of Object.entries(escolhas)) if (valores.includes(p.get(nome))) estado[nome] = p.get(nome);
    if (temTaxas) {
      const tm = num('tm', 22.1), ta = num('ta', MAX_TAXA_ANO);
      if (tm !== null) Object.assign(estado, { fonte: 'taxaMes', taxa: tm });
      else if (ta !== null) Object.assign(estado, { fonte: 'taxaAno', taxa: ta });
    }
    if (!temPrazo) return;
    const unidade = p.get('u') === 'm' ? 'm' : 'a';
    const prazo = unidade === 'm' ? num('p', MAX_MESES, minMeses) : num('p', MAX_MESES / 12, minMeses / 12);
    if (prazo !== null) Object.assign(estado, { unidade, prazo: unidade === 'm' ? Math.round(prazo) : prazo });
  }

  /** Lê o endereço, preenche os campos e faz a primeira conta. Chame depois de registrar os campos. */
  function iniciar() {
    lerEndereco();
    for (const [id, r] of Object.entries(regras))
      $(id).value = r.data ? estado[id] : estado[id] === null ? '' : r.moeda ? F.decimal2(estado[id]) : F.numero(estado[id]);
    if (temTaxas) {
      $(estado.fonte).value = String(estado.taxa).replace('.', ',');
      preencherTaxaDerivada();
    }
    if (temPrazo) {
      $('prazo').value = F.numero(estado.prazo);
      marcarEscolha('unidade', estado.unidade);
    }
    for (const nome of Object.keys(escolhas)) marcarEscolha(nome, estado[nome]);
    // Um endereço editado à mão pode combinar valores que não valem juntos.
    for (const [id, r] of Object.entries(regras)) if (r.validar) mostrarErro(id, r.validar(estado[id]));
    aoMudar();
  }

  // Campo escondido não participa da conta, então o erro dele não bloqueia o resultado.
  const vale = (id) => erros[id] && !$(id).closest('[hidden]');

  return {
    campo, definir, iniciar, salvarEndereco, taxaMensal, taxaAnual, meses,
    temErro: (id) => (id ? !!erros[id] : Object.keys(erros).some(vale)),
  };
}
