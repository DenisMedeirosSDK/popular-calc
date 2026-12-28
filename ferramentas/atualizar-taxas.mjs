/* Busca CDI, Selic, TR e poupança no Banco Central e grava em src/data/taxas-mercado.json.
   Uso: npm run taxas. Depois, gere o site de novo. Se algo falhar, o arquivo atual fica como está. */
import { writeFile } from 'node:fs/promises';

const SERIES = { cdi: 4389, selicMeta: 432, tr: 226, poupanca: 195 }; // códigos do Sistema Gerenciador de Séries Temporais
const LIMITES = { cdi: [0, 100], selicMeta: [0, 100], tr: [0, 5], poupanca: [0, 10] };
const br = (data) => data.toISOString().slice(0, 10).split('-').reverse().join('/');
const hoje = new Date();
const PERIODO = `dataInicial=${br(new Date(hoje - 20 * 864e5))}&dataFinal=${br(hoje)}`; // a meta da Selic tem datas futuras
const iso = (data) => data.split('/').reverse().join('-');

async function buscar(nome) {
  const r = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${SERIES[nome]}/dados?formato=json&${PERIODO}`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${nome}: o Banco Central respondeu ${r.status}`);
  const ultimo = (await r.json()).at(-1) ?? {};
  const valor = Number(ultimo.valor), [min, max] = LIMITES[nome];
  if (!ultimo.valor || !(valor >= min && valor <= max)) throw new Error(`${nome}: valor inesperado (${ultimo.valor})`);
  return [nome, { valor, data: iso(ultimo.data) }];
}

// Na poupança e na TR, a data é a do início do período de um mês a que o valor se refere.
const taxas = Object.fromEntries(await Promise.all(Object.keys(SERIES).map(buscar)));
await writeFile(new URL('../src/data/taxas-mercado.json', import.meta.url), JSON.stringify(taxas, null, 2) + '\n');
console.log(taxas);
