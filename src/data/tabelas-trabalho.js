/* Tabelas oficiais usadas nas calculadoras de trabalho. É o único lugar a mudar quando saírem novos valores
   (o INSS costuma mudar em janeiro). Conferidas nas páginas abaixo em 27/12/2026. */
export const TABELAS = {
  ano: 2026,
  inss: {
    norma: 'Portaria Interministerial MPS/MF nº 13, de 09/01/2026',
    fonte: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
    faixas: [ // alíquota progressiva: cada uma vale só para a parte do salário dentro da faixa
      { ate: 1621.00, aliquota: 0.075 },
      { ate: 2902.84, aliquota: 0.09 },
      { ate: 4354.27, aliquota: 0.12 },
      { ate: 8475.55, aliquota: 0.14 },
    ],
  },
  irrf: {
    norma: 'Leis nº 15.191 e nº 15.270, de 2025',
    fonte: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026',
    faixas: [
      { ate: 2428.80, aliquota: 0, deduzir: 0 },
      { ate: 2826.65, aliquota: 0.075, deduzir: 182.16 },
      { ate: 3751.05, aliquota: 0.15, deduzir: 394.16 },
      { ate: 4664.68, aliquota: 0.225, deduzir: 675.49 },
      { ate: Infinity, aliquota: 0.275, deduzir: 908.73 },
    ],
    dependente: 189.59,
    simplificado: 607.20,
    // Redução do imposto: usa o salário tributável, e não a base de cálculo.
    reducao: { totalAte: 5000, maxima: 312.89, parcialAte: 7350, constante: 978.62, fator: 0.133145 },
  },
  fgts: 0.08,
};
