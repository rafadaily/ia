/* Rafael Alves · Saúde — relatório de exercícios em PDF (A4), desenhado no próprio navegador. Medidas em px: 794 × 1123. */
'use strict';
window.Relatorio = (() => {
  const E = 595.28 / 794, L = 52, W = 690, TOPO = 48, FIM = 1123 - 40 - 18 - 14, PRETO = '#171B24', CINZA = '#5A6272', FORTE = '#3E4655';
  const SUBE = { 'Inter-400': 0.969, 'Inter-600': 0.969, 'Inter-700': 0.969, 'Grotesk-600': 0.984 }, ALTO = { 'Inter-400': 1.21, 'Inter-600': 1.21, 'Inter-700': 1.21, 'Grotesk-600': 1.276 };
  let P, y, per;
  const fonte = (f, t, c = PRETO) => { P.setFont(f, 'normal'); P.setFontSize(t * E); P.setTextColor(c); };
  const limpa = t => String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/[^\u0020-\u017e\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u2212\u03bc]/g, '');
  const larg = (t, f, tm) => { P.setFont(f, 'normal'); P.setFontSize(tm * E); return P.getTextWidth(limpa(t)) / E; };
  /* escreve com o topo da linha em yt e altura de linha lh */
  function txt(t, x, yt, { f = 'Inter-400', s = 13, c = PRETO, a = 'left', lh = s * 1.45, max } = {}) { t = limpa(t); fonte(f, s, c); if (max) while (t.length > 1 && P.getTextWidth(t) / E > max) t = t.replace(/…$/, '').slice(0, -1).trimEnd() + '…'; P.text(t, x * E, (yt + (lh - s * ALTO[f]) / 2 + s * SUBE[f]) * E, { align: a }); }
  const linha = (x, yy, w, c, e = 1) => { P.setFillColor(c); P.rect(x * E, yy * E, w * E, e * E, 'F'); };
  const caixa = (x, yy, w, h, c, r = 0) => { P.setFillColor(c); r ? P.roundedRect(x * E, yy * E, w * E, h * E, r * E, r * E, 'F') : P.rect(x * E, yy * E, w * E, h * E, 'F'); };
  const nova = () => { P.addPage('a4', 'portrait'); y = TOPO; }, cabe = h => { if (y + h > FIM && y > TOPO + 1) { nova(); return true; } return false; };
  const titulo = (t, sub) => { txt(t, L, y, { f: 'Grotesk-600', s: 16 }); y += 23.2; if (sub) { txt(sub, L, y + 4, { s: 12, c: CINZA }); y += 21.4; } y += 10; };
  const soma1 = (l, f) => l.reduce((a, r) => a + (f(r) || 0), 0);

  function tabela(ws, cab, linhas, { pe, h = 30.85, cont } = {}) {
    const X = []; let x = L; ws.forEach(w => { X.push([x, x + w * W / 100]); x += w * W / 100; });
    const col = (r, yy, o) => r.forEach((c, i) => { const p = c && c.cor, t = p ? c.t : c; if (p) caixa(L, yy + (o.lh - 10) / 2, 10, 10, p, 3); txt(t, i ? X[i][1] : L + (p ? 18 : 0), yy, { ...o, a: i ? 'right' : 'left', max: i ? undefined : X[0][1] - L - (p ? 18 : 0) - 6 }); });
    const topo1 = () => { col(cab, y, { f: 'Inter-600', s: 12, c: CINZA, lh: 17.4 }); linha(L, y + 23.4, W, '#9AA2B1'); y += 24.4; };
    topo1();
    linhas.forEach(r => { if (y + h > FIM) { nova(); if (cont) titulo(cont + ' (continuação)'); topo1(); } col(r, y + (h - 1 - 18.85) / 2, { s: 13, lh: 18.85 }); linha(L, y + h - 1, W, '#DDE1E8'); y += h; });
    if (pe) { col(pe, y + (h - 1 - 18.85) / 2, { f: 'Inter-700', s: 13, lh: 18.85 }); y += h - 1; }
  }

  function colunas(x0, w, tit, G, f, tps, A = 168) {
    txt(tit, x0, y, { f: 'Grotesk-600', s: 16 }); const y0 = y + 33.2, n = G.length, g = n > 8 ? 3 : 6, cw = (w - g * (n - 1)) / n, bw = Math.min(32, cw * 0.72), v = G.map(q => tps.map(t => soma1(q.l.filter(r => R.tipo(r) === t), f))), T1 = v.map(a => a.reduce((p, q) => p + q, 0)), mx = Math.max(1, ...T1);
    const sz = Math.min(13, ...T1.filter(Boolean).map(t => 13 * Math.min(1, (cw + g - 2) / larg(nf(t), 'Inter-600', 13)))), rot = G.map(q => q.n[larg(q.n[0], 'Inter-400', 12) <= cw + g - 2 ? 0 : 1]), sr = Math.min(12, ...rot.map(t => 12 * Math.min(1, (cw + g - 2) / larg(t, 'Inter-400', 12))));
    v.forEach((a, i) => { const cx = x0 + i * (cw + g) + cw / 2; let yb = y0 + A; const l = a.map((q, k) => [q, k]).filter(q => q[0]);
      l.forEach(([q, k], j) => { const h = Math.max(1, q / mx * (A - 28)), fim = j === l.length - 1; P.setFillColor(R.TP[tps[k]][2]); if (fim && h > 5) { P.roundedRect((cx - bw / 2) * E, (yb - h) * E, bw * E, h * E, 4 * E, 4 * E, 'F'); P.rect((cx - bw / 2) * E, (yb - h + 4) * E, bw * E, (h - 4) * E, 'F'); } else P.rect((cx - bw / 2) * E, (yb - h) * E, bw * E, h * E, 'F'); yb -= h + 2; });
      if (T1[i]) txt(nf(T1[i]), cx, yb + 2 - 22, { f: 'Inter-600', s: sz, a: 'center', lh: 18.85 }); txt(rot[i], cx, y0 + A + 7, { s: sr, c: CINZA, a: 'center', lh: 17.4 }); });
    linha(x0, y0 + A, w, '#9AA2B1');
  }

  /* grupos do gráfico: semanas; em períodos longos, meses */
  function grupos(a, b, l) {
    const S = []; for (let s = R.segunda(a); s <= b; s = soma(s, 7)) S.push(s);
    if (S.length <= 14) return { u: 'semana', G: S.map(s => ({ s, n: [s === R.TESTE ? 'Teste' : 'Sem. ' + R.curtoSem(s).slice(1), R.curtoSem(s)], l: l.filter(r => R.segunda(r.d) === s) })), parte: [S[0] < a ? S[0] : null, soma(S[S.length - 1], 6) > b && S.length > 1 ? S[S.length - 1] : null].filter(Boolean) };
    return { u: 'mês', G: R.meses(a, b).map(m => { const t = R.porExtenso(m + '-01').slice(5).slice(0, 3); return { n: [t + '/' + m.slice(2, 4), t], l: l.filter(r => mesDe(r.d) === m) }; }), parte: [] };
  }

  function resumo(a, b, l, tps, escolha) {
    const nomes = escolha.map(t => ({ mus: 'musculação', box: 'boxe', car: 'cardio' })[t]), sub = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0], dias = R.dif(a, b) + 1, comCal = l.filter(r => r.cal), kc = soma1(l, r => r.cal), mi = soma1(l, r => r.min);
    txt('Rafael Alves', L, y, { f: 'Inter-600', s: 13, c: CINZA }); txt('Relatório de exercícios', L, y + 18.85, { f: 'Grotesk-600', s: 28, lh: 33.6 });
    txt(per, L + W, y + 14.75, { f: 'Inter-600', s: 14, a: 'right' }); txt(sub[0].toUpperCase() + sub.slice(1), L + W, y + 35, { s: 12, c: CINZA, a: 'right' }); linha(L, y + 66.5, W, PRETO, 2); y += 90.5;
    // assiduidade: só os dias previstos, dos tipos escolhidos, a partir do primeiro treino registrado
    const ini = inicioTreinos(), T0 = treinos(0), h = hoje(); let prev = 0, ok = 0;
    for (let s = R.segunda(a); s <= b; s = soma(s, 7)) R.planoDe(cfg(), s).forEach((n, i) => { const d = soma(s, i), tp = R.tipoPlano(n); if (!tp || d < a || d > b || !ini || d < ini || !escolha.includes(tp === 'out' ? 'car' : tp)) return; const z = R.situacao(n, T0.filter(r => r.d === d), (((mesS(d) || {}).dia || {})[d] || {}).tr || 0, d, h, ini); if (z === 1) { ok++; prev++; } else if (z === 2 || d < h) prev++; });
    const Q = [['Treinos', String(l.length), nf(l.length / dias * 7, 1) + ' por semana'], ['Tempo total', R.dur(mi), R.dur(mi / l.length) + ' por treino'], ['Calorias', comCal.length ? nf(kc) + ' kcal' : '–', comCal.length ? nf(kc / comCal.length) + ' kcal por treino' : ''], ['Assiduidade', prev ? nf(ok / prev * 100) + '%' : '–', prev ? ok + ' de ' + prev + ' previstos' : '']];
    Q.forEach((q, i) => { const x = L + i * 175; P.setDrawColor('#C9CFDA'); P.setLineWidth(E); P.roundedRect((x + 0.5) * E, (y + 0.5) * E, 164 * E, 90.25 * E, 12 * E, 12 * E, 'S'); txt(q[0], x + 15, y + 13, { s: 12, c: CINZA }); txt(q[1], x + 15, y + 30.4, { f: 'Inter-600', s: Math.min(21, 21 * 137 / larg(q[1], 'Inter-600', 21)), lh: 30.45 }); txt(q[2], x + 15, y + 60.85, { s: 12, c: CINZA }); }); y += 113.25;
    const med = q => { const c = q.filter(r => r.cal); return c.length ? nf(soma1(c, r => r.cal) / c.length) : '–'; }, cal = q => q.some(r => r.cal) ? nf(soma1(q, r => r.cal)) : '–';
    titulo('Por tipo de exercício'); tabela([34, 14, 20, 16, 16], ['Tipo', 'Treinos', 'Tempo', 'Calorias', 'Média (kcal)'], tps.map(t => { const q = l.filter(r => R.tipo(r) === t); return [{ cor: R.TP[t][2], t: R.TP[t][0] }, q.length, R.dur(soma1(q, r => r.min)), cal(q), med(q)]; }), { pe: ['Total', l.length, R.dur(mi), cal(l), med(l)] }); y += 22;
    const { u, G, parte } = grupos(a, b, l), w = (W - 34) / 2; if (G.length <= 7) { colunas(L, w, 'Treinos por ' + u, G, () => 1, tps); colunas(L + w + 34, w, 'Calorias por ' + u, G, r => r.cal, tps); y += 33.2 + 192.4; }
    else { colunas(L, W, 'Treinos por ' + u, G, () => 1, tps, 100); y += 33.2 + 124.4 + 20; colunas(L, W, 'Calorias por ' + u, G, r => r.cal, tps, 100); y += 33.2 + 124.4; }   // muitas semanas: um gráfico embaixo do outro
    if (parte.length) { const p = parte.map(s => s === R.TESTE ? 'teste' : R.curtoSem(s).slice(1)); txt(p.length > 1 ? 'Semanas ' + p.join(' e ') + ' aparecem só com os dias dentro do período.' : 'Semana ' + p[0] + ' aparece só com os dias dentro do período.', L, y + 12, { s: 12, c: CINZA }); y += 29.4; } y += 22;
    const gr = R.porGrupo(l); if (!Object.keys(gr).length) return;
    const O = Object.keys({ ...R.metaGrupos(TR.WK), ...gr }).map(k => [k, gr[k] || 0]).sort((p, q) => q[1] - p[1]), n = Math.ceil(O.length / 2), hl = 27.85; cabe(33.2 + 26.4 + n * hl); titulo('Séries por grupo muscular');
    [0, 1].forEach(c => { const x = L + c * (w + 34); txt('Total', x + w - 80, y, { f: 'Inter-600', s: 12, c: CINZA, a: 'right' }); txt('Por semana', x + w, y, { f: 'Inter-600', s: 12, c: CINZA, a: 'right' }); }); y += 26.4;
    O.forEach(([k, v], i) => { const x = L + (i % 2) * (w + 34), yy = y + Math.floor(i / 2) * hl, bx = x + 86, bw = w - 86 - 122; txt(k, x, yy); caixa(bx, yy + 5, bw, 9, '#E8EBF1', 3); if (v) caixa(bx, yy + 5, Math.max(6, bw * v / O[0][1]), 9, R.TP.mus[2], 3); txt(v, x + w - 80, yy, { f: 'Inter-700', a: 'right' }); txt(nf(v / dias * 7, 1), x + w, yy, { a: 'right' }); }); y += n * hl + 13;
  }

  const maior = e => Math.max(0, ...(e.s || []).map(s => +s.c || 0)), kg = (v, un) => v ? nf(v, R.casas(v)) + ' ' + un : '–';
  function cargas(l) {
    const nomes = [...new Set([...Object.values(TR.WK).map(w => w[0]), ...l.map(r => r.nome)])].filter(n => l.some(r => r.nome === n)), B = nomes.map(n => { const m = new Map(); l.filter(r => r.nome === n).forEach(r => r.ex.forEach(e => { if (!maior(e)) return; const k = e.k || e.nome, z = m.get(k) || { nome: e.nome, un: e.un, v: [] }; z.nome = e.nome; z.v.push(maior(e)); m.set(k, z); })); return [n, [...m.values()].map(z => { const p = z.v[0], u = z.v[z.v.length - 1], d = z.v.length > 1 ? (u / p - 1) * 100 : null; return [z.nome, kg(p, z.un), kg(u, z.un), d === null ? '–' : (nf(d) !== '0' && d > 0 ? '+' : '') + nf(d) + '%']; })]; }).filter(q => q[1].length);
    if (!B.length) return; if (y > TOPO + 1) nova(); titulo('Evolução das cargas', 'Primeiro e último treino do período em que o exercício foi feito (maior carga do treino).'); y += 10;
    B.forEach(([n, r]) => { cabe(27.6 + 24.4 + Math.min(r.length, 9) * 27.85); txt(n, L, y, { f: 'Inter-700', s: 13.5 }); y += 27.6; tabela([49, 18, 18, 15], ['Exercício', 'Primeira carga', 'Última carga', 'Variação'], r, { h: 27.85, cont: 'Evolução das cargas' }); y += 20; });
  }

  /* séries de um exercício: junta as que têm a mesma carga ("50 kg × 10 · 9" ou "50 kg × 10 / 52,5 × 9 · 8") */
  function series(e) { const g = []; let un = 0; (e.s || []).forEach(s => { const c = +s.c || 0, u = g[g.length - 1]; if (u && u.c === c) u.r.push(s.r); else g.push({ c, r: [s.r] }); }); return g.map(q => (q.c ? nf(q.c, R.casas(q.c)) + (un++ ? '' : ' ' + e.un) + ' × ' : '') + q.r.join(' · ')).join(' / ') + (e.alvo && e.alvo.cp === 's' ? ' s' : ''); }
  function musculacao(l) {
    const w = (W - 34) / 2, bloco = r => { const q = r.ex.map(e => { const t = series(e); return { n: e.nome, t, dois: larg(e.nome, 'Inter-400', 12) + larg(t, 'Inter-400', 12) + 8 > w }; }); return { r, q, h: 23.85 + q.reduce((s, x) => s + 4 + (x.dois ? 32 : 16), 0) }; };
    const B = l.map(bloco), sub = 'Carga × repetições de cada série.'; if (y > TOPO + 1) nova(); titulo('Musculação', sub);
    for (let i = 0; i < B.length; i += 2) {
      const par = B.slice(i, i + 2), h = Math.max(...par.map(b => b.h)); if (y + h > FIM && y > TOPO + 60) { nova(); titulo('Musculação (continuação)'); }
      par.forEach((b, c) => { const x = L + c * (w + 34), r = b.r, d = durT(r) + (r.cal ? ' · ' + kcalT(r) : ''), wd = larg(d, 'Inter-400', 13); let yy = y; txt(sdd(r.d) + ' · ' + r.nome, x, yy, { f: 'Inter-700', max: w - wd - 8 }); txt(d, x + w, yy, { c: FORTE, a: 'right' }); linha(x, yy + 22.85, w, '#9AA2B1'); yy += 23.85;
        b.q.forEach(q => { yy += 4; txt(q.n, x, yy, { s: 12, lh: 16, max: w }); if (q.dois) yy += 16; txt(q.t, x + w, yy, { s: 12, lh: 16, a: 'right', max: w }); yy += 16; }); }); y += h + 15;
    }
    y += 7;
  }
  const lista1 = (t, ws, cab, l) => { if (!l.length) return; cabe(33.2 + 24.4 + Math.min(3, l.length) * 30.85); titulo(t); tabela(ws, cab, l, { cont: t }); y += 22; };

  function gera(a, b, escolha) {
    const { jsPDF } = window.jspdf; P = new jsPDF({ unit: 'pt', format: 'a4', compress: true }); for (const k in FONTES_PDF) { P.addFileToVFS(k + '.ttf', FONTES_PDF[k]); P.addFont(k + '.ttf', k, 'normal'); }
    const l = treinos(0).filter(r => r.d >= a && r.d <= b && escolha.includes(R.tipo(r) === 'out' ? 'car' : R.tipo(r))), de = t => l.filter(r => R.tipo(r) === t), tps = Object.keys(R.TP).filter(t => de(t).length), D1 = r => sdd(r.d); per = R.dda(a) + ' a ' + R.dda(b); y = TOPO;
    P.setProperties({ title: 'Relatório de exercícios', subject: per, author: 'Rafael Alves' }); P.setLanguage('pt-BR');
    resumo(a, b, l, tps, escolha); const m = de('mus').filter(r => r.ex); if (m.length) { cargas(m); musculacao(m); }
    lista1('Boxe', [28, 30, 20, 22], ['Data', 'Horário', 'Duração', 'Calorias'], de('box').map(r => [D1(r), horaT(r), durT(r), kcalT(r)]));
    lista1('Caminhada / Corrida', [18, 14, 15, 18, 20, 15], ['Data', 'Distância', 'Duração', 'Velocidade média', 'Horário', 'Calorias'], de('car').map(r => [D1(r), r.km ? nf(r.km, 2) + ' km' : '–', durT(r), velT(r), horaT(r), kcalT(r)]));
    lista1('Outras atividades', [18, 28, 20, 16, 18], ['Data', 'Atividade', 'Horário', 'Duração', 'Calorias'], de('out').map(r => [D1(r), r.nome, horaT(r), durT(r), kcalT(r)]));
    const n = P.getNumberOfPages(); for (let i = 1; i <= n; i++) { P.setPage(i); txt('Rafael Alves · Relatório de exercícios · ' + per, L, 1065.6, { s: 12, c: CINZA }); txt('Página ' + i + ' de ' + n, L + W, 1065.6, { s: 12, c: CINZA, a: 'right' }); }
    P.save('Relatório de exercícios ' + R.dda(a).replace(/\//g, '-') + ' a ' + R.dda(b).replace(/\//g, '-') + '.pdf');
  }
  return { gera };
})();
