/* Rafael Alves · Treino — exercícios, treinos e regras (sem tela e sem rede). */
'use strict';
const TREINO = (() => {
  // exercício: nome, vídeo no YouTube, unidade, passo da carga
  const EX = {
    pelv: ['Elevação pélvica', 'np35bxrQqRI', 'kg', 2.5], agac: ['Agachamento profundo', 'b4oblnIykhI', 'kg', 2.5], exte: ['Cadeira extensora', '--p0Ff7R-Io', 'kg', 2.5],
    abdu: ['Cadeira abdutora', 'GljAOyT5xLI', 'kg', 2.5], apol: ['Abdominal na polia', 'Yddemo_KcUo', 'kg', 2.5], pern: ['Elevação de pernas', 'l6dibyM1R9M', 'kg', 1],
    puxa: ['Puxada na frente', 'BOW9my4J_ek', 'kg', 2.5], reba: ['Remada baixa', 'AzhJoOsta9c', 'kg', 2.5], supr: ['Supino reto com halteres', 'z0VetLyN9xA', 'kg cada', 1],
    rinc: ['Rosca inclinada com halteres', 'ioML_NZH16M', 'kg cada', 1], scot: ['Rosca Scott', 'PHK5q2xxneg', 'kg', 2.5], cinv: ['Crucifixo inverso', 'neiVTL2U5Qo', 'kg cada', 1],
    supi: ['Supino inclinado', 'Ky_JXqloq0w', 'kg cada', 1], runi: ['Remada unilateral', 'zBPVq78VHV8', 'kg', 1], dese: ['Desenvolvimento de ombros', 'eufDL9MmF8A', 'kg cada', 1],
    elat: ['Elevação lateral', 'qDAoUOmdbi4', 'kg cada', 1], tric: ['Tríceps acima da cabeça, na polia', 'lkEoFfNyzkk', 'kg', 2.5],
    rome: ['Terra romeno', 'tbPXrmdTqlM', 'kg', 2.5], bulg: ['Agachamento búlgaro', 'a3-bQbTdA_0', 'kg cada', 1], flex: ['Cadeira flexora', 'pTUfuTLoTQU', 'kg', 2.5],
    coic: ['Coice na polia', 'UgU_RLOTH_k', 'kg', 2.5], pran: ['Prancha com carga', 'Yu0wjtD5FkU', 'kg', 2.5]
  };
  // treino: exercício, séries, mínimo, máximo, complemento ('s' = segundos)
  const WK = {
    SA: ['Superior A', [['puxa', 3, 8, 12], ['reba', 3, 8, 12], ['supr', 3, 8, 12], ['rinc', 3, 8, 12], ['scot', 2, 10, 12], ['cinv', 2, 12, 15]]],
    SB: ['Superior B', [['supi', 3, 8, 12], ['runi', 2, 8, 12, 'por braço'], ['dese', 2, 8, 12], ['elat', 3, 12, 15], ['scot', 4, 8, 12], ['tric', 3, 10, 15]]],
    IA: ['Inferior A', [['pelv', 3, 8, 12], ['agac', 3, 8, 10], ['exte', 2, 10, 15], ['abdu', 2, 12, 15], ['apol', 3, 10, 15], ['pern', 2, 10, 15]]],
    IB: ['Inferior B', [['rome', 3, 8, 10], ['bulg', 3, 8, 12, 'por perna'], ['flex', 3, 10, 15], ['coic', 2, 12, 15, 'por perna'], ['apol', 3, 10, 15], ['pran', 2, 30, 45, 's']]]
  };
  const ORDEM = ['IA', 'SA', 'SB', 'IB'];          // sequência da semana: segunda, terça, quinta e sábado
  const IRMAO = { SA: 'SB', SB: 'SA', IA: 'IB', IB: 'IA' };
  const SERIES_INICIO = 2, DIAS_INICIO = 14;       // nas 2 primeiras semanas, 2 séries por exercício

  /* formatos */
  const p2 = n => String(n).padStart(2, '0');
  const nf = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const num = t => { const v = parseFloat(String(t == null ? '' : t).replace(',', '.')); return isFinite(v) ? v : 0; };
  const rel = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600); return (h ? h + ':' + p2(Math.floor(s / 60) % 60) : p2(Math.floor(s / 60))) + ':' + p2(s % 60); };
  const dur = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h e ' + p2(m % 60) + 'min';
  const mm = h => { const q = /^(\d\d):(\d\d)$/.exec(h || ''); return q && +q[1] < 24 && +q[2] < 60 ? +q[1] * 60 + +q[2] : null; };
  const entre = (a, b) => { const x = mm(a), y = mm(b); return x === null || y === null ? null : (y - x + 1440) % 1440; };
  const hhmm = m => { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
  const hora = (t = Date.now()) => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  const dia = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const diasEntre = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  const somaDias = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const mascTempo = t => { const d = String(t).replace(/\D/g, '').slice(0, 5); return d.length > 2 ? d.slice(0, -2) + ':' + d.slice(-2) : d; };
  const mascNum = (t, casas = 2) => { const s = String(t).replace(/[^\d.,]/g, '').replace(/\./g, ','), i = s.indexOf(','); return i < 0 ? s.slice(0, 5) : s.slice(0, i).slice(0, 5) + ',' + s.slice(i + 1).replace(/,/g, '').slice(0, casas); };
  const segundos = t => { const q = /^(\d{1,3}):([0-5]\d)$/.exec(t || ''); return q ? +q[1] * 60 + +q[2] : 0; };
  const kgT = (c, u) => c ? nf(c) + ' ' + u : 'sem carga';
  const limpo = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  /* programa */
  const cfgVazia = () => ({ inicio: null, ult: {}, ref: {}, fixo: {}, novos: {} });
  const exDe = (novos, k) => EX[k] || (novos && novos[k] ? [novos[k].nome, null, 'kg', 2.5] : ['Exercício', null, 'kg', 2.5]);
  const noInicio = (cfg, d) => !cfg.inicio || diasEntre(cfg.inicio, d) < DIAS_INICIO;
  const programa = (cfg, w, d) => WK[w][1].map(q => [q[0], noInicio(cfg, d) ? Math.min(SERIES_INICIO, q[1]) : q[1], q[2], q[3], q[4] || '']);
  // exercícios do dia: programa + os que ele mandou manter (marcados com 1 na última posição)
  const base = (cfg, w, d) => [...programa(cfg, w, d), ...((cfg.fixo && cfg.fixo[w]) || []).map(q => [q.k, q.n, q.a, q.b, q.cp || '', 1])];
  const passados = (cfg, w, d) => cfg.ult && cfg.ult[w] ? Math.max(0, diasEntre(cfg.ult[w], d)) : null;
  const proximo = (cfg, d) => ORDEM.map(w => [w, passados(cfg, w, d)]).reduce((m, x) => m === null || (x[1] === null ? 1e9 : x[1]) > (m[1] === null ? 1e9 : m[1]) ? x : m, null)[0];
  // última vez bateu o topo da faixa em todas as séries previstas
  const bateuTopo = (r, hi) => !!r && r.r.length >= r.n && r.r.length > 0 && r.r.slice(0, Math.max(1, r.n)).every(v => v >= hi);

  /* Garmin: encontra, entre as atividades do relógio, a que corresponde a cada registro.
     reg: { id, tp, d, ini?, min }   atv: { id, tipo, inicio (ms), dia, seg, total (com pausas), km, kcal, fc } */
  const epoca = (d, h) => { const [y, m, x] = d.split('-').map(Number), t = mm(h); return new Date(y, m - 1, x, Math.floor(t / 60), t % 60).getTime(); };
  const CORRIDA = /run|walk|treadmill|track|hik/i;
  function casar(reg, atvs, usadas = new Set()) {
    const livres = atvs.filter(a => a.kcal > 0 && !usadas.has(a.id));
    if (reg.ini) {
      const a0 = epoca(reg.d, reg.ini), a1 = a0 + reg.min * 6e4, tr = a1 - a0;
      const l = livres.map(a => { const b0 = a.inicio, b1 = b0 + (a.total || a.seg) * 1000; return { a, du: b1 - b0, ov: Math.min(a1, b1) - Math.max(a0, b0) }; }).filter(x => x.ov > 0);
      const dentro = l.filter(x => x.ov >= x.du * 0.5);                       // uma ou mais atividades dentro do treino
      const pega = dentro.length ? dentro : l.filter(x => x.ov >= tr * 0.5 && x.du <= tr * 1.75).slice(0, 1);
      if (!pega.length) return null;
      return resultado(pega.map(x => x.a));
    }
    const seg = reg.seg || reg.min * 60;
    const l = livres.filter(a => a.dia === reg.d && CORRIDA.test(a.tipo || '')).map(a => ({ a, dif: Math.abs(a.seg - seg) / seg, dk: reg.km && a.km ? Math.abs(a.km - reg.km) / reg.km : 1 })).filter(x => x.dif <= 0.2 || x.dk <= 0.1).sort((x, y) => x.dif - y.dif);
    return l.length ? resultado([l[0].a]) : null;
  }
  function resultado(l) {
    const seg = l.reduce((s, a) => s + a.seg, 0), fc = l.filter(a => a.fc);
    return { cal: Math.round(l.reduce((s, a) => s + a.kcal, 0)), gar: l.map(a => a.id), fc: fc.length ? Math.round(fc.reduce((s, a) => s + a.fc * a.seg, 0) / fc.reduce((s, a) => s + a.seg, 0)) : null, seg };
  }

  /* junta alterações em um documento, campo a campo (igual ao "merge" do Firestore) */
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const junta = (a, b) => { const o = Object.assign({}, a); Object.keys(b).forEach(k => { o[k] = obj(b[k]) && obj(o[k]) ? junta(o[k], b[k]) : b[k]; }); return o; };

  return { EX, WK, ORDEM, IRMAO, SERIES_INICIO, DIAS_INICIO, p2, nf, num, rel, dur, mm, entre, hhmm, hora, dia, diasEntre, somaDias, mascTempo, mascNum, segundos, kgT, limpo, cfgVazia, exDe, noInicio, programa, base, passados, proximo, bateuTopo, casar, epoca, junta };
})();
if (typeof module !== 'undefined') module.exports = TREINO;
