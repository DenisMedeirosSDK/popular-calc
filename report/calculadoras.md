# Calculadoras: implementação e estágio

Atualizado em 27/12/2026. Este documento lista cada calculadora do site, como ela deve ser feita e em que ponto está. Atualize a linha da calculadora sempre que o estágio mudar.

A lista além de juros compostos é uma proposta inicial: a ordem e os itens podem mudar.

## Estágios

| Estágio | Significa |
|---|---|
| Planejada | Escopo descrito aqui; nenhum código |
| Em desenvolvimento | Cálculo ou tela em construção |
| Em teste | Completa, com testes de cálculo e conferência no navegador em andamento |
| Pronta | Testada e ligada na página inicial |
| Publicada | Disponível em endereço público |

## Visão geral

| # | Calculadora | Grupo | Estágio | Depende de |
|---|---|---|---|---|
| 1 | Juros compostos | Finanças | **Pronta** (falta publicar) | – |
| 2 | Conversor de taxas | Finanças | **Pronta** (falta publicar) | – |
| 3 | Financiamento: SAC e Price | Finanças | **Pronta** (falta publicar) | – |
| 4 | Simulador do CDI | Finanças | **Pronta** (falta publicar) | Taxas do Banco Central (`npm run taxas`) |
| 5 | Meta financeira | Finanças | **Pronta** (falta publicar) | Simulação da 1 |
| 6 | Aposentadoria | Finanças | **Pronta** (falta publicar) | Cálculo da 5 |
| 7 | Correção pela inflação | Finanças | Planejada | Série mensal do IPCA |
| 8 | Juros simples | Finanças | Planejada | Gráficos da 1 |
| 9 | Salário líquido | Trabalho | **Pronta** (falta publicar) | Tabelas de INSS e IRRF, todo ano |
| 10 | Férias | Trabalho | **Pronta** (falta publicar) | Cálculo da 9 |
| 11 | Décimo terceiro | Trabalho | **Pronta** (falta publicar) | Cálculo da 9 |
| 12 | Rescisão | Trabalho | **Pronta** (falta revisar e publicar) | Cálculo da 9 |
| 13 | Porcentagem | Dia a dia | Planejada | – |
| 14 | Regra de três | Dia a dia | Planejada | – |
| 15 | Álcool ou gasolina | Dia a dia | Planejada | – |
| 16 | IMC | Dia a dia | Planejada | – |
| 17 | Comparador de whey protein | Dia a dia | **Pronta** (falta publicar) | – |

## Base comum

Site em [Astro](https://astro.build), gerado como páginas estáticas. O cálculo roda no navegador, em JavaScript puro; o Astro é a única dependência.

| Arquivo | Função |
|---|---|
| `src/data/calculadoras.js` | Catálogo: alimenta a página inicial e o rodapé |
| `src/data/tabelas-trabalho.js` | Tabelas oficiais de INSS, IRRF e FGTS, com ano e fonte |
| `src/data/taxas-mercado.json` | CDI, Selic, TR e poupança, com a data de cada taxa; gerado por `npm run taxas` |
| `ferramentas/atualizar-taxas.mjs` | Busca essas taxas no Banco Central |
| `src/layouts/Base.astro` | Estrutura comum: cabeçalho, rodapé e metadados |
| `src/components/Campo.astro` | Campo numérico ou de data, com unidade, ajuda e erro |
| `src/components/Taxas.astro`, `Prazo.astro`, `Escolha.astro`, `Selecao.astro` | Juros ao mês/ano, prazo, botões de escolha e lista de opções |
| `src/components/Menu.astro` | Menu do topo, fixo em todas as páginas; lista sozinho as calculadoras prontas |
| `src/components/Ilustracao.astro` | Desenho de cada calculadora no banner; ao criar uma calculadora, acrescente o dela |
| `src/pages/index.astro` | Página inicial; o banner mostra a última calculadora aberta, guardada só no navegador (`ultima-calculadora`) |
| `src/pages/calculadoras/<slug>.astro` | Uma página por calculadora |
| `src/scripts/<slug>.js` | Comportamento da tela da calculadora |
| `src/lib/<slug>.js` | Cálculo puro, sem tela, testável no Node |
| `src/lib/formulario.js` | Leitura, validação, taxa equivalente, prazo e simulação no endereço |
| `src/lib/tela.js` | Tabela, frases, eixo de tempo e CSV |
| `src/lib/passos-salario.js` | Passo a passo do INSS e do imposto e aviso de tabela antiga, nas calculadoras de trabalho |
| `src/lib/taxas.js` | Conversão entre taxa ao mês e ao ano |
| `src/lib/formato.js` | Leitura e escrita de números em português |
| `src/lib/graficos.js` | Gráfico de linhas e áreas, com linha de referência, dica, teclado e ajuste de largura |
| `src/styles/estilo.css` | Identidade visual: cores, fontes, cartões, campos, tabelas |
| `tests/<slug>.test.js` | Testes do cálculo |

### Comandos

Requer Node 22.23.4 ou mais novo.

| Comando | Faz |
|---|---|
| `npm install` | Instala o Astro (só na primeira vez) |
| `npm run dev` | Abre o site para desenvolver, com atualização automática |
| `npm run build` | Gera o site final em `dist/` |
| `npm run preview` | Mostra o site de `dist/` localmente |
| `npm test` | Roda os testes de cálculo |
| `npm run taxas` | Atualiza CDI, Selic, TR e poupança; depois, rode `npm run build` |

Para publicar, envie o conteúdo de `dist/` a qualquer hospedagem estática. Os links supõem que o site fica na raiz do domínio.

### Identidade visual

Cores medidas na imagem de referência: fundo `#16181d`, cartão `#1c1f24`, borda `#2b2e33`, texto `#dcdee3`, destaque `#ea6a64`, botão `#ca4641`. O azul `#5b93d6` aparece só em gráficos, quando duas séries têm o mesmo peso (SAC e Price, INSS e imposto), e foi conferido para daltonismo. Os cinzas de texto secundário foram clareados em relação à imagem para facilitar a leitura.

Fontes, escolhidas por semelhança e guardadas no projeto: Big Shoulders (títulos), Inter (texto e números) e JetBrains Mono (rótulos). As licenças estão em `src/assets/fonts/`.

### Para marcar uma calculadora como pronta

1. Cálculo separado da tela, com testes contra valores conhecidos.
2. Mensagem de erro clara para campo vazio, texto, negativo e valor fora do limite.
3. Conferida em tela de celular e de computador, e só com o teclado.
4. Fórmula e premissas explicadas na página.
5. Com `slug` preenchido em `src/data/calculadoras.js`, o que a liga na página inicial e no rodapé.
6. Com o estágio atualizado neste documento.

## 1. Juros compostos

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** valor inicial, aporte mensal, juros ao mês ou ao ano, prazo em anos ou meses, inflação anual (opcional).

**Cálculo:**
- Valor final: `M = C(1+i)^n + A((1+i)^n − 1)/i`, simulado mês a mês.
- Taxa equivalente: `anual = (1 + mensal)^12 − 1` e `mensal = (1 + anual)^(1/12) − 1`.
- Valor em dinheiro de hoje: `M / (1 + inflação)^(meses/12)`.

**O que mostra:**
- Valor final, total investido, total em juros e valor de hoje.
- Gráfico da evolução, separando investido e juros.
- Projeção de cenários: a taxa informada, uma maior e uma menor, com diferença ajustável.
- Projeção de prazos: 5, 10, 20, 30 e 40 anos.
- Marcos: quando os juros do mês passam o aporte e quando os juros acumulados passam o investido.
- Tabela por ano ou por mês, com download em CSV.
- Simulação guardada no endereço da página, para reabrir ou enviar.

**Premissas:** aporte no fim do mês, taxa constante, resultado bruto (sem imposto nem taxas), sem arredondamento mensal.

**Limites:** até R$ 1 trilhão por campo, 1.000% ao ano e 60 anos.

**Possíveis melhorias:** aporte no começo do mês, reajuste anual do aporte.

## 2. Conversor de taxas

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** taxa, período informado e período de destino (dia, mês, bimestre, trimestre, semestre ou ano), tipo (efetiva ou nominal), capitalização (só na nominal) e dias no ano (252, 360 ou 365).

**Cálculo** (código em `src/lib/conversor.js`):
- Equivalente: `(1 + i)^(períodos por ano da origem / períodos por ano do destino) − 1`.
- Nominal: vira a taxa proporcional de cada capitalização e depois é convertida como equivalente.
- Proporcional: só multiplica ou divide; aparece como comparação.

**O que mostra:**
- A taxa convertida e a frase por extenso.
- A taxa em todos os períodos, ao lado do valor proporcional.
- Gráfico da taxa acumulada em 5 anos, com e sem juros sobre juros.
- A mesma taxa nominal em cada capitalização.
- Conversão guardada no endereço da página.

**Limites:** taxa de até 100.000% ao ano, já convertida em efetiva; sem taxas negativas.

**Atenção:** a base de dias só muda contas com taxa ao dia, e a página diz isso ao lado do campo.

**Possíveis melhorias:** taxa real, descontada a inflação; taxa para um número livre de dias.

## 3. Financiamento: SAC e Price

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** valor do bem, entrada (com atalho para 20% do valor do bem), juros ao mês ou ao ano, prazo em anos ou meses, amortização extra por mês.

**Cálculo:**
- SAC: amortização fixa, `V/n`, mais juros sobre o saldo devedor.
- Price: parcela fixa, `P = V·i / (1 − (1+i)^−n)`. O saldo usa a fórmula fechada, para não acumular erro em taxas altas.
- Amortização extra: abate da dívida todo mês, mantém a parcela e reduz o prazo.

**O que mostra:**
- Primeira e última parcelas, total em juros e total das parcelas, lado a lado.
- Quanto o SAC economiza em juros e a partir de que parcela ele fica mais barato por mês.
- Gráfico das parcelas e gráfico do saldo devedor nos dois sistemas.
- Efeito da amortização extra: juros economizados e tempo a menos.
- Tabela por ano ou por mês de cada sistema, com download em CSV. Ela não inclui o extra.
- Simulação guardada no endereço da página.

**Premissas:** taxa constante; primeira parcela um mês após a contratação; sem seguros, tarifas, impostos, TR ou inflação; sem arredondamento mensal. A página avisa que a parcela do banco costuma ser maior.

**Limites:** até R$ 1 trilhão por campo, 1.000% ao ano, de 2 meses a 60 anos; a entrada precisa ser menor que o valor do bem.

**Possíveis melhorias:** seguros e tarifas, correção pela TR, extra em uma única data ou reduzindo a parcela, renda mínima sugerida.

## 4. Simulador do CDI

**Estágio:** Pronta. Falta publicar o site. Substitui o item "Renda fixa" da lista inicial.

**Entradas:** valor inicial, aporte mensal, prazo, percentual do CDI do CDB e da LCI ou LCA, emissão da LCI ou LCA (a partir de 2027 ou até 31/12/2026) e CDI ao ano (já preenchido).

**Cálculo:**
- Taxa do dia: `((1 + CDI)^(1/252) − 1) × percentual`; cada mês tem 21 dias úteis.
- CDB: imposto sobre o rendimento de 22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% acima, conforme a idade de cada aporte (mês de 365/12 dias corridos).
- LCI e LCA: 5% sobre o rendimento nas emitidas a partir de 1º/01/2027; isentas as emitidas até 31/12/2026. Na opção isenta, só o valor inicial fica sem imposto.
- Poupança: TR + 0,5% ao mês com a Selic acima de 8,5%; TR + 70% da Selic até 8,5%.

**O que mostra:**
- Qual opção rende mais no prazo, com investido, rendimento líquido e imposto.
- As três opções lado a lado e o CDB que empataria com a LCI ou LCA.
- Gráfico do rendimento líquido, cenários com CDI maior e menor, CDB equivalente por prazo.
- Tabela por ano ou por mês, com download em CSV; simulação guardada no endereço.

**Premissas:** CDI constante; aportes no fim do mês; resgate total no fim. A Selic acompanha o CDI digitado, mantendo a diferença atual; com ela até 8,5%, a TR é considerada zero. LCI e LCA novas ficam fora da comparação abaixo de 6 meses. O IOF não entra, porque o prazo mínimo é de um mês e ele zera no 30º dia. Sem inflação, risco do banco ou limite do FGC.

**Limites:** até R$ 1 trilhão por campo, 300% do CDI, CDI de até 100% ao ano, de 1 mês a 60 anos.

**Fontes:** [Lei 11.033/2004](https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm), art. 1º (CDB); [Lei 15.588/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15588.htm), arts. 36 a 38 e 40 (LCI e LCA); [Lei 12.703/2012](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12703.htm) (poupança); [Decreto 6.306/2007](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/decreto/d6306.htm), art. 32 e Anexo (IOF); [Resolução CMN 5.215/2025](https://www.irib.org.br/resolucao-cmn-n-5-215-de-22-de-maio-de-2025/) (prazo mínimo); séries 4389, 432, 226 e 195 do Banco Central.

**Manutenção:** rodar `npm run taxas` e gerar o site após cada reunião do Copom, ou ao menos uma vez por mês, por causa da TR. A visita ao site não consulta o Banco Central. Acompanhar a regulamentação da Lei 15.588 sobre renovação automática de títulos antigos.

**Possíveis melhorias:** Tesouro Selic, prefixados e IPCA +; CRI, CRA e LIG; resgate antes de 30 dias com IOF; valor em dinheiro de hoje.

## 5. Meta financeira

**Estágio:** Pronta. Falta publicar o site.

**Modos:** quanto guardar por mês, dado o prazo; ou em quanto tempo se chega à meta, dado o aporte.

**Entradas:** valor da meta, valor já guardado, prazo ou aporte mensal, juros ao mês ou ao ano, inflação anual (opcional).

**Cálculo:**
- Aporte: `A = (M − C(1+i)^n)·i / ((1+i)^n − 1)`; sem juros, `(M − C) / n`.
- Tempo: saldo mês a mês até alcançar a meta. Não usa logaritmo porque a meta pode crescer com a inflação.
- Meta corrigida: `M × (1 + inflação)^(meses/12)`.

**O que mostra:**
- Aporte ou tempo necessário, total investido, total em juros e meta corrigida.
- Gráfico do saldo, separando investido e juros, com a linha da meta.
- Quanto os juros poupam por mês ou quanto tempo adiantam.
- Alternativas: metade, três quartos, uma vez e meia e o dobro do prazo ou do aporte escolhido.
- Cenários com rendimento menor e maior, com diferença ajustável.
- Tabela por ano ou por mês, com download em CSV.
- Simulação guardada no endereço da página.

**Premissas:** aporte no fim do mês, taxa e inflação constantes, resultado bruto.

**Casos especiais:** valor guardado que já alcança a meta gera aviso no campo; valor que chega sozinho pede aporte zero; meta além de 60 anos aparece como "Mais de 60 anos".

**Possíveis melhorias:** reajuste anual do aporte, várias metas ao mesmo tempo.

## 6. Aposentadoria

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** idade atual, idade de aposentadoria, idade até a qual o dinheiro deve durar, valor guardado, aporte mensal, renda desejada, INSS e outras rendas, juros ao mês ou ao ano, inflação anual.

**Cálculo**, todo em dinheiro de hoje:
- Taxa real: `(1 + juros) / (1 + inflação) − 1`.
- Fase de juntar: aportes mensais com a taxa real.
- Fase de usar: retirada mensal igual à renda desejada menos as outras rendas.
- Patrimônio necessário: `R × (1 − (1+i)^−n) / i`.
- Viver só dos rendimentos: `R / i`.

**O que mostra:**
- Até que idade o dinheiro dura, patrimônio na data da aposentadoria e patrimônio necessário.
- Aporte necessário e renda possível com o plano atual.
- Gráfico das duas fases, com o plano atual, o plano mínimo e a data da aposentadoria.
- Efeito de parar 5 ou 10 anos antes ou depois.
- Cenários com rendimento menor e maior, com diferença ajustável.
- Tabela ano a ano, com download em CSV.
- Simulação guardada no endereço da página.

**Premissas:** aportes e renda acompanham a inflação; mesma taxa nas duas fases; aportes e retiradas no fim do mês; resultado sem impostos. As premissas estão explicadas na página.

**Limites:** idades em anos completos, até 120.

**Atenção:** não calcula o benefício do INSS; a página orienta a consultar o Meu INSS.

**Possíveis melhorias:** taxa diferente depois de aposentar, outras rendas começando em outra idade.

## 7. Correção pela inflação

**Estágio:** Planejada.

- **Entradas:** valor, mês inicial, mês final e índice (IPCA na primeira versão).
- **Cálculo:** produto das variações mensais do período.
- **Mostra:** valor corrigido, inflação acumulada e média anual, com gráfico.
- **Atenção:** precisa de fonte oficial (IBGE ou Banco Central) e de uma rotina mensal de atualização.

## 8. Juros simples

**Estágio:** Planejada.

- **Entradas:** valor, taxa e prazo.
- **Cálculo:** `J = C·i·n`.
- **Mostra:** juros, total e gráfico comparando com juros compostos.

## 9. Salário líquido

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** salário bruto do mês, dependentes, pensão alimentícia, outros descontos; na projeção, aumento em % e líquido desejado.

**Cálculo**, com as tabelas de `src/data/tabelas-trabalho.js`:
- INSS progressivo por faixa, limitado ao teto.
- Deduções do imposto: INSS, valor por dependente e pensão, ou o desconto simplificado, o que for maior.
- IRRF: `base × alíquota − parcela a deduzir − redução`.
- Redução da Lei nº 15.270/2025: zera o imposto para salário tributável de até R$ 5.000 e diminui até acabar em R$ 7.350. Usa o salário, e não a base de cálculo.
- Cada parcela é arredondada para centavos.

**O que mostra:**
- Salário líquido, cada desconto e quanto representa do bruto.
- FGTS depositado pela empresa.
- Quanto de um aumento chega à conta e o bruto necessário para um líquido desejado.
- Gráfico do peso do INSS e do imposto por faixa de salário.
- Passo a passo do INSS e do imposto.
- Simulação guardada no endereço da página.

**Fontes**, conferidas em 27/12/2026:
- INSS: [tabela de contribuição mensal](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal), Portaria Interministerial MPS/MF nº 13, de 09/01/2026.
- IRRF: [tabelas de 2026 da Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026).
- Os testes incluem os cinco [exemplos resolvidos pela Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025).

**Atualização anual:** em 27/12/2026, as tabelas de 2027 não estavam nas páginas oficiais. Quando saírem, trocar valores, `ano`, normas e links em `src/data/tabelas-trabalho.js` e rever os valores esperados em `tests/salario.test.js`. Até lá, a página avisa sozinha, a partir de 1º de janeiro, que usa as tabelas do ano anterior.

**Limites:** só empregado com carteira assinada e um emprego. Não cobre autônomo, MEI, servidor com previdência própria, aposentado, estagiário, férias, décimo terceiro nem participação nos lucros.

**Possíveis melhorias:** cálculo automático do vale-transporte, pensão em porcentagem.

## 10. Férias

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** salário bruto, média mensal de extras, faltas sem justificativa, venda de um terço dos dias, dias de descanso no período (opcional), primeira parcela do décimo terceiro junto, dependentes e pensão.

**Cálculo**, reaproveitando INSS e imposto da calculadora 9:
- Direito: 30, 24, 18 ou 12 dias, conforme as faltas.
- Férias: `(salário + média de extras) / 30 × dias de descanso`, mais um terço.
- Venda: a mesma conta sobre um terço dos dias a que a pessoa tem direito, também com mais um terço.

| Parcela | INSS e FGTS | Imposto de renda |
|---|---|---|
| Férias e um terço | Sim | Sim |
| Dias vendidos | Não | Não |
| Um terço dos dias vendidos | Não | Sim |
| Primeira parcela do décimo terceiro | Não há desconto agora | Não há desconto agora |

- Imposto separado do salário do mês, com desconto simplificado e a redução da Lei nº 15.270/2025.

**O que mostra:**
- Total a receber e o recibo, linha por linha.
- Aviso de que o pagamento é salário adiantado e o mês seguinte vem menor.
- Comparação entre vender e não vender dias.
- Gráfico e tabela por dias de descanso, para quem divide as férias.
- Passo a passo do INSS e do imposto.
- Simulação guardada no endereço da página.

**Fontes**, conferidas em 27/12/2026:
- Dias, divisão, venda e prazo de pagamento: [CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm), arts. 130, 134, 137, 142, 143 e 145.
- INSS: [Lei nº 8.212/1991](https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm), art. 28, § 9º, e [Decreto nº 3.048/1999](https://www.planalto.gov.br/ccivil_03/decreto/d3048.htm), art. 214, §§ 4º e 14.
- Imposto: Instrução Normativa RFB nº 1.500/2014, arts. 29, 62 e 65, e [Solução de Consulta Cosit nº 209/2021](https://www.normaslegais.com.br/legislacao/solucao-de-consulta-cosit-209-2021.htm).

**Pontos a revisar com alguém da área trabalhista:**
- O imposto sobre o terço dos dias vendidos segue a Receita Federal, mas há decisões e empresas que o tratam como isento. A página avisa.
- A lei isenta de INSS o abono de férias, sem citar o terço dele. A calculadora trata os dois como isentos.

**Limites:** o INSS usa só as férias; a empresa soma ou divide valores quando há salário no mesmo mês ou férias entre dois meses. Não inclui férias em dobro, coletivas nem as pagas na rescisão.

**Possíveis melhorias:** data de início das férias, para dividir o INSS entre os meses e estimar o salário do mês seguinte.

## 11. Décimo terceiro

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** salário bruto de dezembro, meses trabalhados no ano, média mensal de extras, dependentes, pensão descontada do décimo terceiro e primeira parcela já recebida (opcional).

**Cálculo**, reaproveitando INSS e imposto da calculadora 9:
- Bruto: `(salário + média de extras) × meses / 12`. Mês com 15 dias ou mais conta inteiro.
- Primeira parcela: metade do bruto, sem descontos, ou o valor informado.
- INSS e imposto: sobre o valor total, separados do salário do mês, com desconto simplificado e a redução da Lei nº 15.270/2025.
- Segunda parcela: bruto menos a primeira e todos os descontos.

**O que mostra:**
- Total líquido, valor e prazo de cada parcela, e a conta até a segunda parcela.
- FGTS depositado pela empresa.
- Gráfico e tabela do valor por meses trabalhados.
- Passo a passo do INSS e do imposto.
- Simulação guardada no endereço da página.

**Fontes**, conferidas em 27/12/2026:
- Parcelas, meses e média de extras: [Decreto nº 10.854/2021](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/decreto/D10854.htm), arts. 76 a 82, e [Lei nº 4.749/1965](https://www.planalto.gov.br/ccivil_03/leis/l4749.htm).
- Imposto separado e sobre o total: Instrução Normativa RFB nº 1.500/2014, art. 13.
- Desconto simplificado: [Perguntas e Respostas do IRPF 2026](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/dirpf/p-r-irpf-2026-v1-00-2026-04-23.pdf/@@download/file), pergunta 332.
- Redução de 2026: [Lei nº 9.250/1995](https://www.planalto.gov.br/ccivil_03/leis/l9250.htm), art. 3º-A, § 3º.

**Limites:** só empregado com carteira assinada. A primeira parcela de quem teve aumento ou entrou durante o ano pode ser menor que a metade; nesse caso, a pessoa informa o valor recebido. Não calcula o acerto de janeiro sobre os extras de dezembro.

**Possíveis melhorias:** contar os meses a partir da data de admissão.

## 12. Rescisão

**Estágio:** Pronta. Falta a revisão de alguém da área trabalhista (ver abaixo) e publicar o site.

**Entradas:** tipo de saída, datas de entrada e do último dia de trabalho, salário, média de extras, aviso prévio, férias vencidas, décimo terceiro já recebido, saldo do FGTS (opcional), saque-aniversário, dependentes e outros descontos.

**Verbas por tipo de saída:**

| Verba | Sem justa causa | Pedido | Acordo | Justa causa | Fim da experiência |
|---|---|---|---|---|---|
| Saldo de salário | Sim | Sim | Sim | Sim | Sim |
| Férias vencidas, com um terço | Sim | Sim | Sim | Sim | Sim |
| Férias proporcionais, com um terço | Sim | Sim | Sim | Não | Sim |
| Décimo terceiro proporcional | Sim | Sim | Sim | Não | Sim |
| Aviso pago sem trabalhar | Sim | Não; pode ser descontado | Metade | Não | Não |
| Multa do FGTS | 40% | Não | 20% | Não | Não |
| Saque do FGTS | 100% | Não | Até 80% | Não | 100% |

**Cálculo:**
- Aviso: 30 dias mais 3 por ano completo, até 90. Pago sem trabalhar, conta como tempo de casa para férias e décimo terceiro.
- Férias proporcionais: meses desde o último ano completo; sobra de 15 dias ou mais conta como mês. Décimo terceiro: meses do calendário com 15 dias ou mais.
- Férias vencidas: o período mais recente é simples; os anteriores, em dobro.
- INSS e imposto: só sobre saldo de salário e décimo terceiro, cada um em separado. Reaproveita a calculadora 9.
- Multa do FGTS: sobre o saldo mais os depósitos do saldo de salário e do décimo terceiro, sem o aviso pago sem trabalhar.
- FGTS estimado, quando o saldo não é informado: 8% do salário atual nos meses anteriores e nos décimos terceiros, sem juros.

**O que mostra:**
- Quanto a empresa paga, a data limite e o acerto linha por linha.
- FGTS para sacar e quanto fica na conta.
- Comparação entre os tipos de saída.
- Contagem dos meses e descontos.
- Simulação guardada no endereço da página.

**Fontes**, conferidas em 27/12/2026:
- [CLT](https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm), arts. 137, 146, 147, 477, 484-A e 487; [Lei nº 12.506/2011](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm), aviso proporcional.
- [Lei nº 8.036/1990](https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm), arts. 18, 20 e 20-A, FGTS; Tema 255 e Orientação Jurisprudencial 42 da SDI-1 do TST, base da multa.
- INSS: [Instrução Normativa RFB nº 2.110/2022](https://www.normaslegais.com.br/legislacao/In-rfb-2110-2022.htm), art. 34. Imposto: Instrução Normativa RFB nº 1.500/2014, art. 62.

**Pontos a revisar com alguém da área trabalhista antes de publicar:**
1. No acordo, o aviso é pago pela metade, mas a conta usa o prazo inteiro como tempo de casa. Não encontrei orientação oficial sobre isso.
2. No aviso trabalhado, a conta supõe que todo o aviso, inclusive os dias além de 30, já está dentro do último dia informado.
3. A empresa pode calcular a multa incluindo o aviso, com um valor um pouco maior que o daqui.
4. No acordo com saque-aniversário, a conta libera a multa de 20%.
5. O décimo terceiro já recebido é descontado também na justa causa.

**Limites:** não inclui estabilidade, acordo coletivo, pensão alimentícia, contrato de experiência encerrado antes do prazo, trabalho doméstico, férias reduzidas por faltas, seguro-desemprego nem multa por atraso no pagamento.

**Possíveis melhorias:** contrato de experiência encerrado antes do prazo e estimativa do seguro-desemprego.

## 13. Porcentagem

**Estágio:** Planejada.

- **Modos:** X% de Y; X é quantos % de Y; aumento ou desconto; variação entre dois valores.
- **Cálculo:** proporção direta; variação `(final − inicial) / inicial`.
- **Mostra:** resultado e a conta por extenso.
- **Atenção:** variação a partir de zero não existe e precisa de mensagem própria.

## 14. Regra de três

**Estágio:** Planejada.

- **Entradas:** três valores e o tipo, direta ou inversa.
- **Cálculo:** direta `x = b·c / a`; inversa `x = a·b / c`.
- **Mostra:** resultado e passo a passo.

## 15. Álcool ou gasolina

**Estágio:** Planejada.

- **Entradas:** preço dos dois combustíveis e consumo do carro com cada um (opcional).
- **Cálculo:** custo por quilômetro, `preço / (km por litro)`. Sem o consumo, usa a regra aproximada de 70%.
- **Mostra:** qual compensa, custo por quilômetro e economia por tanque.

## 16. IMC

**Estágio:** Planejada.

- **Entradas:** peso e altura.
- **Cálculo:** `peso / altura²`.
- **Mostra:** índice e faixa de referência da OMS para adultos.
- **Atenção:** avisar que não vale para crianças e gestantes e que não substitui avaliação profissional.

## 17. Comparador de whey protein

**Estágio:** Pronta. Falta publicar o site.

**Entradas:** para cada um dos dois produtos, peso do pacote, porção, proteína na porção, preço e cupom (opcional); proteína do whey por dia.

**Cálculo:**
- Proteína do pacote: `peso × proteína da porção ÷ porção`.
- Custo de 100 g de proteína: `preço com cupom ÷ proteína do pacote × 100`. É ele que decide qual compensa.
- Preço de empate: quanto o produto pior teria que custar para igualar o melhor.

**O que mostra:**
- Qual produto compensa mais, a diferença e o preço de empate; avisa quando o pacote mais barato não é o que compensa.
- Preço pago, teor e total de proteína, doses, custo por dose e preço por quilo, lado a lado.
- Custo por mês, pó por dia e duração do pacote no consumo informado.
- Rótulo de exemplo com a indicação de onde achar cada número.
- Botão para compartilhar o link com os valores.

**Limites:** peso de 10 g a 100 kg, até R$ 1 milhão, cupom de até 99%; a proteína não pode passar da porção, nem a porção passar do pacote.

**Possíveis melhorias:** mais de dois produtos, nome dos produtos, campo de frete.

## Próximos passos sugeridos

1. Publicar o site com as calculadoras 1, 2, 3, 4, 5, 6, 9, 10, 11 e 17, e a 12 depois da revisão trabalhista.
2. Atualizar as tabelas de trabalho assim que saírem os valores de 2027 (ver calculadora 9; os testes da 10, 11 e 12 também mudam).
3. Fazer 8, que reaproveita o cálculo da 1, e as do grupo Dia a dia (13 a 16), que não dependem de dados oficiais.
4. Acrescentar a série mensal do IPCA (433) ao `npm run taxas` e fazer a 7.
