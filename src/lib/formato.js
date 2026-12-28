/* Leitura e escrita de números no padrão brasileiro. */
const LIMITE_EXTENSO = 1e12;
const nf = (opcoes) => new Intl.NumberFormat('pt-BR', opcoes);
const reais = nf({ style: 'currency', currency: 'BRL' });
const compacto = nf({ style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
const cientifico = nf({ style: 'currency', currency: 'BRL', notation: 'scientific', maximumFractionDigits: 2 });
const formatoDecimal2 = nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const decimal2 = (v) => formatoDecimal2.format(v);

const inteiro = nf({ style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/** Para eixos e rótulos: "R$ 2,1 mil", "R$ 672", "R$ 2,50". */
function moedaCurta(v) {
  const a = Math.abs(v);
  if (a >= 1e15) return cientifico.format(v);
  if (a >= 1000) return compacto.format(v);
  return (a >= 100 || Number.isInteger(v) ? inteiro : reais).format(v);
}
const moeda = (v) => (Math.abs(v) >= LIMITE_EXTENSO ? moedaCurta(v) : reais.format(v));
const porcento = (fracao, casas = 2) => nf({ maximumFractionDigits: casas }).format(fracao * 100) + '%';
/** Taxa com casas suficientes para o tamanho dela: "12,6825%", "0,026116%". */
const taxa = (fracao) => (Math.abs(fracao) >= 1e10 ? porcentoCurto(fracao * 100) : porcento(fracao, Math.abs(fracao) >= 0.001 ? 4 : 6));

/** Para eixos e rótulos; recebe o número já em porcentagem: "61,1%", "2.500%", "12 mil%". */
const porcentoCurto = (v) =>
  nf({ maximumFractionDigits: 1, notation: v >= 1e15 ? 'scientific' : v >= 1e4 ? 'compact' : 'standard' }).format(v) + '%';
const numero = (v, casas = 4) => nf({ maximumFractionDigits: casas }).format(v);

/** "1.234,56" -> 1234.56. Vazio -> null. Texto inválido -> NaN.
    milhar: um ponto seguido de três dígitos é separador de milhar ("1.000" = mil).
    Em taxas (milhar = false), "1.000" é lido como 1. */
function ler(texto, { milhar = true } = {}) {
  let t = String(texto).replace(/[R$%\s]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (milhar && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}

/** 27 -> "2 anos e 3 meses" */
function prazo(meses) {
  const a = Math.floor(meses / 12), m = meses % 12, partes = [];
  if (a) partes.push(a + (a === 1 ? ' ano' : ' anos'));
  if (m || !a) partes.push(m + (m === 1 ? ' mês' : ' meses'));
  return partes.join(' e ');
}

export { moeda, moedaCurta, porcento, porcentoCurto, taxa, numero, decimal2, ler, prazo };
