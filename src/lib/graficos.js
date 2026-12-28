/* Gráfico de linhas/áreas em SVG, sem dependências, reaproveitável nas próximas calculadoras.
   criarGrafico(elemento) devolve desenhar({ rotulo, series, empilhado, tituloX, formatoY, formatoYCurto, eixoX })
   series: [{ nome, valores, classe }], onde classe define a cor no CSS (s-destaque, s-neutra, s-apagada, s-azul).
   referencia (opcional): { nome, valores }, linha tracejada como uma meta.
   marco (opcional): { i, nome, nomeCurto }, linha vertical que separa duas fases. */
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, pai, texto) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (texto != null) e.textContent = texto;
  if (pai) pai.appendChild(e);
  return e;
};
const html = (tag, classe, pai, texto) => {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto != null) e.textContent = texto;
  if (pai) pai.appendChild(e);
  return e;
};

function passoRedondo(max, alvo) {
  const bruto = max / alvo, base = Math.pow(10, Math.floor(Math.log10(bruto)));
  return [1, 2, 2.5, 5, 10].map((m) => m * base).find((p) => p >= bruto);
}

export function criarGrafico(el) {
  let cfg = null, indice = null, geo = null;
  const legenda = html('div', 'legenda', el);
  const palco = html('div', 'palco', el);
  const dica = html('div', 'dica', palco);
  dica.hidden = true;
  dica.setAttribute('role', 'status');

  function desenhar(novo) {
    if (novo) { cfg = novo; indice = null; }
    if (!cfg) return;
    const L = palco.clientWidth;
    if (!L) return;
    const A = L < 520 ? 260 : 340;
    const n = cfg.series[0].valores.length;

    // Empilhado: cada série guarda a base e o topo da sua faixa.
    const base = new Array(n).fill(0);
    const faixas = cfg.series.map((s) => {
      const de = base.slice();
      const ate = s.valores.map((v, i) => (cfg.empilhado ? (base[i] += v) : v));
      return { ...s, de, ate };
    });
    const max = Math.max(...faixas.flatMap((f) => [f.ate[0], Math.max(...f.ate)]), ...(cfg.referencia?.valores ?? []), 1);
    const passo = passoRedondo(max, 4);
    const topo = Math.ceil(max / passo - 1e-9) * passo;

    const m = { t: 14, b: 30, e: 74 };
    const y = (v) => A - m.b - (v / topo) * (A - m.t - m.b);
    // Nomes na ponta das linhas só quando cabem; senão, legenda, dica e tabela carregam os valores.
    const alturas = faixas.map((f) => y(f.ate[n - 1])).sort((a, b) => a - b);
    const nomesNoFim = !cfg.empilhado && L >= 520 && alturas.every((v, i) => !i || v - alturas[i - 1] >= 18);
    m.d = nomesNoFim ? 164 : 12;
    const x = (i) => m.e + (i / (n - 1)) * (L - m.e - m.d);
    geo = { L, m, x, y, n, faixas, A };

    legenda.replaceChildren();
    for (const f of faixas) {
      const item = html('span', 'legenda-item', legenda);
      html('i', (cfg.empilhado ? 'chave-area ' : 'chave-linha ') + f.classe, item);
      item.append(f.nome);
    }

    if (cfg.referencia) {
      const item = html('span', 'legenda-item', legenda);
      html('i', 'chave-linha s-referencia', item);
      item.append(cfg.referencia.nome);
    }

    palco.querySelector('svg')?.remove();
    const g = svg('svg', { width: L, height: A, viewBox: `0 0 ${L} ${A}`, role: 'img', tabindex: 0, 'aria-label': cfg.rotulo });
    palco.prepend(g);

    for (let v = 0; v <= topo + passo / 2; v += passo) {
      svg('line', { class: 'grade', x1: m.e, x2: L - m.d, y1: y(v), y2: y(v) }, g);
      svg('text', { class: 'tique', x: m.e - 10, y: y(v) + 4, 'text-anchor': 'end' }, g, cfg.formatoYCurto(v));
    }
    const cabem = Math.max(2, Math.floor((L - m.e - m.d) / 64));
    for (const t of cfg.eixoX(n - 1, cabem))
      svg('text', { class: 'tique', x: x(t.i), y: A - 8, 'text-anchor': !nomesNoFim && x(t.i) > L - 40 ? 'end' : 'middle' }, g, t.texto);

    const caminho = (vs) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join('');
    if (cfg.empilhado)
      for (const f of faixas)
        svg('path', { class: 'area ' + f.classe, d: caminho(f.ate) + f.de.map((v, i) => [i, v]).reverse().map(([i, v]) => `L${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join('') + 'Z' }, g);
    // Empilhado: a faixa de baixo é desenhada por último, para aparecer onde a de cima vale zero.
    for (const f of cfg.empilhado ? [...faixas].reverse() : faixas) svg('path', { class: 'linha ' + f.classe, d: caminho(f.ate) }, g);

    if (cfg.marco) {
      const xm = x(cfg.marco.i), cabeADireita = xm + (L < 520 ? 90 : 170) < L; // o nome fica embaixo, longe do pico das linhas
      svg('line', { class: 'referencia s-referencia', x1: xm, x2: xm, y1: m.t, y2: A - m.b }, g);
      svg('text', { class: 'referencia-nome', x: xm + (cabeADireita ? 8 : -8), y: A - m.b - 10, 'text-anchor': cabeADireita ? 'start' : 'end' }, g, L < 520 ? cfg.marco.nomeCurto : cfg.marco.nome);
    }
    if (cfg.referencia) {
      const { nome, valores } = cfg.referencia, y0 = y(valores[0]);
      const abaixo = y0 < 26 || valores.at(-1) > valores[0]; // sem espaço em cima, ou a linha subiria por cima do nome
      svg('path', { class: 'referencia s-referencia', d: caminho(valores) }, g);
      svg('text', { class: 'referencia-nome', x: x(0) + 6, y: abaixo ? y0 + 17 : y0 - 7 }, g, `${nome}: ${cfg.formatoYCurto(valores[0])}`);
    }

    if (nomesNoFim)
      for (const f of faixas) {
        const fim = f.ate[n - 1];
        svg('circle', { class: 'ponto ' + f.classe, cx: x(n - 1), cy: y(fim), r: 4 }, g);
        const t = svg('text', { class: 'fim-valor', x: x(n - 1) + 12, y: y(fim) + 4 }, g, cfg.formatoYCurto(fim));
        svg('tspan', { class: 'tique', dx: 6 }, t, f.nomeCurto ?? f.nome);
      }

    const mira = svg('g', { class: 'mira', visibility: 'hidden' }, g);
    svg('line', { y1: m.t, y2: A - m.b }, mira);
    for (const f of faixas) svg('circle', { class: 'ponto ' + f.classe, r: 4 }, mira);
    geo.mira = mira;

    g.addEventListener('pointermove', (ev) => {
      const px = ev.clientX - g.getBoundingClientRect().left;
      apontar(Math.round(((px - m.e) / (L - m.e - m.d)) * (n - 1)));
    });
    g.addEventListener('pointerleave', () => { if (document.activeElement !== g) apontar(null); });
    g.addEventListener('focus', () => { if (g.matches(':focus-visible')) apontar(indice ?? n - 1); });
    g.addEventListener('blur', () => apontar(null));
    g.addEventListener('keydown', (ev) => {
      const pulo = ev.shiftKey ? 12 : 1, atual = indice ?? n - 1;
      const alvo = { ArrowLeft: atual - pulo, ArrowRight: atual + pulo, Home: 0, End: n - 1 }[ev.key];
      if (ev.key === 'Escape') return apontar(null);
      if (alvo == null) return;
      ev.preventDefault();
      apontar(alvo);
    });
    apontar(indice);
  }

  function apontar(i) {
    if (i == null) {
      indice = null;
      dica.hidden = true;
      geo.mira.setAttribute('visibility', 'hidden');
      return;
    }
    const { mira, faixas, x, y, n, L } = geo;
    indice = i = Math.max(0, Math.min(n - 1, i));
    mira.setAttribute('visibility', 'visible');
    const [reta, ...pontos] = mira.children;
    reta.setAttribute('x1', x(i));
    reta.setAttribute('x2', x(i));
    pontos.forEach((p, k) => { p.setAttribute('cx', x(i)); p.setAttribute('cy', y(faixas[k].ate[i])); });

    dica.replaceChildren();
    html('div', 'dica-titulo', dica, cfg.tituloX(i));
    const linha = (nome, valor, classe) => {
      const d = html('div', 'dica-linha', dica);
      html('i', 'chave-linha ' + classe, d);
      html('b', '', d, cfg.formatoY(valor));
      html('span', '', d, nome);
    };
    if (cfg.empilhado) linha(cfg.nomeTotal, faixas.at(-1).ate[i], 's-nenhuma');
    for (const f of [...faixas].reverse()) linha(f.nome, f.valores[i], f.classe);
    if (cfg.referencia) linha(cfg.referencia.nome, cfg.referencia.valores[i], 's-referencia');
    dica.hidden = false;
    const w = dica.offsetWidth, direita = x(i) + 14;
    dica.style.left = Math.max(0, direita + w > L ? x(i) - w - 14 : direita) + 'px';
  }

  let largura = 0;
  new ResizeObserver(() => {
    if (palco.clientWidth !== largura) { largura = palco.clientWidth; desenhar(); }
  }).observe(palco);
  return desenhar;
}
