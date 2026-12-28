/* Catálogo do site. Uma calculadora com `slug` está disponível em /calculadoras/<slug>/;
   sem `slug`, aparece como planejada. Mantenha o estágio igual ao de report/calculadoras.md. */
export const calculadoras = [
  { grupo: 'Finanças', nome: 'Juros compostos', descricao: 'Quanto o dinheiro rende com aportes mensais, com gráficos e cenários.', slug: 'juros-compostos' },
  { grupo: 'Finanças', nome: 'Conversor de taxas', descricao: 'Taxa ao mês, ao ano e ao dia, equivalente e nominal.', slug: 'conversor-de-taxas' },
  { grupo: 'Finanças', nome: 'Financiamento: SAC e Price', descricao: 'Parcelas, juros totais e comparação entre os dois sistemas.', slug: 'financiamento' },
  { grupo: 'Finanças', nome: 'Simulador do CDI', descricao: 'Quanto rendem CDB, LCI, LCA e poupança, já com o imposto de renda.', slug: 'simulador-cdi' },
  { grupo: 'Finanças', nome: 'Meta financeira', descricao: 'Quanto guardar por mês, ou por quanto tempo, para chegar a um valor.', slug: 'meta-financeira' },
  { grupo: 'Finanças', nome: 'Aposentadoria', descricao: 'Patrimônio necessário e por quanto tempo ele dura.', slug: 'aposentadoria' },
  { grupo: 'Finanças', nome: 'Correção pela inflação', descricao: 'O valor de uma quantia antiga em dinheiro de hoje.' },
  { grupo: 'Finanças', nome: 'Juros simples', descricao: 'Juros proporcionais ao tempo, sem capitalização.' },
  { grupo: 'Trabalho', nome: 'Salário líquido', descricao: 'O que sobra depois de INSS e imposto de renda.', slug: 'salario-liquido' },
  { grupo: 'Trabalho', nome: 'Férias', descricao: 'Valor a receber, com um terço a mais e venda de dias.', slug: 'ferias' },
  { grupo: 'Trabalho', nome: 'Décimo terceiro', descricao: 'Primeira e segunda parcelas, integral ou proporcional.', slug: 'decimo-terceiro' },
  { grupo: 'Trabalho', nome: 'Rescisão', descricao: 'Verbas devidas conforme o tipo de desligamento.', slug: 'rescisao' },
  { grupo: 'Dia a dia', nome: 'Comparador de whey protein', descricao: 'Qual entrega a proteína mais barata, com cupom e custo por dose.', slug: 'comparador-whey' },
  { grupo: 'Dia a dia', nome: 'Porcentagem', descricao: 'Descontos, aumentos e variação entre dois valores.' },
  { grupo: 'Dia a dia', nome: 'Regra de três', descricao: 'Direta e inversa, com o passo a passo.' },
  { grupo: 'Dia a dia', nome: 'Álcool ou gasolina', descricao: 'Qual compensa no seu carro, pelo consumo real.' },
  { grupo: 'Dia a dia', nome: 'IMC', descricao: 'Índice de massa corporal e faixas de referência.' },
];

export const endereco = (c) => `/calculadoras/${c.slug}/`;
