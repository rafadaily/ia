/* Rafael Alves · Exercícios — regras em comum da Escala e do Saúde (sem tela e sem rede).
   Documentos data/saude-exe-AAAA-MM:
     it.{id}  = { id, d, p, tp, wk?, n?, min, s?, sf?, sit? }   dia, período (M, T, N), tipo, treino, nome, minutos, série e fim da série, situação (1 feito, 2 não feito)
     ord.{dia + período} = ordem das caixas daquele quadro na Escala; o que vem depois de '|' fica no fim do turno
   O que foi feito no app Treino (data/treino-AAAA-MM) é encontrado na hora de mostrar: nada é copiado. */
'use strict';
const EXERCICIOS = (() => {
  const p2 = n => String(n).padStart(2, '0');
  const TP = { box: 'Boxe', mus: 'Musculação', car: 'Corrida', out: 'Cardio' };
  const WK = { SA: 'Superior A', SB: 'Superior B', IA: 'Inferior A', IB: 'Inferior B' };
  const EST = { box: 60, mus: 120 };                                 // duração estimada, em minutos; nos demais, ele escolhe
  const DUR = [30, 45, 60, 90], PER = { M: 'Manhã', T: 'Tarde', N: 'Noite' }, OP = { M: 0, T: 1, N: 2 };
  const COR = { ponto: '#D14FB9', fundo: '#65245A', texto: '#F7CBEC' };

  const T = d => Date.parse(d + 'T12:00:00Z'), soma = (d, n) => new Date(T(d) + n * 864e5).toISOString().slice(0, 10);
  const valida = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(T(d)) && soma(d, 0) === d;
  const hoje = (t = Date.now()) => { const x = new Date(t); return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()); };
  const doc = d => 'saude-exe-' + d.slice(0, 7);
  const novoId = (t = Date.now()) => t.toString(36) + Math.random().toString(36).slice(2, 6);
  const limpo = t => String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const durTxt = m => { m = Math.round(+m || 0); return m <= 0 ? '' : m < 60 ? m + 'min' : Math.floor(m / 60) + 'h' + (m % 60 ? p2(m % 60) : ''); };
  const nome = e => e.tp === 'mus' ? WK[e.wk] || 'Musculação' : e.tp === 'out' ? e.n || 'Cardio' : TP[e.tp];

  /* o que está planejado: só entra o que tem dia, período e tipo conhecidos */
  const certo = e => e && valida(e.d) && TP[e.tp] && PER[e.p];
  const itens = dc => Object.entries((dc && dc.it) || {}).filter(([, e]) => certo(e)).map(([id, e]) => ({ ...e, id }));

  /* registro do app Treino visto como exercício */
  const inicio = r => r.ini || r.gi || '';
  const periodo = r => { let h = parseInt(inicio(r), 10); if (isNaN(h) && r.em) { const x = new Date(r.em); if (!isNaN(x) && hoje(x) === r.d) h = x.getHours(); } return isNaN(h) || h < 12 ? 'M' : h < 18 ? 'T' : 'N'; };
  const deReg = r => { const tp = { mus: 'mus', boxe: 'box', corrida: 'car' }[r.tp] || 'out'; return { tp, wk: tp === 'mus' && WK[r.wk] ? r.wk : undefined, n: tp === 'out' ? r.nome : undefined, min: r.min || (r.seg ? Math.round(r.seg / 60) : 0), p: periodo(r) }; };

  /* lugar de uma caixa no turno: a ordem que ele arrastou; sem ela, o treino feito na segunda metade do turno vai para o fim */
  const VAO = '|', META = { M: 9, T: 15, N: 21 };
  const tarde = e => { if (!e.reg || periodo(e.reg) !== e.p) return false; const h = parseInt(inicio(e.reg), 10); return !isNaN(h) && h >= META[e.p]; };
  const pos = (l, id, fim) => { const L = Array.isArray(l) ? l : [], i = L.indexOf(id), g = L.indexOf(VAO); return i >= 0 ? i : fim ? 2e6 : g >= 0 ? g - 0.5 : 1e6; };
  const noFim = (l, id, fim) => { const L = Array.isArray(l) ? l : [], i = L.indexOf(id), g = L.indexOf(VAO); return i >= 0 ? g >= 0 && i > g : !!fim; };

  /* tudo o que há em um dia. Cada treino feito é ligado ao planejado do mesmo tipo (na musculação, um treino vale pelo outro);
     o que não estava planejado entra como feito, e o que passou do dia sem ser feito fica como não feito. */
  function dia(d, dc, regs, h = hoje()) {
    const it = itens(dc).filter(e => e.d === d).sort((a, b) => a.id < b.id ? -1 : 1), R = (regs || []).filter(r => r && r.d === d).map(r => ({ r, x: deReg(r) })).sort((a, b) => inicio(a.r) < inicio(b.r) ? -1 : 1), par = new Map();
    const igual = (e, x) => e.tp === x.tp && (e.tp === 'mus' ? e.wk === x.wk : e.tp === 'out' ? limpo(e.n) === limpo(x.n) : true);
    [(e, x) => igual(e, x) && e.p === x.p, igual, (e, x) => e.tp === 'mus' && x.tp === 'mus' && !e.wk, (e, x) => e.tp === 'mus' && x.tp === 'mus', (e, x) => e.tp === 'out' && x.tp === 'out' && !e.n]
      .forEach(f => R.forEach(q => { if (q.ok) return; const e = it.find(e => !par.has(e.id) && f(e, q.x)); if (e) { par.set(e.id, q); q.ok = true; } }));
    const l = it.map(e => { const q = par.get(e.id); return q ? { ...e, wk: q.x.wk, n: q.x.n, min: q.x.min || e.min, sit: 1, sit0: e.sit, plan: true, reg: q.r } : { ...e, sit0: e.sit, sit: e.sit === 1 || e.sit === 2 ? e.sit : d < h ? 2 : 0, plan: true, reg: null }; })
      .concat(R.filter(q => !q.ok).map(q => ({ ...q.x, id: q.r.id, d, sit: 1, plan: false, reg: q.r })));
    const O = (dc && dc.ord) || {};
    return l.sort((a, b) => OP[a.p] - OP[b.p] || pos(O[d + a.p], a.id, tarde(a)) - pos(O[d + b.p], b.id, tarde(b)));
  }
  /* dia sem exercício: Repouso se o anterior teve exercício; senão, Sedentarismo. De hoje em diante, o planejado conta como feito. */
  const vazio = anterior => anterior.some(e => e.sit !== 2) ? 'Repouso' : 'Sedentarismo';

  /* dias de uma repetição: 'w' toda semana, 'q' a cada 14 dias */
  function datas(d, rec, ate) { if (rec !== 'w' && rec !== 'q') return [d]; const o = []; for (let x = d; x <= ate && o.length < 80; x = soma(x, rec === 'w' ? 7 : 14)) o.push(x); return o; }

  /* alterações para gravar, no formato { doc, p, v } (v null apaga).
     f: { id?, d, p, tp, wk, n, min, rec, ate }   antes: o exercício como estava, na edição   feito(d): situação de um dia que já passou */
  function salva(f, antes, feito, h = hoje()) {
    const b = { p: f.p, tp: f.tp, min: f.min };
    if (f.tp === 'mus' && WK[f.wk]) b.wk = f.wk; if (f.tp === 'out') b.n = String(f.n || '').trim().slice(0, 40) || 'Cardio';
    if (antes) {
      const e = { id: antes.id, d: f.d, ...b, ...(antes.s ? { s: antes.s, sf: antes.sf } : {}) }, sit = f.d < h ? feito(f.d) : f.d === antes.d ? antes.sit0 : 0; if (sit) e.sit = sit;
      return [...(doc(antes.d) !== doc(f.d) ? [{ doc: doc(antes.d), p: ['it', antes.id], v: null }] : []), { doc: doc(f.d), p: ['it', antes.id], v: e }];
    }
    const ds = datas(f.d, f.rec, f.ate), s = ds.length > 1 ? 's' + novoId() : null;
    return ds.map(d => { const id = novoId(), e = { id, d, ...b, ...(s ? { s, sf: ds[ds.length - 1] } : {}) }, sit = d < h ? feito(d) : 0; if (sit) e.sit = sit; return { doc: doc(d), p: ['it', id], v: e }; });
  }
  /* cancelar: só este, ou este e os próximos da série (docs: { nome do documento: conteúdo }) */
  const cancela = (e, docs, todos) => !todos || !e.s ? [{ doc: doc(e.d), p: ['it', e.id], v: null }]
    : Object.keys(docs).filter(k => /^saude-exe-\d{4}-\d\d$/.test(k)).flatMap(k => itens(docs[k]).filter(x => x.s === e.s && x.d >= e.d).map(x => ({ doc: k, p: ['it', x.id], v: null })));

  /* junta um valor em um caminho de um documento (v null apaga) e lê um caminho */
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  function poe(dc, p, v) { const o = { ...(dc || {}) }; let x = o; for (let i = 0; i < p.length - 1; i++) x = x[p[i]] = { ...(obj(x[p[i]]) ? x[p[i]] : {}) }; if (v == null) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = v; return o; }
  const pega = (dc, p) => p.reduce((x, k) => obj(x) ? x[k] : undefined, dc);

  return { TP, WK, EST, DUR, PER, COR, soma, valida, hoje, doc, novoId, durTxt, nome, itens, dia, vazio, VAO, pos, noFim, tarde, datas, salva, cancela, poe, pega };
})();
if (typeof module !== 'undefined') module.exports = EXERCICIOS;
