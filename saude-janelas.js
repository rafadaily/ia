/* Rafael Alves · Saúde — janelas: faixas, refeição, medidas, metas, exames, relatório e histórico. */
'use strict';
const mesesH = () => { const h = hoje(); return [...new Set([mesDe(soma(h, 1)), mesDe(h), mesDe(soma(mesDe(h) + '-01', -1))])]; };   // o mês do histórico segue o horário universal: à noite, no fim do mês, já é o seguinte
const txt = v => v === null || v === undefined || v === '' ? '' : String(v).replace('.', ',').replace(/^-/, '−');
const naoOuExcluir = (perg, a) => dl.conf ? `<div class="cxi" style="flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;border-color:#5A2626"><span>${perg}</span><span style="display:flex;gap:8px"><button class="btn e" data-a="naoExc">Não</button><button class="btn" style="background:#571B1B;border-color:#7A2A2A;color:#FFD0D0" data-a="${a}">Excluir</button></span></div>` : `<button class="lk ex" data-a="pedeExc">Excluir</button>`;
const LG = [['#A92B2B', 'Alerta'], ['#EAB308', 'Não cumprida'], ['#22C55E', 'Cumprida'], ['#3B82F6', 'Excedente']];
const linhaCor = (c, n, t, w = 96) => `<div style="display:flex;align-items:center;gap:10px;font-size:13px"><i style="width:26px;height:8px;border-radius:4px;background:${c};flex:none"></i><b style="flex:0 0 ${w}px">${n}</b><span style="color:#B4BCCB">${t}</span></div>`;
const erroL = t => `<div role="alert" style="font-size:13px;color:#FF8F8F;min-height:19px">${t || ''}</div>`;
const fecha = () => { if (window.Camera) Camera.para(); dl = null; render(); };
const grava = (ops, t) => { fecha(); Banco.grava(ops, t); };

/* ---------- alimentos: tabela TACO, os que você já usou e código de barras ---------- */
const Comida = {
  taco: null, pedindo: false,
  carrega() { if (this.taco || this.pedindo) return; this.pedindo = true; fetch('saude/taco-1.json').then(r => r.json()).then(j => { this.taco = j.map(x => ({ n: x[0], k: x[1], p: x[2], c: x[3], f: x[4], b: R.limpo(x[0]).replace(/,/g, '') })); redesenha(); }).catch(() => {}).finally(() => { this.pedindo = false; }); },
  meus() { return Object.values(cfg().alim || {}).filter(a => a && a.n).map(a => ({ ...a, meu: true, b: R.limpo(a.n) })); },
  busca(t) {
    const w = R.limpo(t).split(/\s+/).filter(Boolean); if (!w.length) return [];
    const nota = a => (a.b.startsWith(w[0]) ? 0 : a.b.includes(' ' + w[0]) ? 1 : 2) + (a.meu ? -3 : 0) + (/\bcr[ua]s?\b/.test(a.b) && !/\bcru/.test(w.join(' ')) ? 0.5 : 0);
    return [...this.meus(), ...(this.taco || [])].filter(a => w.every(x => a.b.includes(x))).sort((a, b) => nota(a) - nota(b) || a.b.length - b.b.length).slice(0, 7);
  }
};
const unid = i => i.un || 'g', qtdT = i => nf(i.g, R.casas(i.g)) + ' ' + (unid(i) === 'porção' && i.g !== 1 ? 'porções' : unid(i));
const passoDe = i => unid(i) === 'g' || unid(i) === 'ml' ? (i.g <= 10 ? 1 : i.g <= 40 ? 5 : 10) : 0.5;
const escala1 = (i, g) => { const x = i.b || { k: i.k / (i.g || 1), p: i.p / (i.g || 1), c: (i.c || 0) / (i.g || 1), f: (i.f || 0) / (i.g || 1) }; return { ...i, b: x, g, k: x.k * g, p: x.p * g, c: x.c * g, f: x.f * g }; };
const itemDe = (a, g = 100) => escala1({ n: a.n, un: a.un || 'g', b: { k: a.k / 100, p: a.p / 100, c: (a.c || 0) / 100, f: (a.f || 0) / 100 } }, a.g || g);
const guarda = i => ({ n: i.n, g: Math.round(i.g * 100) / 100, un: unid(i), k: Math.round(i.k * 10) / 10, p: R.r1(i.p), c: R.r1(i.c || 0), f: R.r1(i.f || 0) });

Object.assign(ABRE, {
  fx(k, d) { const f = {}; Object.keys(R.FX).forEach(x => { f[x] = fx(x, hoje()).map(txt); }); const v = d ? ((mesS(d) || {}).dia || {})[d] || {} : {}, s = v.son || {};
    const o = { fk: k, d, f, gas: txt(v.gas && v.gas.v), hs: s.seg ? Math.floor(s.seg / 3600) + ':' + R.p2(Math.round(s.seg % 3600 / 60)) : '', nota: txt(s.nota), prof: txt(s.prof) }; o.antes = JSON.stringify([o.gas, o.hs, o.nota, o.prof]);
    o.muda = (c, x) => { if (/^\d$/.test(c)) dl.f[dl.fk][+c] = x; else dl[c] = x; }; return o; },
  mac() { const f = {}; Object.keys(R.MAC).forEach(k => { f[k] = R.macDe(cfg(), k, hoje()).map(txt); }); return { f, muda: (c, v) => { dl.f[c[0]][+c[1]] = v; } }; },
  ref(d, id, sid, nova) {
    Comida.carrega(); const m = mesS(d), r = id && m && m.ref && m.ref[id], s = sid && (cfg().salvas || {})[sid], h = d === hoje() ? R.hora() : '12:00';
    const o = r ? { id, h: r.h, cat: r.cat, catM: true, it: r.it.map(i => ({ ...i })) } : { h, cat: R.catDe(h), catM: false, it: s ? s.it.map(i => ({ ...i })) : [] };
    return { ...o, d, modo: 0, q: '', sid: s ? sid : null, sal: false, nome: s ? s.nome : '', nova: !!nova, na: null, cod: '', msg: '',
      muda(c, v) { if (c === 'h') { dl.h = v; if (!dl.catM && v) dl.cat = R.catDe(v); } else if (c === 'cat') { dl.cat = v; dl.catM = true; } else if (c[0] === '#') { const g = R.num(v), i = +c.slice(1); dl.it[i] = { ...escala1(dl.it[i], g > 0 ? g : 0), dig: v }; } else if (c.startsWith('na.')) dl.na[c.slice(3)] = v; else dl[c] = v; },
      enter(el) { const c = el.dataset.c; if (c === 'q') { const l = Comida.busca(dl.q); if (l.length) A.poeAlim('0'); else if (dl.q.trim()) A.novoAlim(); } else if (c === 'cod') A.codigo(); else if (c.startsWith('na.')) A.okAlim(); else { el.blur(); } } };
  },
  det(id) { return { id, ver: true }; }, imc() { return { ver: true }; }, vfoto(id) { return { id, ver: true }; }, hmed() { return { ver: true }; }, hal() { mesesH().forEach(m => doc('saude-hist-' + m)); return { ver: true }; },
  rel() { return { pz: 'm', de: inicioTreinos() || INI, ate: hoje(), tps: ['mus', 'box', 'car'] }; },
  exn(d) { return { d: d || hoje(), p: 'M', tp: 'box', wk: '', n: '', dur: '45', durx: '', rec: 'none', ate: '', feito: false, antes: null }; },
  exe(d, id) { const e = exDia(d).find(x => x.id === id), fixa = EX.DUR.includes(e.min); return { d, p: e.p, tp: e.tp, wk: e.wk || '', n: e.n || '', dur: fixa ? String(e.min) : 'x', durx: fixa ? '' : txt(e.min), rec: 'none', ate: '', feito: e.sit0 === 1, antes: e }; },
  exc(d, id) { return { e: exDia(d).find(x => x.id === id) }; },
  pad() { const P = cfg().padrao || {}, o = {}; for (let i = 0; i < 7; i++) o[i] = { e: '', p: '', ...(P[i] || {}) }; return { P: o, muda: (c, v) => { const x = dl.P[c[0]]; x[c[1]] = v; if (c[1] === 'e') x.p = v ? x.p || 'M' : ''; } }; },
  med(d) { return { ...formMed(d || hoje()), muda(c, v) { if (c === 'd') { if (R.valida(v)) { const n = formMed(v); if (!dl.tocou || n.tem) Object.assign(dl, n); else dl.d = v; dl.tem = n.tem; } } else { dl.v[c] = v; dl.tocou = true; } } }; },
  fc(k) { return { k, f: R.fcDe(cfg(), k).map(txt), muda: (c, v) => { dl.f[+c] = v; } }; },
  foto() { return { d: hoje(), lado: 'frente', img: '' }; },
  meta(k) { const M = R.metasDe(cfg()), ls = Object.keys(R.GV).filter(x => !M[x]), nova = !k || !M[k], g = nova && !k ? ls[0] : k; return { k: g, nova, v: nova ? '' : txt(M[g].v), z: nova ? '' : M[g].z }; },
  inc() { return { ab: 'exa', ...listaEx(null), s: '', i: '', pd: hoje(), ph: R.hora(), nome: '', dose: '', md: hoje(), rep: '0', muda: mudaEx }; },
  exd(d) { return { ...listaEx(d), de: d, muda: mudaEx }; },
  epa(id) { const p = lab().pa[id]; return { id, s: txt(p.s), i: txt(p.i), pd: p.d, ph: p.h || '' }; },
  erem(id) { const r = lab().rem[id]; return { id, nome: r.nome, dose: r.dose || '', md: r.d, rep: String(r.rep || 0), ate: r.ate || '' }; },
  lx(k) { return { k, f: R.faixaLab(cfg(), lab(), k).map(txt), muda: (c, v) => { dl.f[+c] = v; } }; }
});
function formMed(d) { const m = (corpo().med || {})[d], v = {}; Object.keys(R.MED).forEach(k => { v[k] = m && m[k] != null ? txt(m[k]) : ''; }); return { d, v, tem: !!m, tocou: false }; }
function listaEx(d) { const L = lab(), l = d ? Object.entries((L.ex || {})[d] || {}).map(([k, v]) => ({ k, v: txt(v) })) : []; return { ex: l, xd: d || hoje(), lido: !!d, lendo: false, msg: '', add: '' }; }
function mudaEx(c, v) { if (c[0] === '#') dl.ex[+c.slice(1)].v = v; else if (c[0] === '@') { const [i, k] = c.slice(1).split('.'); dl.ex[+i].novo[k] = v; } else if (c === 'add') { if (v) { dl.ex.push(v === 'outro' ? { k: 'x' + R.novoId(), v: '', novo: { nome: '', un: '' } } : { k: v, v: '' }); dl.add = ''; } } else dl[c] = v; }

const JANELAS = {
  fx() {
    const k = dl.fk, F = R.FX[k], f = dl.f[k], n = f.map(R.num), ok = R.ordemOk(k, n), u = ' ' + F.u, L = v => v === null ? '…' : R.lim(k, v), menor = F.s < 0;
    const T = menor ? ['acima de ' + L(n[0]) + u, L(n[2]) + ' a ' + L(n[0]) + u, L(n[1]) + ' a ' + L(n[2]) + u, 'abaixo de ' + L(n[1]) + u] : ['abaixo de ' + L(n[0]) + u, L(n[0]) + ' a ' + L(n[1]) + u, L(n[1]) + ' a ' + L(n[2]) + u, 'acima de ' + L(n[2]) + u];
    const im = k === 'sal' ? '' : 'decimal', dia = dl.d && (k === 'gas' || k === 'son');
    return janela('Faixas de meta', topo('Faixas de meta') + `<div class="seg e" role="group" aria-label="Indicador">${segs(Object.keys(R.FX).map(x => [x, R.FX[x].n]), k, 'fk')}</div>`
      + (dia ? k === 'gas' ? `<div class="g2">${campo('Gasto de ' + sdd(dl.d) + ' (kcal)', 'gas', dl.gas, { im: 'numeric', ph: 'vem do Garmin' })}</div>` : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:end">${campo('Sono de ' + sdd(dl.d) + ' (h:min)', 'hs', dl.hs, { ph: '7:30' })}${campo('Nota', 'nota', dl.nota, { im: 'numeric' })}${campo('Profundo (min)', 'prof', dl.prof, { im: 'numeric' })}</div>` : '')
      + `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:end">${campo((menor ? 'Alerta acima de' : 'Alerta abaixo de') + ' (' + F.u + ')', '0', f[0], { im })}${campo('Meta: mínimo (' + F.u + ')', '1', f[1], { im })}${campo('Meta: máximo (' + F.u + ')', '2', f[2], { im })}</div><div class="num cxi">${LG.map((x, i) => linhaCor(x[0], x[1], T[i])).join('')}</div>${erroL(dl.erro || (ok ? '' : 'Os limites precisam seguir a ordem das faixas.'))}<div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="restFx">Restaurar</button><button class="btn pri" style="flex:2" data-a="salvaFx"${Object.keys(R.FX).every(x => R.ordemOk(x, dl.f[x].map(R.num))) ? '' : ' disabled'}>Salvar</button></div>`);
  },
  mac() { return janela('Metas de macronutrientes', topo('Metas de macronutrientes') + `<div class="num" style="display:flex;flex-direction:column;gap:12px">${Object.keys(R.MAC).map(k => `<div style="display:grid;grid-template-columns:100px 1fr 1fr;gap:10px;align-items:end"><b style="line-height:44px;color:${R.MAC[k][1]}">${R.MAC[k][0]}</b>${campo('De (g)', k + '0', dl.f[k][0], { im: 'numeric' })}${campo('Até (g)', k + '1', dl.f[k][1], { im: 'numeric' })}</div>`).join('')}</div>${botoes('Salvar', 'salvaMac', !Object.values(dl.f).every(x => R.num(x[0]) !== null && R.num(x[1]) > R.num(x[0])))}`); },

  ref() {
    const t = R.somar(dl.it), v = vDia(dl.d), eu = dl.id && v.refs.find(r => r.id === dl.id), fa = fx('ali', dl.d), fp = fx('pro', dl.d), rk = fa[2] - ((v.ali || 0) - (eu ? eu.k : 0)) - t.k, rp = fp[1] - ((v.pro || 0) - (eu ? eu.p : 0)) - t.p;
    const seg = `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:#0E121A;border:1px solid #242B38;border-radius:12px;padding:4px">${[[0, 'Buscar'], [1, 'Salvas'], [2, 'Código']].map(m => `<button class="tb${m[0] === dl.modo ? ' on' : ''}" aria-pressed="${m[0] === dl.modo}" style="height:44px;padding:0;justify-content:center;font-size:13px" data-a="modoRef" data-v="${m[0]}">${m[1]}</button>`).join('')}</div>`;
    const ach = dl.modo === 0 && dl.q.trim() ? Comida.busca(dl.q) : [], sv = maisUsadas();
    const nov = dl.na ? `<div class="cxi">${campo('Alimento', 'na.n', dl.na.n)}<div class="g22">${campo('Calorias (100 g)', 'na.k', dl.na.k, { im: 'decimal' })}${campo('Proteína (g)', 'na.p', dl.na.p, { im: 'decimal' })}${campo('Carboidrato (g)', 'na.c', dl.na.c, { im: 'decimal' })}${campo('Gordura (g)', 'na.f', dl.na.f, { im: 'decimal' })}</div><div style="display:flex;gap:8px"><button class="btn e" style="flex:1" data-a="canAlim">Cancelar</button><button class="btn" style="flex:2;background:#242B38" data-a="okAlim"${dl.na.n.trim() && R.num(dl.na.k) !== null ? '' : ' disabled'}>Incluir alimento</button></div></div>` : '';
    const busca = `<input class="inp" type="search" data-c="q" aria-label="Buscar alimento" placeholder="Buscar alimento" autocomplete="off" value="${esc(dl.q)}" autofocus>${dl.q.trim() ? `<div class="cxi num" style="padding:4px 12px;gap:0">${ach.map((a, i) => `<button class="li" data-a="poeAlim" data-v="${i}" style="${i ? '' : 'border-top:0;'}display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:13px"><span>${esc(a.n)}</span><span style="color:#8B95A7;white-space:nowrap;flex:none">${nf(a.k)} kcal · <span style="color:#8AB4FF">${nf(a.p)} g</span></span></button>`).join('')}${Comida.taco || ach.length ? `<button class="li" data-a="novoAlim" style="color:#8AB4FF;font-size:13px;${ach.length ? '' : 'border-top:0'}">+ Incluir “${esc(dl.q.trim())}”</button>` : '<div class="vz">Buscando…</div>'}</div>` : ''}`;
    const salvas = sv.length ? `<div class="rol" style="display:flex;flex-direction:column;gap:8px;max-height:206px;padding-right:4px">${sv.map(s => `<button class="btn e" style="justify-content:space-between;flex:none" data-a="poeSalva" data-v="${s.id}"><span class="ell">${esc(s.nome)}</span><span style="color:#8B95A7">${nf(s.k)} kcal</span></button>`).join('')}</div>` : '<div class="vz">Nenhuma refeição salva</div>';
    const codigo = `<div id="cam" data-k="cam" style="height:${dl.cam ? 180 : 104}px;border-radius:14px;border:1.5px dashed #3A4356;display:flex;align-items:center;justify-content:center;color:#B4BCCB;overflow:hidden;position:relative">${dl.cam ? '<video id="vid" playsinline muted style="width:100%;height:100%;object-fit:cover"></video><span style="position:absolute;bottom:8px;font-size:12.5px;text-shadow:0 0 6px #000">Aponte para o código de barras</span>' : '<button class="btn e" data-a="camera">Usar a câmera</button>'}</div><div style="display:flex;gap:8px"><input class="inp" data-c="cod" inputmode="numeric" aria-label="Código de barras" placeholder="ou digite o código de barras" autocomplete="off" value="${esc(dl.cod)}"><button class="btn e" data-a="codigo"${/^\d{8,14}$/.test(dl.cod.trim()) ? '' : ' disabled'}>Buscar</button></div>`;
    const itens = dl.it.length ? `<section class="num" style="background:#0E121A;border:1px solid #20263A;border-radius:16px;padding:0 14px">${dl.it.map((i, j) => `<div data-k="${j + i.n}" style="padding:12px 0;${j ? 'border-top:1px solid #20263A;' : ''}display:flex;align-items:center;gap:8px"><div style="flex:1"><div style="font-weight:600">${esc(i.n)}</div><div class="l">${nf(i.k)} kcal · <span style="color:#8AB4FF">${nf(i.p)} g</span></div></div><button class="btn q" aria-label="Diminuir ${esc(i.n)}" data-a="menos" data-v="${j}">−</button><label style="width:62px;display:flex;flex-direction:column;align-items:center;font-size:11px;color:#8B95A7"><input data-c="#${j}" inputmode="decimal" aria-label="Quantidade de ${esc(i.n)}" value="${esc(i.dig !== undefined ? i.dig : nf(i.g, R.casas(i.g)))}" style="width:100%;height:26px;border:0;border-bottom:1px solid #3A4356;background:transparent;color:#E8ECF2;text-align:center;font-size:14px;font-weight:600;padding:0">${unid(i)}</label><button class="btn q" aria-label="Aumentar ${esc(i.n)}" data-a="mais" data-v="${j}">+</button></div>`).join('')}</section>` : '';
    const ok = dl.it.length && dl.it.every(i => i.g > 0) && (dl.nova ? dl.nome.trim() : /^\d\d:\d\d$/.test(dl.h) && R.valida(dl.d) && dl.d <= hoje()) && (!dl.sal || dl.nome.trim());
    const tit = dl.nova ? 'Nova refeição salva' : dl.id ? 'Editar refeição' : 'Nova refeição';
    return janela(tit, topo(tit, dl.nova ? '' : `<input class="dtx" type="date" data-c="d" aria-label="Data" value="${dl.d}" min="${INI}" max="${hoje()}">`)
      + (dl.nova ? campo('Nome', 'nome', dl.nome) : `<div style="display:grid;grid-template-columns:minmax(0,1fr) 124px;gap:10px">${lista('Categoria', 'cat', dl.cat, R.CATS)}${campo('Horário', 'h', dl.h, { tp: 'time' })}</div>`)
      + seg + (dl.na ? nov : [busca, salvas, codigo][dl.modo]) + (dl.msg ? `<div role="status" style="font-size:13px;color:#FACC15">${esc(dl.msg)}</div>` : '') + itens
      + `<div class="g22 num"><div class="kpi e" style="background:#0E121A"><span class="l">Calorias</span><span class="v">${nf(t.k)}</span><span class="l" style="white-space:normal;${rk < -0.5 && !dl.nova ? 'color:#FF8F8F' : ''}">${dl.nova ? 'kcal' : rk >= -0.5 ? 'restarão ' + nf(Math.max(0, rk)) + ' no dia' : nf(-rk) + ' acima da meta'}</span></div><div class="kpi" style="background:#0E121A"><span class="l">Proteína</span><span class="v">${nf(t.p)} g</span><span class="l" style="white-space:normal">${dl.nova ? '&nbsp;' : rp > 0.5 ? 'faltarão ' + nf(rp) + ' g no dia' : 'meta do dia cumprida'}</span></div></div>`
      + (dl.nova ? '' : `<label style="display:flex;align-items:center;gap:10px;min-height:44px;color:#B4BCCB"><input type="checkbox" data-c="sal"${dl.sal ? ' checked' : ''} style="width:20px;height:20px;accent-color:#8AB4FF">Salvar como refeição frequente</label>${dl.sal ? campo('Nome da refeição', 'nome', dl.nome) : ''}`)
      + `<button class="btn pri" style="height:52px" data-a="salvaRef"${ok ? '' : ' disabled'}>${dl.nova ? 'Salvar refeição' : dl.id ? 'Salvar alterações' : 'Lançar refeição'}</button>` + (dl.id ? naoOuExcluir('Excluir esta refeição?', 'excRef') : dl.sid ? naoOuExcluir('Excluir das refeições salvas?', 'excSalva').replace('>Excluir</button>', dl.conf ? '>Excluir</button>' : '>Excluir das refeições salvas</button>') : ''), 'cel4');
  },

  det() {
    const r = treinos(0).find(x => x.id === dl.id); if (!r) return ''; const t = R.tipo(r), K = t === 'mus' ? [['Duração', durT(r)], ['Séries', R.nSer(r)], ['Calorias', kcalT(r)]] : t === 'car' ? [['Distância', r.km ? nf(r.km, 2) + ' km' : '–'], ['Duração', durT(r)], ['Velocidade média', velT(r)], ['Horário', horaT(r)], ['Calorias', kcalT(r)]] : [['Duração', durT(r)], ['Horário', horaT(r)], ['Calorias', kcalT(r)]];
    const cg = e => { const c = (e.s || []).map(s => +s.c || 0), i = c.every(x => x === c[0]); return i ? (c[0] ? nf(c[0], R.casas(c[0])) + ' ' + esc(e.un) : 'sem carga') : c.map(x => nf(x, R.casas(x))).join(' · ') + ' ' + esc(e.un); };
    return janela(r.nome, topo(esc(r.nome), `<div class="l num">${R.SD[R.ds(r.d)]}, ${R.dda(r.d)}</div>`) + `<div class="num" style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px">${K.map((k, i) => `<div class="${K.length === 5 && i > 2 ? 'a3' : 'a2'}" style="background:#0E121A;border:1px solid #20263A;border-radius:12px;padding:10px 14px"><div class="l">${k[0]}</div><div style="font-size:18px;font-weight:600;white-space:nowrap">${k[1]}</div></div>`).join('')}</div>${t === 'mus' ? `<table class="tt dt num"><thead><tr><th scope="col">Exercício</th><th scope="col" class="d" style="width:11%">Séries</th><th scope="col" class="d" style="width:22%">Repetições</th><th scope="col" class="d" style="width:22%;padding-right:0">Carga</th></tr></thead><tbody>${r.ex.map(e => `<tr><td>${esc(e.nome)}</td><td class="d" style="color:#B4BCCB">${(e.s || []).length}</td><td class="d" style="color:#B4BCCB">${(e.s || []).map(s => s.r).join(' · ')}${e.alvo && e.alvo.cp === 's' ? ' s' : ''}</td><td class="d" style="padding-right:0">${cg(e)}</td></tr>`).join('')}</tbody></table>` : ''}`);
  },
  rel() {
    const [a, b] = periodo(); if (R.valida(a) && R.valida(b) && a <= b) R.meses(a, b).forEach(m => doc('saude-exe-' + m));
    const l = a <= b ? treinos(0).filter(r => r.d >= a && r.d <= b && dl.tps.includes(R.tipo(r) === 'out' ? 'car' : R.tipo(r))) : [], n = l.length;
    return janela('Gerar relatório', topo('Gerar relatório') + `<div class="fld"><span>Período</span><div class="op" role="group" aria-label="Período">${[['s', 'Última semana'], ['m', 'Último mês'], ['t', 'Últimos 3 meses'], ['x', 'Personalizado']].map(z => `<button class="btn e" aria-pressed="${dl.pz === z[0]}" style="font-size:13px;padding:0 8px;${dl.pz === z[0] ? 'background:#242B38;border-color:#8AB4FF' : ''}" data-a="pzRel" data-v="${z[0]}">${z[1]}</button>`).join('')}</div></div>${dl.pz === 'x' ? `<div class="g22">${campo('De', 'de', dl.de, { tp: 'date', min: INI, max: hoje() })}${campo('Até', 'ate', dl.ate, { tp: 'date', min: INI, max: hoje() })}</div>` : ''}<div class="fld"><span>Exercícios</span><div style="display:flex;flex-wrap:wrap;gap:8px">${[['mus', 'Musculação'], ['box', 'Boxe'], ['car', 'Cardio']].map(t => { const on = dl.tps.includes(t[0]); return `<button class="chip${on ? ' on' : ''}" style="min-height:44px;padding:0 16px" aria-pressed="${on}" data-a="tpRel" data-v="${t[0]}">${q(on ? R.TP[t[0]][1] : '#3A4356')}${t[1]}</button>`; }).join('')}</div></div><div class="num cxi" style="padding:14px 16px;flex-direction:row;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13.5px"><span style="color:#B4BCCB">${a <= b ? R.dda(a) + ' a ' + R.dda(b) : 'A data final vem antes da inicial'}</span><b>${n === 1 ? '1 treino' : n + ' treinos'}</b></div>${dl.erro ? erroL(dl.erro) : ''}${botoes(dl.ger ? 'Gerando…' : 'Gerar relatório', 'geraRel', !n || dl.ger)}`);
  },
exn: () => janelaEx(), exe: () => janelaEx(),
  exc() {
    const e = dl.e, ms = R.meses(e.d, e.sf && e.sf > e.d ? e.sf : e.d), ok = ms.every(m => doc('saude-exe-' + m) !== undefined);
    return janela('Cancelar exercício', topo('Cancelar exercício', `<div class="l num">${esc(EX.nome(e))} · ${sdd(e.d)}</div>`) + `<div style="display:flex;flex-direction:column;gap:8px"><button class="btn e" data-a="cancEx1">Só este dia</button><button class="btn e" data-a="cancExT"${ok ? '' : ' disabled'}>Este e os próximos</button><button class="btn" data-a="fecha">Voltar</button></div>`, 'cel4');
  },
  pad() {
    const ES = [['', '–'], ...['IA', 'SA', 'SB', 'IB'].map(k => [k, EX.WK[k]]), ...['mus', 'box', 'car', 'out'].map(k => [k, EX.TP[k]])], PS = Object.entries(EX.PER);
    const sel = (c, rot, v, ops) => `<span class="sel"><select class="inp" data-c="${c}" aria-label="${rot}">${ops.map(o => `<option value="${o[0]}"${o[0] === v ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>${BX()}</span>`;
    return janela('Plano padrão', topo('Plano padrão') + `<div style="display:flex;flex-direction:column;gap:8px">${R.SD.map((n, i) => { const x = dl.P[i], N = n[0].toUpperCase() + n.slice(1); return `<div style="display:grid;grid-template-columns:44px minmax(0,1.4fr) minmax(0,1fr);gap:10px;align-items:center"><b>${N}</b>${sel(i + 'e', 'Exercício, ' + N, x.e, ES)}${sel(i + 'p', 'Período, ' + N, x.p, x.e ? PS : [['', '–']])}</div>`; }).join('')}</div><div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="salvaPad">Só salvar</button><button class="btn pri" style="flex:2" data-a="enchePad">${st.sem === R.segunda(hoje()) ? 'Preencher esta semana' : 'Preencher ' + dd(st.sem) + ' a ' + dd(soma(st.sem, 6))}</button></div>`);
  },

  med() {
    const l = medL().filter(m => m.d !== dl.d), er = k => { const v = R.num(dl.v[k]); return dl.v[k].trim() !== '' && (v === null || v < R.LIMMED[k][0] || v > R.LIMMED[k][1]); }, ks = Object.keys(R.MED), ruim = ks.filter(er), algum = ks.some(k => dl.v[k].trim() !== '');
    return janela('Novas medidas', topo(dl.tem ? 'Editar medidas' : 'Novas medidas') + campo('Data da medição', 'd', dl.d, { tp: 'date', max: hoje(), min: '2020-01-01' }) + `<div class="g2">${ks.map(k => { const M = R.MED[k], u = R.serie(l, k).slice(-1)[0]; return campo(M[0] + ' (' + M[1] + ')', k, dl.v[k], { im: 'decimal', ph: u ? 'última: ' + R.comUn(u[1], M[1], M[2]) : '', er: er(k) }); }).join('')}</div>${ruim.length ? erroL('Confira: ' + ruim.map(k => R.MED[k][0].toLowerCase()).join(', ') + '.') : ''}${botoes('Salvar', 'salvaMed', !algum || ruim.length > 0 || dl.d > hoje())}${dl.tem ? naoOuExcluir('Excluir as medidas de ' + R.dda(dl.d) + '?', 'excMed') : ''}`);
  },
  hmed() {
    const l = medL(); return janela('Histórico de medidas', topo('Histórico de medidas') + (l.length ? `<div style="overflow-x:auto" id="hm"><div class="num" style="min-width:max-content;font-size:13px"><div style="display:flex;color:#8B95A7;font-size:12px;height:34px;align-items:center"><span style="flex:0 0 156px;position:sticky;left:0;background:#131821;line-height:34px;z-index:1">Medida</span>${l.map((m, i) => `<button class="lk" style="flex:0 0 78px;text-align:right;font-size:12px" aria-label="Editar medidas de ${R.dda(m.d)}" data-a="abre" data-v="med|${m.d}">${i && l[i - 1].d.slice(0, 4) === m.d.slice(0, 4) ? dd(m.d) : dd(m.d) + '/' + m.d.slice(2, 4)}</button>`).join('')}</div>${Object.keys(R.MED).map(k => `<div style="display:flex;height:42px;align-items:center;border-top:1px solid #20263A"><span style="flex:0 0 156px;position:sticky;left:0;background:#131821;line-height:40px;color:#B4BCCB">${R.MED[k][0]} <span style="color:#8B95A7;font-size:12px">${R.MED[k][1]}</span></span>${l.map(m => `<span style="flex:0 0 78px;text-align:right">${m[k] != null ? nf(m[k], R.MED[k][2]) : '–'}</span>`).join('')}</div>`).join('')}</div></div>` : '<div class="vz">Nenhuma medida registrada</div>'), 'wide');
  },
  imc() {
    const u = R.serie(medL(), 'peso').slice(-1)[0], alt = cfg().alt || 0, z = u && R.imc(u[1], alt), at = z ? z.i : -1, kg = i => i * alt * alt / 1e4, gr = 'display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1.08fr);gap:6px';
    if (!alt) return janela('Altura', topo('Altura') + campo('Altura (cm)', 'alt', dl.alt || '', { im: 'numeric' }) + botoes('Salvar', 'salvaAlt', !(R.num(dl.alt) >= 120 && R.num(dl.alt) <= 230)));
    return janela('Faixas de IMC', topo('Faixas de IMC · ' + nf(alt) + ' cm') + `<div class="num" style="display:flex;flex-direction:column;font-size:13.5px"><div style="${gr};padding:0 10px 8px;color:#8B95A7;font-size:12px"><span></span><span style="text-align:right">IMC (kg/m²)</span><span style="text-align:right">Peso (kg)</span></div>${R.IMC.map((x, i) => `<div style="${gr};align-items:center;min-height:44px;padding:4px 10px;border-radius:10px;${i === at ? 'background:#1A2030' : ''}"><span style="display:flex;align-items:center;gap:9px">${q(x[3])}${x[0]}</span>${[[x[1], x[2]], [kg(x[1]), kg(x[2])]].map(y => `<span style="text-align:right;color:#B4BCCB;white-space:nowrap">${i === 0 ? '< ' + nf(y[1], 1) : i === 5 ? '≥ ' + nf(y[0], 1) : nf(y[0], 1) + ' a ' + nf(y[1] - 0.1, 1)}</span>`).join('')}</div>`).join('')}</div>`);
  },
  fc() { const M = R.MED[dl.k], n = dl.f.map(R.num), u = ' ' + M[1], ok = n[0] !== null && n[1] !== null && n[0] < n[1], z = v => v === null ? '…' : nf(v, 1); return janela('Faixas', topo('Faixas · ' + M[0]) + `<div class="g22">${campo('Verde até (' + M[1] + ')', '0', dl.f[0], { im: 'decimal' })}${campo('Amarelo até (' + M[1] + ')', '1', dl.f[1], { im: 'decimal' })}</div><div class="num cxi">${linhaCor('#4ADE80', 'Verde', 'até ' + z(n[0]) + u, 84)}${linhaCor('#FACC15', 'Amarelo', 'acima de ' + z(n[0]) + ' até ' + z(n[1]) + u, 84)}${linhaCor('#FF6B6B', 'Vermelho', 'acima de ' + z(n[1]) + u, 84)}</div>${erroL(ok ? '' : 'O limite do amarelo precisa ser maior que o do verde.')}${botoes('Salvar', 'salvaFc', !ok)}`); },
  foto() { return janela('Nova foto', topo('Nova foto') + `<div class="g22">${campo('Data', 'd', dl.d, { tp: 'date', max: hoje() })}${lista('Posição', 'lado', dl.lado, ['frente', 'lado', 'costas'])}</div>${dl.img ? `<img src="${dl.img}" alt="Foto escolhida" style="max-height:46vh;max-width:100%;border-radius:14px;align-self:center">` : `<button data-a="escolheFoto" style="border:1.5px dashed #3A4356;border-radius:16px;background:#0E121A;color:#8AB4FF;padding:44px 20px;cursor:pointer">${dl.lendo ? 'Abrindo…' : 'Escolher foto'}</button>`}${dl.erro ? erroL(dl.erro) : ''}${botoes('Salvar', 'salvaFoto', !dl.img || !R.valida(dl.d) || dl.d > hoje())}`); },
  vfoto() { const f = (corpo().fotos || {})[dl.id], s = Banco.foto(dl.id); if (!f) return ''; return janela('Foto', topo(R.dda(f.d) + ' · ' + esc(f.lado)) + (s ? `<img src="${s}" alt="Foto de ${R.dda(f.d)}, ${esc(f.lado)}" style="max-height:70vh;max-width:100%;border-radius:14px;align-self:center">` : '<span class="gira" style="align-self:center;margin:60px"></span>') + naoOuExcluir('Excluir esta foto? Não dá para desfazer.', 'excFoto')); },

  meta() {
    const G = R.GV[dl.k], M = R.metasDe(cfg()), ls = Object.keys(R.GV).filter(k => !M[k]), m = R.m3(R.serie(medL(), G[2])), v = R.num(dl.v), z = R.ritmo(dl.k, m && m.v, v, dl.z, hoje()), ok = v !== null && v > 0 && R.valida(dl.z) && dl.z > hoje(), iz = n => soma(hoje(), n * 7);
    return janela(dl.nova ? 'Nova meta' : 'Ajustar meta', topo(dl.nova ? 'Nova meta' : 'Ajustar meta · ' + G[0]) + (dl.nova ? `<div class="seg e" role="group" aria-label="Medida">${segs(ls.map(k => [k, R.GV[k][0]]), dl.k, 'gk')}</div>` : '') + `<div class="g22"><div class="fld"><span>Atual</span><div class="inp" style="display:flex;align-items:center;color:#8B95A7">${m ? R.comUn(m.v, G[1]) : '–'}</div></div>${campo('Meta (' + G[1] + ')', 'v', dl.v, { im: 'decimal' })}</div>${campo('Prazo', 'z', dl.z, { tp: 'date', min: soma(hoje(), 1) })}<div style="display:flex;flex-wrap:wrap;gap:8px">${[['1 mês', 4], ['3 meses', 13], ['6 meses', 26], ['1 ano', 52]].map(p => `<button class="btn e" style="font-size:13px;${dl.z === iz(p[1]) ? 'background:#242B38;border-color:#8AB4FF' : ''}" data-a="gz" data-v="${iz(p[1])}">${p[0]}</button>`).join('')}</div><div class="cxi num"><div class="row"><span style="color:#8B95A7">Ritmo necessário</span><b style="font-size:16px">${z.r !== undefined ? (z.r > 0 ? '+' : '') + nf(z.r, 2) + ' ' + (G[1] === '%' ? 'ponto' : G[1]) + '/semana' : '–'}</b></div><div class="row"><span style="color:#8B95A7">Na metade do prazo</span><span>${z.r !== undefined ? R.comUn(z.meio, G[1]) : '–'}</span></div>${z.msg && (dl.v.trim() && dl.z) ? `<div style="font-size:13px;font-weight:600;color:${['#4ADE80', '#FACC15', '#FF8F8F'][z.lv]}">${z.msg}</div>` : ''}</div>${botoes('Salvar', 'salvaMeta', !ok)}${dl.nova ? '' : naoOuExcluir('Excluir a meta de ' + G[0].toLowerCase() + '?', 'excMeta')}`);
  },

  inc() {
    const c = dl.ab === 'exa' ? (dl.lido ? editorEx() : `<button data-a="escolhePdf" id="solta" style="border:1.5px dashed ${dl.sobre ? '#8AB4FF' : '#3A4356'};border-radius:16px;background:#0E121A;color:#E8ECF2;padding:34px 20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px">${dl.lendo ? '<span class="gira"></span><b>Lendo o PDF…</b>' : `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8AB4FF" stroke-width="1.8" aria-hidden="true"><path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14"></path></svg><b>Enviar resultado em PDF</b><span style="font-size:13px;color:#8B95A7">Arraste o arquivo ou clique para escolher</span>`}</button><button class="lk" style="align-self:center" data-a="digitaEx">Digitar os resultados</button>${dl.msg ? erroL(dl.msg) : ''}`)
      : dl.ab === 'pa' ? camposPa() : camposRem();
    const ok = dl.ab === 'exa' ? dl.lido && exOk() : dl.ab === 'pa' ? paOk() : remOk();
    return janela('Incluir', topo('Incluir') + `<div class="seg e">${segs([['exa', 'Novos exames'], ['pa', 'Pressão arterial'], ['med', 'Medicação']], dl.ab, 'abInc')}</div>${c}${botoes('Salvar', { exa: 'salvaEx', pa: 'salvaPa', med: 'salvaRem' }[dl.ab], !ok)}`);
  },
  exd() { return janela('Exames', topo('Exames de ' + R.dda(dl.de)) + editorEx() + botoes('Salvar', 'salvaEx', !exOk()) + naoOuExcluir('Excluir todos os exames de ' + R.dda(dl.de) + '?', 'excEx')); },
  epa() { return janela('Pressão arterial', topo('Pressão arterial') + camposPa() + botoes('Salvar', 'salvaPa', !paOk()) + naoOuExcluir('Excluir esta medida?', 'excPa')); },
  erem() { return janela('Medicação', topo('Medicação') + camposRem() + (+dl.rep ? campo('Encerrar em (opcional)', 'ate', dl.ate, { tp: 'date', min: dl.md }) : '') + botoes('Salvar', 'salvaRem', !remOk()) + naoOuExcluir('Excluir esta medicação e todas as suas aplicações?', 'excRem')); },
  lx() {
    const E = R.exame(lab(), dl.k), n = dl.f.map(R.num), inv = dl.f.some((x, i) => x.trim() !== '' && n[i] === null), l = [n[0], n[1], n[2], n[3]].filter(x => x !== null), ok = !inv && l.every((x, i) => !i || x >= l[i - 1]);
    return janela('Faixas', topo('Faixas · ' + esc(E.n)) + `<div class="g22">${campo('Normal: mínimo', '1', dl.f[1], { im: 'decimal', ph: 'sem limite' })}${campo('Normal: máximo', '2', dl.f[2], { im: 'decimal', ph: 'sem limite' })}${campo('Alerta abaixo de', '0', dl.f[0], { im: 'decimal', ph: 'sem limite' })}${campo('Alerta acima de', '3', dl.f[3], { im: 'decimal', ph: 'sem limite' })}</div>${campo('Seta de tendência a partir de (%)', '4', dl.f[4], { im: 'decimal', ph: 'sem seta' })}${ok ? '' : erroL('Confira a ordem dos limites.')}${botoes('Salvar', 'salvaLx', !ok)}`);
  },

  hal() {
    const l = mesesH().flatMap(x => Object.values((D['saude-hist-' + x] || {}).h || {}).map(h => ({ ...h, mes: x }))).filter(h => h && h.em).sort((a, b) => a.em < b.em ? 1 : -1).slice(0, 60), qd = t => { const d = R.hoje(Date.parse(t)); return (d === hoje() ? 'hoje' : sdd(d)) + ', ' + R.hora(Date.parse(t)); };
    return janela('Histórico de alterações', topo('Histórico de alterações') + (l.length ? `<div class="rol" style="max-height:min(60vh,560px)">${l.map(h => `<div data-k="${h.id}" style="display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid #20263A;min-height:52px"><div style="flex:1"><div style="font-size:13.5px${h.desf ? ';color:#8B95A7;text-decoration:line-through' : ''}">${esc(h.txt)}</div><div class="l">${qd(h.em)} · ${h.por === 'claude' ? 'pelo Claude' : h.por === 'escala' ? 'pela Escala' : 'pelo site'}</div></div>${h.desf ? '<span class="l">desfeito</span>' : h.a ? `<button class="lk" data-a="desfaz" data-v="${h.id}|${h.mes}">Desfazer</button>` : ''}</div>`).join('')}</div>` : '<div class="vz">Nenhuma alteração nos últimos dois meses</div>'));
  }
};

/* ---------- exercício: novo ou alterar ---------- */
const minEx = () => EX.EST[dl.tp] || (dl.dur === 'x' ? Math.min(1440, Math.round(R.num(dl.durx) || 0)) : +dl.dur);
/* o que a Escala já tem no dia, por período */
function naEscala(d) {
  const m = mesE(d); if (!m) return ''; const S1 = { hm: 'HMS', rbd: 'RBD', hsi: 'HSI' }, es = (m.entries || []).filter(e => e && !e.rep && e.d === +d.slice(8) && R.SERV[e.svc]);
  return Object.keys(EX.PER).map(p => { const l = es.filter(e => e.slot === p || (e.kind === 'pd' && p !== 'N')).map(e => e.svc === 'rd' ? e.place || R.SERV.rd : S1[e.svc] || R.SERV[e.svc]); return `<span>${EX.PER[p]}${l.length ? ': ' + esc([...new Set(l)].join(' + ')) : ' livre'}</span>`; }).join('');
}
function janelaEx() {
  const ed = !!dl.antes, h = hoje(), dOk = R.valida(dl.d) && dl.d >= INI, passou = dOk && dl.d < h, min = minEx(), ds = dl.rec === 'none' ? [dl.d] : EX.datas(dl.d, dl.rec, dl.ate), ne = dOk ? naEscala(dl.d) : '';
  const op = (c, v, n, cls = '') => `<button class="opc ${cls}${dl[c] === v ? ' on' : ''}" aria-pressed="${dl[c] === v}" data-a="poeEx" data-v="${c}|${v}">${n}</button>`, gr = (rot, b, cls = 'ops') => `<div class="fld"><span>${rot}</span><div class="${cls}" role="group" aria-label="${rot}">${b}</div></div>`;
  const tit = ed ? 'Editar exercício' : 'Novo exercício', ok = dOk && min > 0 && ds.length > 0;
  return janela(tit, topo(tit) + `<div>${campo('Data', 'd', dl.d, { tp: 'date', min: INI })}${ne ? `<div style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:#B4BCCB;margin-top:8px"><span style="color:#8B95A7">Na Escala</span>${ne}</div>` : ''}</div>`
    + gr('Período', Object.entries(EX.PER).map(([k, n]) => op('p', k, n)).join('')) + gr('Exercício', Object.entries(EX.TP).map(([k, n]) => `<button class="exb${dl.tp === k ? ' on' : ''}" aria-pressed="${dl.tp === k}" data-a="poeEx" data-v="tp|${k}"><i></i>${n}</button>`).join(''), 'exs')
    + (dl.tp === 'mus' ? gr('Treino', [['', 'Não especificado'], ...Object.entries(EX.WK)].map(([k, n]) => op('wk', k, n, 'pl')).join('')) : '') + (dl.tp === 'out' ? campo('Nome', 'n', dl.n, { ph: 'Ex.: Remada, bicicleta, funcional' }) : '')
    + (EX.EST[dl.tp] ? '' : gr('Duração', EX.DUR.map(m => op('dur', String(m), EX.durTxt(m))).join('') + op('dur', 'x', 'Outra')) + (dl.dur === 'x' ? campo('Duração (minutos)', 'durx', dl.durx, { im: 'numeric', ph: 'Ex.: 50' }) : ''))
    + (passou ? `<label style="display:flex;align-items:center;gap:10px;min-height:24px;color:#B4BCCB"><input type="checkbox" data-c="feito"${dl.feito ? ' checked' : ''} style="width:20px;height:20px;margin:0;accent-color:#22C55E">Já foi feito</label>` : '')
    + (ed ? (dl.antes.s ? '<div class="l" style="white-space:normal;font-size:13px">Faz parte de uma série que se repete. As alterações valem só para este dia.</div>' : '') : gr('Repetição', [['none', 'Não repete'], ['w', 'Fixo (semanal)'], ['q', 'Quinzenal']].map(([k, n]) => op('rec', k, n)).join('')) + (dl.rec === 'none' ? '' : `<div>${campo('Repetir até', 'ate', dl.ate, { tp: 'date', min: dl.d })}<div class="l" style="margin-top:6px">${ds.length ? ds.length + (ds.length === 1 ? ' dia' : ' dias') + (ds.length >= 80 ? ' (limite)' : '') : 'Escolha uma data final posterior ao início'}</div></div>`))
    + `<div class="cxi num" style="flex-direction:row;gap:24px;padding:14px"><div style="flex:1"><div class="l" style="white-space:normal">Duração${EX.EST[dl.tp] ? ' estimada' : ''}</div><div class="big" style="font-size:18px">${EX.durTxt(min) || '–'}</div></div><div style="flex:1.7"><div class="l">Vai para</div><div class="big" style="font-size:18px">Escala</div></div></div>`
    + `<div style="display:flex;gap:8px">${ed ? `<button class="btn" style="flex:1;border-color:#6B2224;background:transparent;color:#FF8A80" data-a="cancEx" data-v="${dl.antes.d}|${dl.antes.id}">Cancelar exercício</button>` : '<button class="btn" style="flex:1" data-a="fecha">Cancelar</button>'}<button class="btn pri" style="flex:2" data-a="salvaEx1"${ok ? '' : ' disabled'}>${ed ? 'Salvar' : 'Salvar exercício'}</button></div>`);
}

/* ---------- partes dos exames, da pressão e das medicações ---------- */
function editorEx() {
  const L = lab(), n = dl.ex.length, todos = { ...R.EXA, ...R.EXTRA }, usados = new Set(dl.ex.map(e => e.k)), ops = Object.keys(todos).filter(k => k !== 'pas' && k !== 'pad' && !usados.has(k)).map(k => [k, todos[k][0]]).concat(Object.entries(L.novos || {}).filter(([k, v]) => v.nome && !todos[k] && !usados.has(k)).map(([k, v]) => [k, v.nome]));
  return `<div class="row" style="align-items:end">${campo('Data da coleta', 'xd', dl.xd, { tp: 'date', max: hoje() })}${n ? `<span style="color:#8B95A7;line-height:44px;white-space:nowrap">${n} ${n === 1 ? 'resultado' : 'resultados'}</span>` : ''}</div>${dl.msg ? `<div role="status" style="font-size:13px;color:#FACC15">${esc(dl.msg)}</div>` : ''}<div class="num">${dl.ex.map((e, i) => { const E = R.exame(L, e.k), v = R.num(e.v), f = E ? (E.f[1] === null && E.f[2] === null && e.ref ? [null, e.ref[0], e.ref[1], null, null] : R.faixaLab(cfg(), L, e.k)) : null, cor = v === null || !f ? VAZ : CEL[R.nivel(v, f)];
    return `<div data-k="${e.k}" style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 92px 44px;gap:8px;align-items:center;font-size:13px;padding:5px 0;border-top:1px solid #20263A">${e.novo ? `<input class="inp" data-c="@${i}.nome" placeholder="Exame" aria-label="Nome do exame" value="${esc(e.novo.nome)}"><input class="inp" data-c="@${i}.un" placeholder="Unidade" aria-label="Unidade" value="${esc(e.novo.un)}">` : `<span>${esc(E.n)}</span><span style="color:#8B95A7;font-size:12px">${R.normalTxt(f) === 'definir' ? esc(E.u) : R.normalTxt(f) + (E.u === '%' ? '' : ' ') + esc(E.u)}</span>`}<input class="inp" data-c="#${i}" inputmode="decimal" aria-label="Resultado de ${esc(E ? E.n : 'exame')}" value="${esc(e.v)}" style="height:38px;text-align:center;font-weight:600;border-color:transparent;${cor}"><button class="btn q" style="min-height:38px;border:0;background:transparent;color:#8B95A7" aria-label="Retirar" data-a="tiraEx" data-v="${i}">${X}</button></div>`; }).join('')}</div>${lista('Incluir exame', 'add', dl.add, [['', 'Escolher…'], ...ops, ['outro', 'Outro exame']])}`;
}
const exOk = () => dl.ex.length > 0 && dl.ex.every(e => R.num(e.v) !== null && (!e.novo || e.novo.nome.trim())) && R.valida(dl.xd) && dl.xd <= hoje();
const camposPa = () => `<div class="g22">${campo('Sistólica (mmHg)', 's', dl.s, { im: 'numeric', ph: '120' })}${campo('Diastólica (mmHg)', 'i', dl.i, { im: 'numeric', ph: '80' })}${campo('Data', 'pd', dl.pd, { tp: 'date', max: hoje() })}${campo('Hora', 'ph', dl.ph, { tp: 'time' })}</div>`;
const paOk = () => { const s = R.num(dl.s), i = R.num(dl.i); return s >= 60 && s <= 260 && i >= 30 && i <= 160 && i < s && R.valida(dl.pd) && dl.pd <= hoje(); };
const camposRem = () => `<div class="g22">${campo('Medicação', 'nome', dl.nome, { ph: 'Nome' })}${campo('Dose', 'dose', dl.dose, { ph: 'mg' })}${campo('Data', 'md', dl.md, { tp: 'date' })}${lista('Repetir', 'rep', dl.rep, [['0', 'Não repetir'], ['7', 'Toda semana'], ['1', 'Todo dia'], ['14', 'A cada 14 dias']])}</div>`;
const remOk = () => dl.nome.trim() && R.valida(dl.md) && (!dl.ate || (R.valida(dl.ate) && dl.ate >= dl.md));
function periodo() { const h = hoje(); if (dl.pz === 'x') return [dl.de, dl.ate]; const desde = d => [[d, INI].sort()[1], h]; if (dl.pz === 's') return desde(soma(h, -6)); const n = dl.pz === 'm' ? 1 : 3, x = new Date(R.T(h)), dia = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - n); x.setUTCDate(Math.min(dia, new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate())); return desde(soma(R.iso(x.getTime()), 1)); }

/* ---------- ações das janelas ---------- */
const opPad = () => ({ doc: CFG, p: ['padrao'], v: Object.fromEntries(Object.entries(dl.P).filter(([, x]) => x.e).map(([i, x]) => [i, { e: x.e, p: x.p || 'M' }])) });
const CFG = 'saude-cfg', mS = d => 'saude-' + mesDe(d);
Object.assign(A, {
  pedeExc() { dl.conf = true; render(); }, naoExc() { dl.conf = false; render(); }, fk(v) { dl.fk = v; dl.erro = ''; render(); },
  restFx() { dl.f[dl.fk] = R.FX[dl.fk].pad.map(txt); render(); },
  salvaFx() {
    const h = hoje(), ops = [], t = []; Object.keys(R.FX).forEach(k => { const n = dl.f[k].map(R.num); if (JSON.stringify(n) !== JSON.stringify(fx(k, h))) { ops.push({ doc: CFG, p: ['fx', k, h], v: n }); t.push('faixa de ' + R.FX[k].n); } });
    if (dl.d && JSON.stringify([dl.gas, dl.hs, dl.nota, dl.prof]) !== dl.antes) {
      const x = ((mesS(dl.d) || {}).dia || {})[dl.d] || {}, g = R.num(dl.gas), m = /^(\d{1,2})(?:[:h](\d{1,2}))?$/.exec(dl.hs.trim()), sg = dl.hs.trim() ? (m && +(m[2] || 0) < 60 ? +m[1] * 3600 + +(m[2] || 0) * 60 : NaN) : null, nt = R.num(dl.nota), pf = R.num(dl.prof);
      const fala = (k, e) => { dl.fk = k; dl.erro = e; render(); };
      if (dl.gas.trim() && !(g >= 500 && g <= 9000)) return fala('gas', 'Confira o gasto do dia.');
      if (sg !== null && !(sg >= 600 && sg <= 72000)) return fala('son', 'Escreva a duração do sono como 7:30.');
      if ((dl.nota.trim() && !(nt >= 0 && nt <= 100)) || (dl.prof.trim() && !(pf >= 0 && pf <= 600)) || (sg === null && (dl.nota.trim() || dl.prof.trim()))) return fala('son', 'Confira a duração, a nota e o sono profundo.');
      if (dl.gas !== txt(x.gas && x.gas.v)) { ops.push({ doc: mS(dl.d), p: ['dia', dl.d, 'gas'], v: g ? { v: Math.round(g), por: 'app' } : null }); t.push('gasto de ' + sdd(dl.d)); }
      if (JSON.stringify([dl.hs, dl.nota, dl.prof]) !== JSON.stringify(JSON.parse(dl.antes).slice(1))) { ops.push({ doc: mS(dl.d), p: ['dia', dl.d, 'son'], v: sg ? { seg: sg, nota: nt === null ? null : Math.round(nt), prof: pf === null ? null : Math.round(pf), por: 'app' } : null }); t.push('sono de ' + sdd(dl.d)); }
    }
    if (!ops.length) return fecha(); const s = t.join(', '); grava(ops, s[0].toUpperCase() + s.slice(1));
  },
  salvaMac() { const h = hoje(), ops = Object.keys(R.MAC).map(k => [k, dl.f[k].map(R.num)]).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(R.macDe(cfg(), k, h))).map(([k, v]) => ({ doc: CFG, p: ['mac', k, h], v })); ops.length ? grava(ops, 'Metas de macronutrientes') : fecha(); },

  modoRef(v) { if (window.Camera) Camera.para(); Object.assign(dl, { modo: +v, cam: false, na: null, msg: '' }); render(); },
  poeAlim(v) { const a = Comida.busca(dl.q)[+v]; if (!a) return; dl.it.push(itemDe(a)); Object.assign(dl, { q: '', msg: '' }); const i = document.activeElement; if (i && i.dataset && i.dataset.c === 'q') i.value = ''; render(); },
  poeSalva(v) { const s = (cfg().salvas || {})[v]; dl.it.push(...s.it.map(i => ({ ...i }))); if (!dl.nova && !dl.id) dl.sid = v; dl.conf = false; render(); },
  novoAlim() { const n = dl.q.trim(); dl.na = { n: n[0].toUpperCase() + n.slice(1), k: '', p: '', c: '', f: '' }; if (document.activeElement) document.activeElement.blur(); render(); const e = document.querySelector('[data-c="na.k"]'); if (e) e.focus(); }, canAlim() { dl.na = null; render(); },
  okAlim() { const a = dl.na, z = { n: a.n.trim(), k: R.num(a.k), p: R.num(a.p) || 0, c: R.num(a.c) || 0, f: R.num(a.f) || 0, ...(a.cod ? { cod: a.cod } : {}) }; if (!z.n || z.k === null) return; if (document.activeElement) document.activeElement.blur(); const id = R.novoId(); Banco.grava([{ doc: CFG, p: ['alim', id], v: { id, ...z } }], 'Alimento: ' + z.n, { quieto: true }); dl.it.push(itemDe(z)); Object.assign(dl, { na: null, q: '', cod: '', msg: '' }); render(); },
  async camera() { dl.cam = true; dl.msg = ''; render(); try { await carregaJs('saude/leitor-1.js'); if (!dl || !dl.cam) return; await Camera.liga($('vid'), c => { if (!dl) return; dl.cod = c; dl.cam = false; A.codigo(); }); } catch (e) { if (dl) { dl.cam = false; dl.msg = e && e.name === 'NotAllowedError' ? 'A câmera não foi autorizada. Digite o código.' : 'Não consegui abrir a câmera. Digite o código.'; render(); } } },
  async codigo() {
    const c = dl.cod.trim(), j = dl; if (!/^\d{8,14}$/.test(c)) return; const meu = Comida.meus().find(a => a.cod === c);
    if (meu) { dl.it.push(itemDe(meu)); dl.cod = ''; dl.msg = ''; return render(); }
    dl.msg = 'Procurando o produto…'; render(); let p = null, falha = false;
    try { const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + c + '.json?fields=product_name,product_name_pt,brands,nutriments', { signal: AbortSignal.timeout(12000) }), o = await r.json(); p = o && o.product; } catch (e) { falha = true; }
    if (dl !== j) return; const n = (p && p.nutriments) || {}, v = x => Math.round((+n[x + '_100g'] || 0) * 10) / 10, nm = p ? [(p.product_name_pt || p.product_name || '').trim(), (p.brands || '').split(',')[0].trim()].filter(Boolean).join(' · ') : '', kc = n['energy-kcal_100g'] != null ? v('energy-kcal') : n['energy_100g'] ? Math.round(n['energy_100g'] / 4.184) : null;
    if (nm && kc !== null) { const id = R.novoId(), a = { id, n: nm.slice(0, 80), k: kc, p: v('proteins'), c: v('carbohydrates'), f: v('fat'), cod: c }; Banco.grava([{ doc: CFG, p: ['alim', id], v: a }], 'Alimento: ' + a.n, { quieto: true }); dl.it.push(itemDe(a)); dl.cod = ''; dl.msg = ''; }
    else { dl.msg = falha ? 'Sem resposta agora. Preencha com os dados do rótulo.' : 'Produto não encontrado. Preencha com os dados do rótulo.'; dl.na = { n: nm, k: '', p: '', c: '', f: '', cod: c }; }
    render();
  },
  mais(v) { const i = dl.it[+v]; dl.it[+v] = { ...escala1(i, Math.round((i.g + passoDe(i)) * 100) / 100), dig: undefined }; render(); },
  menos(v) { const i = dl.it[+v], p = i.g <= 10 && unid(i) !== 'porção' && unid(i) !== 'un' ? 1 : i.g <= 40 && passoDe(i) >= 5 ? 5 : passoDe(i), g = Math.round((i.g - p) * 100) / 100; if (g <= 0) dl.it.splice(+v, 1); else dl.it[+v] = { ...escala1(i, g), dig: undefined }; render(); },
  salvaRef() {
    const it = dl.it.map(guarda), ops = [], n = dl.nome.trim(), C = cfg();
    if (dl.nova || dl.sal) { const ja = Object.values(C.salvas || {}).find(s => R.limpo(s.nome) === R.limpo(n)), id = ja ? ja.id : R.novoId(); ops.push({ doc: CFG, p: ['salvas', id], v: { ...R.refeicao({ id, nome: n, it }), n: (ja && ja.n) || 0 } }); }
    if (dl.nova) return grava(ops, 'Refeição salva: ' + n);
    const id = dl.id || R.novoId(), r = R.refeicao({ id, d: dl.d, h: dl.h, cat: dl.cat, it, em: new Date().toISOString(), por: 'app' }), orig = dl.id && Object.keys(D).find(k => /^saude-\d{4}-\d\d$/.test(k) && D[k] && D[k].ref && D[k].ref[dl.id]);
    if (orig && orig !== mS(dl.d)) ops.push({ doc: orig, p: ['ref', id], v: null });
    ops.push({ doc: mS(dl.d), p: ['ref', id], v: r }); if (dl.sid && !dl.id && C.salvas && C.salvas[dl.sid]) ops.push({ doc: CFG, p: ['salvas', dl.sid, 'n'], v: (C.salvas[dl.sid].n || 0) + 1 });
    if (st.aba === 'hoje') st.dia = dl.d; grava(ops, (dl.id ? dl.cat + ' alterado: ' : dl.cat + ': ') + nf(r.k) + ' kcal');
  },
  excRef() { const v = vDia(dl.d).refs.find(r => r.id === dl.id), doc0 = Object.keys(D).find(k => /^saude-\d{4}-\d\d$/.test(k) && D[k] && D[k].ref && D[k].ref[dl.id]); grava([{ doc: doc0, p: ['ref', dl.id], v: null }], 'Refeição excluída' + (v ? ': ' + v.cat + ', ' + nf(v.k) + ' kcal' : '')); },
  excSalva() { grava([{ doc: CFG, p: ['salvas', dl.sid], v: null }], 'Refeição salva excluída: ' + dl.nome); },

  pzRel(v) { if (v === 'x' && dl.pz !== 'x') [dl.de, dl.ate] = periodo(); dl.pz = v; render(); }, tpRel(v) { dl.tps = dl.tps.includes(v) ? dl.tps.filter(x => x !== v) : [...dl.tps, v]; render(); },
  async geraRel() { const [a, b] = periodo(), t = [...dl.tps], j = dl; dl.ger = true; dl.erro = ''; render(); try { await Promise.all([carregaJs('saude/jspdf-4.2.1.js'), carregaJs('saude/fontes-pdf-1.js')]); await carregaJs('saude-pdf.js?v=2'); Relatorio.gera(a, b, t); if (dl === j) fecha(); avisa('Relatório gerado'); } catch (e) { console.error('Relatório', e); if (dl === j) { dl.ger = false; dl.erro = 'Não consegui gerar o relatório. Tente de novo.'; render(); } } },
poeEx(v) { const i = v.indexOf('|'), c = v.slice(0, i), x = v.slice(i + 1); dl[c] = x; if (c === 'rec' && x !== 'none' && !dl.ate) { const u = new Date(R.T(dl.d)); u.setUTCMonth(u.getUTCMonth() + 6); dl.ate = R.iso(u.getTime()); } render(); if (c === 'dur' && x === 'x') { const e = document.querySelector('[data-c="durx"]'); if (e) e.focus(); } },
  salvaEx1() {
    const f = { d: dl.d, p: dl.p, tp: dl.tp, wk: dl.wk, n: dl.n, min: minEx(), rec: dl.rec, ate: dl.ate }, ft = dl.feito, ops = EX.salva(f, dl.antes, () => ft ? 1 : 0), ed = !!dl.antes;
    if (st.aba === 'treinos' && R.segunda(f.d) <= limSem()) { st.sem = R.segunda(f.d); st.sd = null; }
    grava(ops, (ed ? 'Exercício alterado: ' : 'Exercício: ') + EX.nome(f) + ', ' + sdd(f.d) + (!ed && ops.length > 1 ? ' e mais ' + (ops.length - 1) : ''));
  },
  cancEx1() { const e = dl.e; grava(EX.cancela(e), EX.nome(e) + ' cancelado: ' + sdd(e.d)); }, cancExT() { const e = dl.e; grava(EX.cancela(e, D, true), EX.nome(e) + ' cancelado: ' + sdd(e.d) + ' e próximos'); },
  salvaPad() { grava([opPad()], 'Plano padrão'); },
  enchePad() {
    const h = hoje(), ops = [opPad()], novos = []; Object.entries(opPad().v).forEach(([i, x]) => { const d = soma(st.sem, +i), w = EX.WK[x.e], f = { d, p: x.p, tp: w ? 'mus' : x.e, wk: w ? x.e : '', n: '', min: EX.EST[w ? 'mus' : x.e] || 45, rec: 'none' }; if (d >= h && !exDia(d).some(e => EX.nome(e) === EX.nome(f))) novos.push(...EX.salva(f, null, () => 0)); });
    grava([...ops, ...novos], 'Plano padrão: ' + (novos.length ? novos.length + (novos.length === 1 ? ' exercício' : ' exercícios') + ' em ' + R.nomeSem(st.sem) : 'nada a incluir'));
  },

  salvaMed() { const m = { d: dl.d }; Object.keys(R.MED).forEach(k => { const v = R.num(dl.v[k]); if (v !== null) m[k] = v; }); grava([{ doc: 'saude-corpo', p: ['med', dl.d], v: m }], 'Medidas de ' + R.dda(dl.d)); },
  excMed() { grava([{ doc: 'saude-corpo', p: ['med', dl.d], v: null }], 'Medidas excluídas: ' + R.dda(dl.d)); },
  salvaAlt() { grava([{ doc: CFG, p: ['alt'], v: Math.round(R.num(dl.alt)) }], 'Altura'); },
  salvaFc() { grava([{ doc: CFG, p: ['fcs', dl.k], v: dl.f.map(R.num) }], 'Faixas de ' + R.MED[dl.k][0]); },
  escolheFoto() { escolhe('image/*', async f => { const j = dl; dl.lendo = true; dl.erro = ''; render(); let i = ''; try { i = await reduz(f); } catch (e) {} if (dl !== j) return; dl.lendo = false; dl.img = i; if (!i) dl.erro = 'Não consegui abrir esta imagem.'; render(); }); },
  salvaFoto() { const id = R.novoId(), f = { id, d: dl.d, lado: dl.lado }, j = dl.img; fecha(); Banco.novaFoto(f, j); },
  excFoto() { const id = dl.id; fecha(); Banco.tiraFoto(id); },
  gk(v) { dl.k = v; render(); }, gz(v) { dl.z = v; render(); },
  salvaMeta() { const M = { ...R.metasDe(cfg()), [dl.k]: { v: R.num(dl.v), z: dl.z } }; grava([{ doc: CFG, p: ['metas'], v: M }], 'Meta de ' + R.GV[dl.k][0] + ': ' + R.comUn(R.num(dl.v), R.GV[dl.k][1])); },
  excMeta() { const M = { ...R.metasDe(cfg()) }; delete M[dl.k]; if (!Object.keys(M).length) M._ = 1; grava([{ doc: CFG, p: ['metas'], v: M }], 'Meta excluída: ' + R.GV[dl.k][0]); },

  abInc(v) { dl.ab = v; dl.msg = ''; render(); }, digitaEx() { dl.lido = true; dl.msg = ''; render(); }, tiraEx(v) { dl.ex.splice(+v, 1); render(); },
  escolhePdf() { if (!dl.lendo) escolhe('application/pdf,.pdf', lePdf); },
  salvaEx() {
    const L = lab(), v = {}, ops = []; dl.ex.forEach(e => { v[e.k] = R.num(e.v); if (e.novo) ops.push({ doc: 'saude-lab', p: ['novos', e.k], v: { nome: e.novo.nome.trim(), un: e.novo.un.trim(), dec: R.casas(R.num(e.v)) } }); else if (e.ref && R.EXTRA[e.k] && !R.EXTRA[e.k][3] && !(L.novos && L.novos[e.k])) ops.push({ doc: 'saude-lab', p: ['novos', e.k], v: { ref: e.ref } }); });
    const junto = dl.de === dl.xd ? v : { ...((L.ex || {})[dl.xd] || {}), ...v }; ops.push({ doc: 'saude-lab', p: ['ex', dl.xd], v: junto }); if (dl.de && dl.de !== dl.xd) ops.push({ doc: 'saude-lab', p: ['ex', dl.de], v: null });
    grava(ops, 'Exames de ' + R.dda(dl.xd) + ': ' + dl.ex.length + (dl.ex.length === 1 ? ' resultado' : ' resultados'));
  },
  excEx() { grava([{ doc: 'saude-lab', p: ['ex', dl.de], v: null }], 'Exames excluídos: ' + R.dda(dl.de)); },
  salvaPa() { const id = dl.id || R.novoId(), p = { id, d: dl.pd, h: dl.ph, s: Math.round(R.num(dl.s)), i: Math.round(R.num(dl.i)) }; grava([{ doc: 'saude-lab', p: ['pa', id], v: p }], 'Pressão de ' + dd(p.d) + ': ' + p.s + ' × ' + p.i); },
  excPa() { grava([{ doc: 'saude-lab', p: ['pa', dl.id], v: null }], 'Pressão excluída: ' + dl.s + ' × ' + dl.i); },
  salvaRem() { const id = dl.id || R.novoId(), r = { id, nome: dl.nome.trim(), dose: /^\d+([.,]\d+)?$/.test(dl.dose.trim()) ? dl.dose.trim().replace('.', ',') + ' mg' : dl.dose.trim(), d: dl.md, rep: +dl.rep, ...(dl.ate && +dl.rep ? { ate: dl.ate } : {}) }; grava([{ doc: 'saude-lab', p: ['rem', id], v: r }], 'Medicação: ' + r.nome + (r.dose ? ' ' + r.dose : '')); },
  excRem() { grava([{ doc: 'saude-lab', p: ['rem', dl.id], v: null }], 'Medicação excluída: ' + dl.nome); },
  salvaLx() { grava([{ doc: CFG, p: ['lx', dl.k], v: dl.f.map(R.num) }], 'Faixas de ' + R.exame(lab(), dl.k).n); },
  desfaz(v) { const [id, m] = v.split('|'); Banco.desfaz(id, m); }
});

/* ---------- arquivos ---------- */
const prontos = {};
function carregaJs(src) { return prontos[src] || (prontos[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete prontos[src]; s.remove(); no(new Error('arquivo ' + src)); }; document.head.appendChild(s); })); }
let aoEscolher = null;
function escolhe(tipo, f) { const a = $('arq'); a.accept = tipo; a.value = ''; aoEscolher = f; a.click(); }
$('arq').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f && dl && aoEscolher) aoEscolher(f); });
async function reduz(f) {                       // no máximo 1.200 px e sem os dados de localização da foto
  const url = URL.createObjectURL(f); try { const i = new Image(); i.src = url; await i.decode(); const e = Math.min(1, 1200 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * e); c.height = Math.round(i.naturalHeight * e); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); let q = 0.82, j = c.toDataURL('image/jpeg', q); while (j.length > 700000 && q > 0.4) { q -= 0.12; j = c.toDataURL('image/jpeg', q); } return j.length > 900000 ? '' : j; } finally { URL.revokeObjectURL(url); }
}
async function lePdf(f) {                        // o arquivo é lido aqui mesmo, no navegador: não vai para nenhum servidor
  const j = dl; if (!f || (!/pdf/i.test(f.type) && !/\.pdf$/i.test(f.name))) { dl.msg = 'Escolha um arquivo em PDF.'; return render(); }
  dl.lendo = true; dl.msg = ''; render(); let r = null, vazio = false;
  try {
    const P = await import(new URL('saude/pdf-6.5.438.js', location.href).href); P.GlobalWorkerOptions.workerSrc = 'saude/pdf-worker-6.5.438.js';
    const d = await P.getDocument({ data: await f.arrayBuffer() }).promise, L = [];
    for (let n = 1; n <= Math.min(d.numPages, 40); n++) { const t = (await (await d.getPage(n)).getTextContent()).items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], h: i.height || 8 })).sort((a, b) => b.y - a.y || a.x - b.x); let l = []; const fecha1 = () => { if (l.length) L.push(l.sort((a, b) => a.x - b.x).map(i => i.s).join(' ')); l = []; }; t.forEach(i => { if (l.length && Math.abs(l[0].y - i.y) > Math.max(2, i.h * 0.45)) fecha1(); l.push(i); }); fecha1(); }
    vazio = !L.length; r = R.lerExames(L); if (d.loadingTask) d.loadingTask.destroy();
  } catch (e) { console.error('PDF', e && e.message); }
  if (dl !== j) return; dl.lendo = false;
  if (!r || !r.itens.length) { dl.msg = !r ? 'Não consegui abrir este PDF.' : vazio ? 'Este PDF é uma imagem, sem texto para ler. Digite os resultados.' : 'Não reconheci nenhum exame neste PDF. Digite os resultados.'; return render(); }
  dl.ex = r.itens.map(i => ({ k: i.k, v: txt(i.v), ref: i.ref })); if (r.d && r.d <= hoje()) dl.xd = r.d; dl.lido = true; dl.msg = 'Confira os valores com o laudo antes de salvar.' + (r.d ? '' : ' Não achei a data da coleta.'); render();
}
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(t => document.addEventListener(t, ev => { if (!dl || dl.t !== 'inc' || dl.ab !== 'exa' || dl.lido) return; ev.preventDefault(); const s = t === 'dragenter' || t === 'dragover'; if (dl.sobre !== s) { dl.sobre = s; redesenha(); } if (t === 'drop' && !dl.lendo) lePdf(ev.dataTransfer.files[0]); }));
