/* Rafael Alves · Saúde — regras e contas (sem tela e sem rede).
   O conector usa uma cópia deste arquivo: ao mudar aqui, rodar "npm run regras" lá. */
'use strict';
const SAUDE = (() => {
  /* ---------- números e datas (dias no formato AAAA-MM-DD) ---------- */
  const p2 = n => String(n).padStart(2, '0');
  const nf = (n, d = 0) => { const a = Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); return (n < 0 && /[1-9]/.test(a) ? '−' : '') + a; };
  const num = t => { const s = String(t == null ? '' : t).trim().replace(/−/g, '-').replace(/\s/g, ''); if (!s) return null; const v = Number(/,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s); return isFinite(v) ? v : null; };
  const T = d => Date.parse(d + 'T12:00:00Z'), DIA = 864e5;
  const iso = t => new Date(t).toISOString().slice(0, 10);
  const soma = (d, n) => iso(T(d) + n * DIA), dif = (a, b) => Math.round((T(b) - T(a)) / DIA);
  const valida = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !isNaN(T(d)) && iso(T(d)) === d;
  const hoje = (t = Date.now()) => { const x = new Date(t); return x.getFullYear() + '-' + p2(x.getMonth() + 1) + '-' + p2(x.getDate()); };
  const hora = (t = Date.now()) => { const x = new Date(t); return p2(x.getHours()) + ':' + p2(x.getMinutes()); };
  const SD = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'], MS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ds = d => (new Date(T(d)).getUTCDay() + 6) % 7;                         // 0 = segunda
  const dd = d => d.slice(8) + '/' + d.slice(5, 7), dda = d => dd(d) + '/' + d.slice(0, 4), sdd = d => SD[ds(d)] + ', ' + dd(d);
  const porExtenso = d => +d.slice(8) + ' de ' + MS[+d.slice(5, 7) - 1];
  const curta = d => +d.slice(8) + ' ' + MS[+d.slice(5, 7) - 1].slice(0, 3) + ' ' + d.slice(0, 4);
  const hm = seg => { const m = Math.round(seg / 60); return Math.floor(m / 60) + ' h ' + p2(m % 60); };
  const dur = m => { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h e ' + p2(m % 60) + 'min'; };
  const mmss = s => Math.floor(s / 60) + ':' + p2(Math.round(s) % 60);
  const limpo = t => String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const meses = (a, b) => { const o = []; let [y, m] = [+a.slice(0, 4), +a.slice(5, 7)]; for (;;) { const k = y + '-' + p2(m); if (k > b.slice(0, 7)) return o; o.push(k); if (++m > 12) { m = 1; y++; } } };

  /* ---------- semanas, de segunda a domingo ---------- */
  const TESTE = '2026-12-21', ZERO = '2026-12-28';                              // primeira semana do app e a "Semana 0 - 2027"
  const segunda = d => soma(d, -ds(d));
  const numSem = s => { const a = s.slice(0, 4) + '-01-01', f = soma(a, (7 - ds(a)) % 7); return Math.round(dif(f, s) / 7) + 1; };
  const nomeSem = s => s === TESTE ? 'Semana teste' : s === ZERO ? 'Semana 0 - 2027' : 'Semana ' + p2(numSem(s)) + ' - ' + s.slice(0, 4);
  const curtoSem = s => s === TESTE ? 'Teste' : s === ZERO ? 'S00' : 'S' + p2(numSem(s));

  /* ---------- faixas de meta: [alerta, mínimo, máximo] ----------
     Excedente (azul) = ultrapassar o lado positivo da meta. Em Alimentação e Saldo (s = −1) é ficar abaixo do mínimo;
     nos demais, acima do máximo. Amarelo e vermelho ficam só no lado oposto. */
  const FX = {
    ali: { n: 'Alimentação', u: 'kcal', s: -1, passo: 50, pad: [2350, 1800, 2050] }, gas: { n: 'Gasto calórico', u: 'kcal', s: 1, passo: 50, pad: [2000, 2300, 2600] },
    sal: { n: 'Saldo calórico', u: 'kcal', s: -1, passo: 50, pad: [0, -450, -300] }, pro: { n: 'Proteína', u: 'g', s: 1, passo: 5, pad: [110, 140, 180] },
    son: { n: 'Sono', u: 'h', s: 1, passo: 0.5, pad: [5.5, 7, 9] }
  };
  const NB = ['Alerta', 'Não cumprida', 'Cumprida', 'Excedente', 'Em andamento'];
  const banda = (k, v, f) => FX[k].s > 0 ? (v < f[0] ? 0 : v < f[1] ? 1 : v <= f[2] ? 2 : 3) : (v > f[0] ? 0 : v > f[2] ? 1 : v >= f[1] ? 2 : 3);
  const faixa = (k, v, f, aberto) => { const b = banda(k, v, f); return b === 3 && aberto && FX[k].s < 0 ? 4 : b; };   // o azul desses dois só entra quando o dia fecha
  const cheia = (k, v, f, b) => { if (b === 3) return 100; const r = k === 'sal' ? f[1] : f[2]; return r ? Math.max(3, Math.min(100, v / r * 100)) : 100; };   // linha: 100% no limite superior da meta
  const ordemOk = (k, f) => f.every(x => typeof x === 'number' && isFinite(x)) && (FX[k].s > 0 ? f[0] < f[1] && f[1] < f[2] : f[1] < f[2] && f[2] < f[0]);
  const lim = (k, v) => nf(v, v % 1 ? 1 : 0);
  const metaTxt = (k, f) => 'Meta: ' + lim(k, f[1]) + ' a ' + lim(k, f[2]) + ' ' + FX[k].u;
  const fmt = (k, v) => k === 'son' ? hm(v * 3600) : k === 'sal' && Math.round(v) > 0 ? '+' + nf(v) : nf(v);
  /* valor em vigor em um dia: mudanças valem dali em diante e não recolorem os dias anteriores */
  const vig = (h, d, pad) => { let m = null; for (const k in h || {}) if (k <= d && (!m || k > m)) m = k; return m ? h[m] : pad; };
  const fxDe = (cfg, k, d) => vig(cfg && cfg.fx && cfg.fx[k], d, FX[k].pad);
  const MAC = { p: ['Proteína', '#8AB4FF', [140, 180], 4], c: ['Carboidrato', '#F5C542', [180, 230], 4], f: ['Gordura', '#FF9E7A', [55, 75], 9] };
  const macDe = (cfg, k, d) => vig(cfg && cfg.mac && cfg.mac[k], d, MAC[k][2]);

  /* ---------- refeições ---------- */
  const CATS = ['Café da manhã', 'Almoço', 'Lanche', 'Jantar', 'Larica'];
  const catDe = h => h < '05:00' ? 'Larica' : h < '10:30' ? CATS[0] : h < '15:00' ? CATS[1] : h < '18:30' ? CATS[2] : h < '22:30' ? CATS[3] : 'Larica';
  const refsDia = (doc, d) => Object.values((doc && doc.ref) || {}).filter(r => r && r.d === d).sort((a, b) => (a.h || '') < (b.h || '') ? -1 : 1);
  const somar = l => l.reduce((s, r) => ({ k: s.k + (+r.k || 0), p: s.p + (+r.p || 0), c: s.c + (+r.c || 0), f: s.f + (+r.f || 0) }), { k: 0, p: 0, c: 0, f: 0 });
  const r1 = n => Math.round(n * 10) / 10;
  const refeicao = o => { const t = somar(o.it); return { ...o, k: Math.round(t.k), p: r1(t.p), c: r1(t.c), f: r1(t.f) }; };

  /* ---------- Agenda: serviços do dia e plantão noturno ---------- */
  const SERV = { rd: 'Rede D’Or', hm: 'Municipal', rbd: 'RBD', hsi: 'Santa Izabel', aula: 'Aula', estudo: 'Estudo', pt: 'Português', mat: 'Maternidade', cid: 'Cidade', met: 'Metropolitano', sab: 'Sabin', sf: 'Simões Filho', fbc: 'FBC' };
  const ents = (doc, d) => ((doc && doc.entries) || []).filter(e => e && !e.rep && e.d === +d.slice(8) && SERV[e.svc]);
  const escalaDia = (doc, d) => { const o = { M: 0, T: 1, N: 2 }, l = ents(doc, d).sort((a, b) => o[a.slot] - o[b.slot]).map(e => (e.kind === 'pn' || e.kind === 'cin' ? '☾ ' : '') + SERV[e.svc]); return l.length ? [...new Set(l)] : ['Folga']; };
  const noturno = (doc, d) => ents(doc, d).some(e => e.kind === 'pn');

  /* ---------- sono: o de um dia é o da noite anterior; depois de plantão noturno, o primeiro após o plantão ---------- */
  function sonoDia(son, d, plantaoOntem) {
    if (!son || !(son.seg > 0)) return null;
    if (plantaoOntem && son.ini && son.ini < d + 'T06:30') return null;           // sono durante o plantão não conta
    return son;
  }
  const valoresDia = (doc, d, plantaoOntem) => {
    const l = refsDia(doc, d), t = l.length ? somar(l) : null, x = ((doc && doc.dia) || {})[d] || {}, s = sonoDia(x.son, d, plantaoOntem), g = x.gas && x.gas.v > 0 ? x.gas.v : null;
    return { refs: l, ali: t ? t.k : null, pro: t ? t.p : null, car: t ? t.c : null, gor: t ? t.f : null, gas: g, sal: t && g ? t.k - g : null, son: s ? s.seg / 3600 : null, sono: s, tr: x.tr || 0 };
  };

  /* ---------- corpo ---------- */
  // chave: nome, unidade, casas, sentido favorável (+1 sobe, −1 cai, 0 neutro), cor
  const MED = { peso: ['Peso', 'kg', 1, -1, '#8AB4FF'], gor: ['Gordura', '%', 1, -1, '#FF9E7A'], mag: ['Massa magra', '%', 1, 1, '#3DDC84'], cin: ['Cintura', 'cm', 1, -1, '#F5C542'], qua: ['Quadril', 'cm', 1, 0, '#D96BFF'], pei: ['Peito', 'cm', 1, 0, '#C4B5FD'], bra: ['Braço', 'cm', 1, 1, '#5EEAD4'], cox: ['Coxa', 'cm', 1, 0, '#FF7AB6'], pes: ['Pescoço', 'cm', 1, -1, '#A3E635'], dob: ['Dobra suprailíaca', 'mm', 1, -1, '#E8ECF2'] };
  const LIMMED = { peso: [30, 250], gor: [3, 65], mag: [30, 97], cin: [40, 200], qua: [50, 200], pei: [50, 200], bra: [15, 70], cox: [25, 110], pes: [20, 70], dob: [2, 80] };
  const medidas = corpo => Object.values((corpo && corpo.med) || {}).filter(m => m && valida(m.d)).sort((a, b) => a.d < b.d ? -1 : 1);
  const pctMagra = m => m.mag != null ? m.mag : m.gor != null ? 100 - m.gor : null;
  const magraKg = m => m.peso != null && pctMagra(m) != null ? m.peso * pctMagra(m) / 100 : null;
  const gordaKg = m => m.peso != null && pctMagra(m) != null ? m.peso * (100 - pctMagra(m)) / 100 : null;
  const VAL = { magKg: magraKg, gorKg: gordaKg };
  const serie = (l, k, ate) => l.filter(m => !ate || m.d <= ate).map(m => [m.d, VAL[k] ? VAL[k](m) : m[k]]).filter(q => q[1] != null);
  const m3 = s => { const l = s.slice(-3); return l.length ? { v: l.reduce((a, q) => a + q[1], 0) / l.length, t: l.reduce((a, q) => a + T(q[0]), 0) / l.length } : null; };
  const VD = '#4ADE80', AM = '#FACC15', VM = '#FF6B6B', VE = '#C8323A';
  const IMC = [['Abaixo do peso', 0, 18.5, AM], ['Normal', 18.5, 25, VD], ['Sobrepeso', 25, 30, AM], ['Obesidade grau\u00a0I', 30, 35, VM], ['Obesidade grau\u00a0II', 35, 40, VE], ['Obesidade grau\u00a0III', 40, 999, VE]];
  const imc = (kg, alt) => { if (!(alt > 0)) return null; let v = kg / (alt * alt / 1e4); const i = IMC.findIndex(q => v < q[2]); if (Math.round(v * 10) / 10 >= IMC[i][2]) v = IMC[i][2] - 0.1; return { v, i, n: IMC[i][0], c: IMC[i][3] }; };   // 24,97 aparece como 24,9: o número mostrado nunca contradiz a faixa
  const FC = { cin: [94, 102], gor: [20, 25] }, fcDe = (cfg, k) => (cfg && cfg.fcs && cfg.fcs[k]) || FC[k], cor3 = (cfg, k, v) => { const f = fcDe(cfg, k); return v <= f[0] ? VD : v <= f[1] ? AM : VM; };

  /* ---------- metas corporais: chave: nome, unidade, série ---------- */
  const GV = { peso: ['Peso', 'kg', 'peso'], cin: ['Cintura', 'cm', 'cin'], qua: ['Quadril', 'cm', 'qua'], gor: ['Gordura', '%', 'gor'], mag: ['Massa magra', 'kg', 'magKg'], pei: ['Peito', 'cm', 'pei'], bra: ['Braço', 'cm', 'bra'], cox: ['Coxa', 'cm', 'cox'], pes: ['Pescoço', 'cm', 'pes'] };
  // a altura e as metas iniciais são dados pessoais: ficam no Firebase (saude-cfg), não aqui
  const metasDe = cfg => (cfg && cfg.metas) || {}, ordemMetas = m => Object.keys(GV).filter(k => m[k] && isFinite(m[k].v) && valida(m[k].z));
  const comUn = (v, u, d = 1) => nf(v, d) + (u === '%' ? '%' : ' ' + u);
  const LADO = { cin: -1, gor: -1, pes: -1, mag: 1, bra: 1 };                     // sentido da meta; nas demais, depende do valor inicial
  function progresso(l, k, meta, h) {                                            // início, atual (média das 3 últimas), ritmo e previsão
    const s = serie(l, GV[k][2]), a = m3(s); if (!a) return null;
    const ini = s[0][1], sem = (a.t - T(s[0][0])) / DIA / 7, r = sem >= 1 ? (a.v - ini) / sem : null, fal = meta.v - a.v, dir = LADO[k] || Math.sign(meta.v - ini);
    const alem = v => dir > 0 ? v >= meta.v : dir < 0 ? v <= meta.v : v === meta.v, ok = alem(a.v), anda = r !== null && r * fal > 0, pv = ok ? null : anda ? T(h) + fal / r * 7 * DIA : null;
    const e = ok ? 0 : meta.z < h ? 2 : r === null ? null : pv !== null && pv <= T(meta.z) + DIA / 2 ? 0 : 1;
    return { ini, at: a.v, r, ok, e, pv: pv !== null && pv < T(h) + 3650 * DIA ? iso(pv) : null, pc: ok ? 100 : Math.max(0, Math.min(99, alem(ini) ? (dir > 0 ? a.v / meta.v : meta.v / a.v) * 100 : (a.v - ini) / (meta.v - ini) * 100 || 0)), st: ok ? 'Cumprida' : e === null ? '' : ['Adiantada', 'Atrasada', 'Não cumprida'][e] };
  }
  function ritmo(k, atual, v, z, h) {                                            // aviso ao ajustar uma meta
    const sem = valida(z) ? dif(h, z) / 7 : 0; if (!(sem > 0) || v === null || !isFinite(v)) return { msg: 'Escolha um valor e uma data futura', lv: 2 };
    if (atual === null) return { msg: '', lv: 0 };
    const r = (v - atual) / sem, a = Math.abs(r); let msg = 'Ritmo viável', lv = 0;
    if (k === 'peso' && r < 0 && a / atual > 0.01) { msg = 'Rápido demais: acima de 1% do peso por semana'; lv = 2; }
    else if (k === 'peso' && r < 0 && a / atual > 0.005) { msg = 'Acelerado: pode dificultar o ganho de massa magra'; lv = 1; }
    else if ((k === 'cin' && a > 0.8) || (k === 'gor' && a > 0.6) || (k === 'mag' && r > 0.15) || (['qua', 'pei', 'cox', 'pes'].includes(k) && a > 0.25) || (k === 'bra' && a > 0.12)) { msg = 'Ambicioso: considere um prazo maior'; lv = 1; }
    return { msg, lv, r, meio: (atual + v) / 2 };
  }

  /* ---------- treinos (registros do app Treino) ---------- */
  const TP = { mus: ['Musculação', '#5B8DEF', '#3B6FD9'], box: ['Boxe', '#E07A4F', '#D9622F'], car: ['Caminhada / Corrida', '#C76BB5', '#A9479A'], out: ['Outros', '#4FA08B', '#2E7D68'] };   // nome, cor no site, cor no papel
  const tipo = r => ({ mus: 'mus', boxe: 'box', corrida: 'car' })[r.tp] || 'out';
  const GRUPO = { pelv: 'Glúteos', agac: 'Quadríceps', exte: 'Quadríceps', abdu: 'Glúteos', apol: 'Abdome', pern: 'Abdome', puxa: 'Costas', reba: 'Costas', supr: 'Peito', rinc: 'Bíceps', scot: 'Bíceps', cinv: 'Ombros', supi: 'Peito', runi: 'Costas', dese: 'Ombros', elat: 'Ombros', tric: 'Tríceps', rome: 'Posterior', bulg: 'Glúteos', flex: 'Posterior', coic: 'Glúteos', pran: 'Abdome' };
  const metaGrupos = wk => { const o = {}; Object.values(wk).forEach(w => w[1].forEach(q => { o[GRUPO[q[0]]] = (o[GRUPO[q[0]]] || 0) + q[1]; })); return o; };   // uma semana normal, com um treino de cada tipo
  const nSer = r => r.ex ? r.ex.reduce((s, e) => s + (e.s || []).length, 0) : 0;
  const porGrupo = l => { const o = {}; l.forEach(r => (r.ex || []).forEach(e => { const g = GRUPO[e.k]; if (g) o[g] = (o[g] || 0) + (e.s || []).length; })); return o; };
  const inicioTr = r => r.ini || r.gi || '', fimTr = r => r.fim || r.gf || '';
  const treinosDe = docs => docs.flatMap(d => Object.values((d && d.itens) || {})).filter(r => r && valida(r.d)).sort((a, b) => (a.d + inicioTr(a) + (a.em || '')) < (b.d + inicioTr(b) + (b.em || '')) ? -1 : 1);
  const PLANO = ['Inferior A', 'Superior A', 'Boxe', 'Superior B', 'Boxe', 'Inferior B', 'Descanso'];
  const OPLANO = [['Musculação', ['Superior A', 'Superior B', 'Inferior A', 'Inferior B']], ['Cardio', ['Boxe', 'Caminhada / Corrida', 'Remada', 'Ciclismo', 'Funcional']], ['Recuperação', ['Descanso']]];
  const planoDe = (cfg, s) => vig(cfg && cfg.plano, s, PLANO);
  const tipoPlano = n => OPLANO[0][1].includes(n) ? 'mus' : n === 'Boxe' ? 'box' : n === 'Descanso' ? '' : n === 'Caminhada / Corrida' ? 'car' : 'out';
  /* situação de um dia do plano: 1 feito, 2 não feito, 0 previsto. Antes do primeiro treino registrado, nada conta como falta. */
  function situacao(previsto, treinos, marca, d, h, inicio) {
    if (previsto === 'Descanso') return treinos.length ? 1 : 0;
    if (marca) return marca; if (treinos.length) return 1;
    return d < h && inicio && d >= inicio ? 2 : 0;
  }

  /* ---------- laboratório ----------
     faixa: [vermelho abaixo de, normal mínimo, normal máximo, vermelho acima de, seta a partir de %]; null = sem limite */
  const EXA = {
    glicose: ['Glicose', 'mg/dL', 0, [null, 70, 99, 125, 10], '#F5C542'], hba1c: ['HbA1c', '%', 1, [null, null, 5.6, 6.4, 6], '#FF9E7A'], ct: ['Colesterol total', 'mg/dL', 0, [null, null, 189, 239, 10], '#8AB4FF'],
    ldl: ['LDL', 'mg/dL', 0, [null, null, 69, 130, 10], '#3DDC84'], hdl: ['HDL', 'mg/dL', 0, [30, 40, null, null, 10], '#D8B4FE'], nhdl: ['Não-HDL', 'mg/dL', 0, [null, null, 99, 160, 10], '#5EEAD4'], vldl: ['VLDL', 'mg/dL', 0, [null, null, 29, 40, 25], '#B4BCCB'],
    tg: ['Triglicerídeos', 'mg/dL', 0, [null, null, 149, 199, 25], '#A3E635'], tgp: ['TGP (ALT)', 'U/L', 0, [null, null, 41, 123, 30], ''], crea: ['Creatinina', 'mg/dL', 2, [null, 0.7, 1.2, 1.8, 15], '#FDBA74'], tsh: ['TSH', 'µUI/mL', 2, [null, 0.4, 4.5, null, 30], ''], vitd: ['Vitamina D', 'ng/mL', 0, [null, 30, 100, null, 20], '#38BDF8'],
    pas: ['PA sistólica', 'mmHg', 0, [null, null, 120, 139, 10], '#FDE68A'], pad: ['PA diastólica', 'mmHg', 0, [null, null, 80, 89, 10], '#818CF8']
  };
  // só entram na tabela quando houver resultado; o gráfico não muda
  const EXTRA = {
    tgo: ['TGO (AST)', 'U/L', 0, [null, null, 40, 120, 30]], k: ['Potássio', 'mEq/L', 1, [3, 3.5, 5.1, 5.5, null]], na: ['Sódio', 'mEq/L', 0, null], ureia: ['Ureia', 'mg/dL', 0, null], urico: ['Ácido úrico', 'mg/dL', 1, null], ggt: ['Gama GT', 'U/L', 0, null], fa: ['Fosfatase alcalina', 'U/L', 0, null],
    t4l: ['T4 livre', 'ng/dL', 2, null], ferr: ['Ferritina', 'ng/mL', 0, null], b12: ['Vitamina B12', 'pg/mL', 0, null], hb: ['Hemoglobina', 'g/dL', 1, null], ht: ['Hematócrito', '%', 1, null], leuco: ['Leucócitos', '/mm³', 0, null], plaq: ['Plaquetas', '/mm³', 0, null], pcr: ['PCR', 'mg/L', 1, null], insul: ['Insulina', 'µUI/mL', 1, null], testo: ['Testosterona total', 'ng/dL', 0, null], psa: ['PSA total', 'ng/mL', 2, null], calcio: ['Cálcio', 'mg/dL', 1, null], mg: ['Magnésio', 'mg/dL', 1, null]
  };
  const NOVA = ref => [null, ref && ref[0] != null ? ref[0] : null, ref && ref[1] != null ? ref[1] : null, null, null];
  const exame = (lab, k) => { const b = EXA[k] || EXTRA[k], n = lab && lab.novos && lab.novos[k]; return b ? { k, n: b[0], u: b[1], d: b[2], f: b[3] || NOVA(n && n.ref), c: b[4] || '' } : n ? { k, n: n.nome, u: n.un || '', d: n.dec || 0, f: NOVA(n.ref), c: '' } : null; };
  const faixaLab = (cfg, lab, k) => (cfg && cfg.lx && cfg.lx[k]) || (exame(lab, k) || {}).f || NOVA();
  const nivel = (v, L) => (L[0] !== null && v < L[0]) || (L[3] !== null && v > L[3]) ? 0 : (L[1] !== null && v < L[1]) || (L[2] !== null && v > L[2]) ? 1 : L[1] === null && L[2] === null ? 5 : 2;   // 5 = faixa ainda não definida
  const casas = v => { const s = String(Math.round(v * 1000) / 1000).split('.')[1]; return s ? s.length : 0; };
  const normalTxt = L => { const q = v => nf(v, casas(v)); return L[1] === null && L[2] === null ? 'definir' : L[1] === null ? 'até ' + q(L[2]) : L[2] === null ? 'a partir de ' + q(L[1]) : q(L[1]) + ' a ' + q(L[2]); };
  const setaLab = (a, b, L) => a == null || L[4] == null || Math.abs(b / a - 1) * 100 < L[4] ? '' : b > a ? '↑ ' : '↓ ';
  const datasLab = lab => Object.keys((lab && lab.ex) || {}).filter(d => valida(d) && Object.keys(lab.ex[d] || {}).length).sort();
  const pressoes = lab => Object.values((lab && lab.pa) || {}).filter(p => p && valida(p.d)).sort((a, b) => (a.d + (a.h || '')) < (b.d + (b.h || '')) ? -1 : 1);
  const CMED = ['#BC6C72', '#7FA3C7', '#9AAE6B', '#B493C9', '#C99B62', '#6FB0A8'];
  /* aplicações de cada medicação até uma data; uma dose nova do mesmo remédio encerra a anterior */
  function aplicacoes(lab, ate) {
    const l = Object.values((lab && lab.rem) || {}).filter(r => r && valida(r.d)).sort((a, b) => a.d < b.d ? -1 : 1), o = [];
    l.forEach((r, i) => { const prox = l.slice(i + 1).find(q => limpo(q.nome) === limpo(r.nome)), fim = [ate, r.ate, prox && soma(prox.d, -1)].filter(Boolean).sort()[0], p = +r.rep || 0;
      if (r.d > ate) return; if (!p) { o.push({ d: r.d, r }); return; }
      for (let d = r.d, n = 0; d <= fim && n < 4000; d = soma(d, p), n++) o.push({ d, r }); });
    return o.sort((a, b) => a.d < b.d ? -1 : 1);
  }
  const remedios = lab => [...new Map(Object.values((lab && lab.rem) || {}).filter(r => r && valida(r.d)).sort((a, b) => a.d < b.d ? -1 : 1).map(r => [limpo(r.nome), r.nome])).values()].map((n, i) => ({ n, c: CMED[i % CMED.length] }));

  /* ---------- leitura do texto de um PDF de exames ----------
     Acha o nome de cada exame e o primeiro número seguido da unidade. O resultado sempre passa pela conferência de Rafael. */
  const U = { mgdl: 'mg\\s*/\\s*d[lL]', pct: '%', ul: 'U(?:I)?\\s*/\\s*[lL]', uiml: '(?:[µμu]|m)?\\s*UI?\\s*/\\s*m?[lL]', ngml: 'ng\\s*/\\s*m[lL]', pgml: 'pg\\s*/\\s*m[lL]', ngdl: 'ng\\s*/\\s*d[lL]', meq: 'm(?:Eq|mol|EQ)\\s*/\\s*[lL]', gdl: 'g\\s*/\\s*d[lL]', mm3: '(?:/\\s*mm[³3]?|mil\\s*/\\s*mm[³3]|/\\s*[µμu][lL])', mgl: 'mg\\s*/\\s*d?[lL]' };
  const PADROES = [
    ['hba1c', /hemoglobina glicada|hemoglobina glicosilada|\bhba1c\b|\ba1c\b/, U.pct, [3, 20]], ['glicose', /\bglicose\b|\bglicemia\b/, U.mgdl, [20, 900], /media estimada|estimada|pos|curva|urina/],
    ['nhdl', /(colesterol\s*)?nao[\s-]*hdl/, U.mgdl, [10, 600]], ['vldl', /\bvldl\b/, U.mgdl, [1, 300]], ['ldl', /\bldl\b/, U.mgdl, [5, 600], /vldl/], ['hdl', /\bhdl\b/, U.mgdl, [5, 200], /nao[\s-]*hdl|relacao|indice/],
    ['ct', /colesterol\s*total|^colesterol\b(?!.*(hdl|ldl))/, U.mgdl, [40, 900], /relacao|indice/], ['tg', /triglicer[ií]de[os]+|triglicerideos|triglicerides/, U.mgdl, [10, 6000]], ['tgp', /\btgp\b|\balt\b|alanina|piruvica/, U.ul, [1, 9000]], ['tgo', /\btgo\b|\bast\b|aspartato|oxalacetica/, U.ul, [1, 9000]],
    ['crea', /\bcreatinina\b/, U.mgdl, [0.1, 25], /urina|clearance|depuracao/], ['tsh', /\btsh\b|tireoestimulante|estimulante da tireoide/, U.uiml, [0.001, 200]], ['t4l', /t4\s*livre|tiroxina livre/, U.ngdl, [0.05, 15]], ['vitd', /25[\s-]*hidroxi|25[\s-]*oh|vitamina d\b/, U.ngml, [2, 300], /1[,.]25/],
    ['b12', /vitamina b\s*12|cobalamina/, U.pgml, [30, 5000]], ['ferr', /\bferritina\b/, U.ngml, [1, 20000]], ['k', /\bpotassio\b/, U.meq, [1, 10], /urina/], ['na', /\bsodio\b/, U.meq, [90, 200], /urina/], ['ureia', /\bureia\b/, U.mgdl, [3, 400], /urina/], ['urico', /acido urico/, U.mgdl, [0.5, 25], /urina/],
    ['ggt', /gama[\s-]*(gt|glutamil)|\bggt\b/, U.ul, [1, 5000]], ['fa', /fosfatase alcalina/, U.ul, [5, 5000]], ['insul', /\binsulina\b/, U.uiml, [0.1, 500]], ['pcr', /proteina c[\s-]*reativa|\bpcr\b/, U.mgl, [0.01, 600]], ['testo', /testosterona total|^testosterona\b(?!.*livre)/, U.ngdl, [1, 3000]], ['psa', /psa total|antigeno prostatico/, U.ngml, [0.001, 500], /livre/],
    ['calcio', /^calcio\b|\bcalcio total/, U.mgdl, [3, 20], /ionico|ionizado|urina/], ['mg', /\bmagnesio\b/, U.mgdl, [0.5, 8], /urina/], ['hb', /^hemoglobina\b(?!.*glica)/, U.gdl, [3, 25], /glica|corpuscular/], ['ht', /^hematocrito\b/, U.pct, [10, 70]], ['plaq', /^plaquetas\b|contagem de plaquetas/, U.mm3, [1000, 2000000]], ['leuco', /^leucocitos\b/, U.mm3, [100, 400000]]
  ];
  const REFER = /referencia|desejavel|\botimo\b|limitrofe|adultos|risco|normal\b|inferior a|menor que|superior a|maior que|\bate\b|metodo|criancas/;
  function lerExames(linhas) {
    const L = linhas.map(t => String(t).replace(/\s+/g, ' ').trim()).filter(Boolean), N = L.map(limpo), itens = [], visto = new Set();
    const acha = i => PADROES.find(p => p[1].test(N[i]) && !(p[4] && p[4].test(N[i])));
    for (let i = 0; i < L.length; i++) for (const [k, re, un, [lo, hi], fora] of PADROES) {
      const m = re.exec(N[i]); if (visto.has(k) || !m || (fora && fora.test(N[i])) || (REFER.test(N[i].slice(0, m.index)) && m.index > 0)) continue;
      const rn = new RegExp('(?:^|[^\\d.,])(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:[.,]\\d+)?)\\s*(?:' + un + ')', 'i'), so = /(?:^|\s|:)(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*$/;
      let v = null, onde = -1;
      for (let j = i; j < Math.min(L.length, i + 9) && v === null; j++) {
        if (j > i && acha(j) && acha(j)[0] !== k) break;
        const base = j === i ? L[j].slice(m.index + m[0].length) : L[j], ref = N[j].search(REFER), txt = j === i ? base : ref >= 0 ? L[j].slice(0, ref) : base;
        const cor = j === i && ref > m.index ? base.slice(0, Math.max(0, ref - m.index - m[0].length)) : txt;
        const q = rn.exec(cor) || (/resultado/.test(N[j]) || j === i ? /(?:resultado\s*:?\s*|^\s*[:.\s]*)(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)(?![\d/])/i.exec(cor) || so.exec(cor) : null);
        if (!q) continue;
        const s = q[1], x = /,/.test(s) ? +s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) && hi >= 1000 ? +s.replace(/\./g, '') : +s;
        if (isFinite(x) && x >= lo && x <= hi) { v = x; onde = j; }
      }
      if (v === null) continue;
      let ref = null; for (let j = i; j < Math.min(L.length, onde + 8) && !ref; j++) { if (j > onde && acha(j) && acha(j)[0] !== k) break; const q = /refer[^\d]*(\d+(?:[.,]\d+)?)\s*(?:a|-|–|ate)\s*(\d+(?:[.,]\d+)?)/.exec(N[j]); if (q) { const a = num(q[1].replace('.', ',')), b = num(q[2].replace('.', ',')); if (b > a) ref = [a, b]; } }
      visto.add(k); itens.push({ k, v, ...(ref ? { ref } : {}) });
    }
    let d = null; const data = t => { const q = /(\d{2})\/(\d{2})\/(20\d{2})/.exec(t); const r = q && q[3] + '-' + q[2] + '-' + q[1]; return r && valida(r) ? r : null; };
    for (const re of [/colet/, /atendimento|entrada|cadastro|recebid/, /data/]) { if (d) break; for (let i = 0; i < L.length && !d; i++) if (re.test(N[i]) && !/nascimento|nasc\b/.test(N[i])) d = data(L[i].slice(N[i].search(re))) || (L[i + 1] && !/nascimento/.test(N[i + 1]) ? data(L[i + 1]) : null); }
    return { d, itens };
  }

  /* junta um valor em um caminho de um documento (valor null apaga) */
  function poe(doc, p, v) { const o = { ...(doc || {}) }; let x = o; for (let i = 0; i < p.length - 1; i++) x = x[p[i]] = { ...(x[p[i]] && typeof x[p[i]] === 'object' && !Array.isArray(x[p[i]]) ? x[p[i]] : {}) }; if (v === null || v === undefined) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = v; return o; }
  const pega = (doc, p) => p.reduce((x, k) => x && typeof x === 'object' ? x[k] : undefined, doc);
  /* histórico: cada alteração guarda os valores de antes. Uma mais nova no mesmo lugar precisa ser desfeita primeiro. */
  const antes = h => { try { const a = JSON.parse(h.a); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const mesmoLugar = (a, b) => a.doc === b.doc && a.p.slice(0, b.p.length).every((x, i) => x === b.p[i]);
  const posterior = (l, h) => { const m = antes(h); return l.filter(x => x.id !== h.id && !x.desf && x.em > h.em && antes(x).some(b => m.some(a => mesmoLugar(a, b)))).sort((a, b) => a.em < b.em ? 1 : -1)[0] || null; };
  const novoId = (t = Date.now()) => t.toString(36) + Math.random().toString(36).slice(2, 6);

  return { p2, nf, num, T, DIA, iso, soma, dif, valida, hoje, hora, SD, ds, dd, dda, sdd, porExtenso, curta, hm, dur, mmss, limpo, meses, TESTE, ZERO, segunda, numSem, nomeSem, curtoSem, FX, NB, banda, faixa, cheia, ordemOk, lim, metaTxt, fmt, vig, fxDe, MAC, macDe,
    CATS, catDe, refsDia, somar, r1, refeicao, SERV, escalaDia, noturno, sonoDia, valoresDia, MED, LIMMED, medidas, pctMagra, magraKg, gordaKg, serie, m3, IMC, imc, FC, fcDe, cor3, GV, metasDe, ordemMetas, comUn, progresso, ritmo,
    TP, tipo, GRUPO, metaGrupos, nSer, porGrupo, inicioTr, fimTr, treinosDe, PLANO, OPLANO, planoDe, tipoPlano, situacao, EXA, EXTRA, exame, faixaLab, nivel, casas, normalTxt, setaLab, datasLab, pressoes, aplicacoes, remedios, lerExames, poe, pega, antes, posterior, novoId };
})();
if (typeof module !== 'undefined') module.exports = SAUDE;
