/* Rafael Alves · Finanças — leitura de arquivos dos bancos.
   Lê, no próprio navegador, faturas do cartão Nubank (PDF), extratos das contas Nubank e BB
   (PDF ou OFX), tabela de investimentos (PDF) e arquivos .zip com esses documentos. Nada é enviado a servidores. */
(function (root) {
  'use strict';
  const MON = { JAN:1, FEV:2, MAR:3, ABR:4, MAI:5, JUN:6, JUL:7, AGO:8, SET:9, OUT:10, NOV:11, DEZ:12 };
  const pad = n => String(n).padStart(2, '0');
  const num = s => { const t = String(s).replace(/[^\d,.-]/g, ''); return parseFloat(t.replace(/\./g, '').replace(',', '.')); };
  const rx = { money: /^[−-]?\s?(R\$\s?)?[\d.]+,\d{2}$/, date: /^(\d{2}) ([A-Z]{3})$/, card: /^•+\s?\d{4}$/, day: /^(\d{2}) ([A-Z]{3}) (\d{4})$/ };

  /* hash curto e estável para identificar lançamentos (evita duplicar ao importar de novo) */
  function hash(s) { let h1 = 0x811c9dc5, h2 = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 2654435761) ^ (h2 >>> 13); } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }

  /* ---------- PDF → linhas (agrupa os trechos de texto pela altura) ---------- */
  async function pdfPages(data, pdfjs) {
    const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p); const tc = await pg.getTextContent();
      const items = tc.items.filter(it => it.str && it.str.trim()).map(it => ({ x: it.transform[4], y: it.transform[5], w: it.width, s: it.str.trim() }));
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      const lines = [];
      items.forEach(it => {
        const ln = lines.find(l => Math.abs(l.y - it.y) <= 2.5);
        if (ln) ln.items.push(it); else lines.push({ y: it.y, items: [it] });
      });
      lines.forEach(l => l.items.sort((a, b) => a.x - b.x));
      lines.sort((a, b) => b.y - a.y);
      pages.push(lines);
      pg.cleanup && pg.cleanup();
    }
    doc.destroy && doc.destroy();
    return pages;
  }
  const lineText = l => l.items.map(i => i.s).join(' ');

  /* ---------- fatura do cartão Nubank ---------- */
  function parseFatura(pages) {
    const all = pages.flat(), txt = all.map(lineText).join('\n');
    const fm = txt.match(/FATURA (\d{2}) ([A-Z]{3}) (\d{4})/); if (!fm) return null;
    const vy = +fm[3], vm = MON[fm[2]];
    const tm = txt.match(/no valor de\s*\n?\s*(R\$ ?[\d.,]+)/) || txt.match(/Pagamento total da fatura\s*\n?.*?(R\$ ?[\d.,]+)/);
    const total = tm ? num(tm[1]) : null;
    const tx = []; let on = false;
    pages.forEach(lines => lines.forEach(l => {
      const t = lineText(l);
      if (/^TRANSAÇÕES/.test(t)) on = true;
      if (!on) return;
      const it = l.items; if (it.length < 3) return;
      const dm = it[0].s.match(rx.date); const last = it[it.length - 1].s;
      if (!dm || !MON[dm[2]] || !/R\$/.test(last) || !rx.money.test(last.replace(/\s/g, ' '))) return;
      let mid = it.slice(1, -1).map(i => i.s); let card = '';
      if (mid.length && rx.card.test(mid[0])) { card = mid[0].replace(/\D/g, ''); mid = mid.slice(1); }
      const desc = mid.join(' ').trim(); if (!desc) return;
      if (/^Pagamento em /i.test(desc)) return;
      const neg = /^[−-]/.test(last); const v = num(last) * (neg ? -1 : 1);
      const mo = MON[dm[2]], y = mo <= vm ? vy : vy - 1;
      tx.push({ d: y + '-' + pad(mo) + '-' + dm[1], desc, v: Math.round(v * 100) / 100, card });
    }));
    const key = vy + '-' + pad(vm), seen = {};
    tx.forEach(t => { const b = key + '|' + t.d + '|' + t.desc + '|' + t.v; seen[b] = (seen[b] || 0) + 1; t.id = 'c' + hash(b + '|' + seen[b]); t.src = 'card'; t.fat = key; const pm = t.desc.match(/ - Parcela (\d+)\/(\d+)$/); t.parc = pm ? pm[1] + '/' + pm[2] : ''; t.est = t.desc.replace(/ - Parcela \d+\/\d+$/, '').trim(); });
    const sum = Math.round(tx.reduce((a, t) => a + t.v, 0) * 100) / 100;
    return { kind: 'fatura', key, total, sum, ok: total === null ? null : Math.abs(sum - total) < 0.05, tx };
  }

  /* ---------- extrato da conta Nubank (PDF) ---------- */
  function cleanParty(s) {
    return s.replace(/\s+-\s+(•••|\d{2}\.\d{3}|\d{3}\.\d{3}|CPF|CNPJ).*$/i, '').replace(/\s+-\s*$/, '').trim();
  }
  function parseNuConta(pages) {
    const all = pages.flat(), txt = all.map(lineText).join('\n');
    const pm = txt.match(/(\d{2}) DE ([A-ZÇ]+) DE (\d{4}) a (\d{2}) DE ([A-ZÇ]+) DE (\d{4})/);
    if (!pm || !/Saldo inicial/.test(txt) || !/Movimentações/.test(txt)) return null;
    const MF = { JANEIRO:1, FEVEREIRO:2, 'MARÇO':3, ABRIL:4, MAIO:5, JUNHO:6, JULHO:7, AGOSTO:8, SETEMBRO:9, OUTUBRO:10, NOVEMBRO:11, DEZEMBRO:12 };
    const ini = pm[3] + '-' + pad(MF[pm[2]]) + '-' + pm[1], fim = pm[6] + '-' + pad(MF[pm[5]]) + '-' + pm[4];
    const val = lab => { for (const l of all) { const t = lineText(l); if (t.startsWith(lab)) { const v = l.items[l.items.length - 1].s; if (/[\d,]/.test(v)) return num(v) * (/^-/.test(v.trim()) ? -1 : 1); } } return null; };
    const sum = { ini: val('Saldo inicial'), rend: val('Rendimento líquido'), ent: val('Total de entradas'), sai: val('Total de saídas'), fim: val('Saldo final do período') };
    const tx = []; let on = false, date = null, sign = -1, cur = null;
    const flush = () => { if (cur) { tx.push(cur); cur = null; } };
    pages.forEach(lines => lines.forEach(l => {
      const t = lineText(l);
      if (/^Movimentações/.test(t)) { on = true; return; }
      if (!on) return;
      if (/^(Tem alguma dúvida|metropolitanas|Caso a solução|disponíveis em|Extrato gerado|Rafael Alves|CPF|Agência|\d{2} DE [A-ZÇ]+ DE \d{4})/.test(t) || /VALORES EM R\$/.test(t)) { flush(); return; }
      let it = l.items.slice();
      const dm = it[0].s.match(rx.day); if (dm && it[0].x < 110) { flush(); date = dm[3] + '-' + pad(MON[dm[2]]) + '-' + dm[1]; it = it.slice(1); if (!it.length) return; }
      const lt = it.map(i => i.s).join(' ');
      if (/^Total de saídas/.test(lt)) { flush(); sign = -1; return; }
      if (/^Total de entradas/.test(lt)) { flush(); sign = 1; return; }
      const last = it[it.length - 1];
      const hasVal = last.x > 440 && /^[\d.]+,\d{2}$/.test(last.s);
      const typeItem = it[0].x < 200 ? it[0] : null;
      if (hasVal && typeItem) {
        flush();
        const party = it.slice(1, -1).filter(i => i.x >= 200).map(i => i.s).join(' ');
        cur = { d: date, type: typeItem.s, party, v: num(last.s) * sign };
      } else if (cur) {
        const extra = it.filter(i => i.x >= 200 && !(i.x > 440 && /^[\d.]+,\d{2}$/.test(i.s))).map(i => i.s).join(' ');
        if (extra && cur.party.length < 160) cur.party += ' ' + extra;
      }
    }));
    flush();
    const seen = {};
    tx.forEach(t => {
      t.partyFull = t.party; t.party = cleanParty(t.party);
      t.desc = (t.type + (t.party ? ' · ' + t.party : '')).trim(); t.est = t.party || t.type;
      const b = 'nu|' + t.d + '|' + t.desc + '|' + t.v; seen[b] = (seen[b] || 0) + 1; t.id = 'n' + hash(b + '|' + seen[b]); t.src = 'nu';
    });
    const sIn = tx.filter(t => t.v > 0).reduce((a, t) => a + t.v, 0), sOut = tx.filter(t => t.v < 0).reduce((a, t) => a + t.v, 0);
    const ok = sum.ent !== null && sum.sai !== null ? Math.abs(sIn - Math.abs(sum.ent)) < 0.05 && Math.abs(Math.abs(sOut) - Math.abs(sum.sai)) < 0.05 : null;
    return { kind: 'nuconta', ini, fim, sum, ok, tx };
  }

  /* complemento do BB sem a data e a hora que o banco repete (e sem a agência e a conta da transferência) */
  const semHora = s => s.replace(/^\d{2}\/\d{2}\s+\d{2}:\d{2}\s+/, '').replace(/^\d{3} \d{4} \d{8,14} /, '');

  /* ---------- extrato da conta BB (PDF) ----------
     Dois modelos: o do site (Dt. balancete … Valor R$ · Saldo, com C ou D) e o do app (Dia · Lote · Documento · Histórico · Valor, com (+) ou (-)).
     No do app, o histórico pode vir acima ou abaixo da linha do valor: cada texto vai para o valor mais próximo na altura.
     O resultado tem o mesmo formato e os mesmos textos do OFX, e é conferido: saldo anterior + lançamentos = saldo final. */
  function parseBB(pages) {
    const txt = pages.flat().map(lineText).join('\n');
    if (!/Extrato (de )?conta corrente/i.test(txt) || !/Lan[çc]amentos/i.test(txt) || !/S\s?A\s?L\s?D\s?O/i.test(txt)) return null;
    const site = /Dt\.?\s*(balancete|movimento)/i.test(txt);
    if (!site && !(/Hist[óo]rico/i.test(txt) && /\d,\d{2}\s*\([+-]\)/.test(txt))) return null;
    const iso = s => s.slice(6) + '-' + s.slice(3, 5) + '-' + s.slice(0, 2), r2 = n => Math.round(n * 100) / 100;
    const FIM = /^(Informa[çc][õo]es Adicionais|Lan[çc]amentos Futuros|Saldos? por dia)/i, PAG = /^(Total Aplica|Aplica[çc][õo]es Financeiras|Transa[çc][ãa]o efetuada|Servi[çc]o de Atendimento|SAC\b|Ouvidoria|Para deficientes)/i;
    const RUIDO = /Banco do Brasil$|https?:\/\/|^(Extrato|Cliente|Ag[êe]ncia|Conta|Per[íi]odo|Lan[çc]amentos|Dia\b|Dt\.|balancete|movimento|P[áa]gina|\d+\s*\/\s*\d+$|G\d{10,})/i;
    const RS = /^(\d{2}\/\d{2}\/\d{4})(?:\s+\d{2}\/\d{2}\/\d{4})?(?:\s+\d{4}(?=\s+\d{5}\b))?(?:\s+\d{5})?\s+(?:\d{3}\s+)?(\D.*?)(?:\s+(\d[\d.\-]*))?\s+([\d.]+,\d{2})\s*([CD])(?:\s+[\d.]+,\d{2}\s*[CD])?$/;
    const regs = []; let fim = false, hx = null;
    pages.forEach(lines => {
      if (fim) return;
      const anc = [], soltos = []; let y0 = Infinity;
      const cab = lines.find(l => l.items.some(i => /^Hist[óo]rico$/i.test(i.s)) && l.items.some(i => /^Valor/i.test(i.s)));
      if (cab && !site) { hx = cab.items.find(i => /^Hist[óo]rico$/i.test(i.s)).x - 12; y0 = cab.y; }
      for (const l of lines) {
        const t = lineText(l).replace(/\s+/g, ' ').trim();
        if (l.y >= y0) continue;
        if (FIM.test(t)) { fim = true; break; }
        if (PAG.test(t)) break;
        if (site) {
          const m = t.match(RS);
          if (m) { const a = { y: l.y, d: iso(m[1]), v: num(m[4]) * (m[5] === 'D' ? -1 : 1), txt: [{ y: l.y, s: m[2].trim() }] }; anc.push(a); if (/^S ?A ?L ?D ?O$/i.test(a.txt[0].s)) { fim = true; break; } }
          else if (!RUIDO.test(t)) soltos.push({ y: l.y, s: t });
          continue;
        }
        const m = t.match(/([\d.]+,\d{2})\s*\(([+-])\)$/); let a = null;
        if (m) { a = { y: l.y, d: null, v: num(m[1]) * (m[2] === '-' ? -1 : 1), txt: [] }; anc.push(a); }
        else if (RUIDO.test(t)) continue;
        /* resto da linha: a data e o que estiver na coluna Histórico */
        const resto = m ? t.slice(0, m.index).trim() : t, dm = resto.match(/^(\d{2}\/\d{2}\/\d{4})\b/);
        let h;
        if (hx !== null) h = l.items.filter(i => i.x >= hx && !/^(\d{2}\/\d{2}\/\d{4}|\([+-]\)|[\d.]+,\d{2}(\s*\([+-]\))?)$/.test(i.s)).map(i => i.s).join(' ');
        else h = resto.replace(/^\d{2}\/\d{2}\/\d{4}\s*/, '').replace(/^(\d[\d.]*\s+)*(?=\D|\d{2}\/\d{2} )/, '');
        h = h.replace(/\s+/g, ' ').trim(); if (/^[\d.\- ]+$/.test(h)) h = '';   // só lote e documento
        const o = { y: l.y, s: h, d: dm && dm[1] !== '00/00/0000' ? iso(dm[1]) : null };
        if (a) { if (o.d) a.d = o.d; if (h) a.txt.push(o); } else if (h || o.d) soltos.push(o);
      }
      /* textos soltos: no site, completam o lançamento de cima; no app, vão para o valor mais próximo (empate: o de baixo, se ainda não tem histórico) */
      soltos.forEach(o => {
        const cima = anc.filter(a => a.y > o.y).pop(), baixo = anc.find(a => a.y < o.y);
        let a = cima || null;
        if (!site && baixo) { const dc = cima ? cima.y - o.y : Infinity, db = o.y - baixo.y; a = Math.abs(dc - db) <= 1 ? (o.d || (!baixo.txt.some(z => !/^\d{2}\/\d{2} \d{2}:\d{2}/.test(z.s)) && !/^\d{2}\/\d{2} \d{2}:\d{2}/.test(o.s)) ? baixo : cima) : dc < db ? cima : baixo; }
        if (!a && site && regs.length) a = regs[regs.length - 1];   // complemento que passou para a página seguinte
        if (!a || (Math.abs(a.y - o.y) > 34 && anc.includes(a))) return;
        if (o.d && !a.d) a.d = o.d;
        if (o.s) a.txt.push(o);
      });
      anc.forEach(a => a.txt.sort((p, q) => q.y - p.y));
      regs.push(...anc);
    });
    let ini = null, fin = null, finD = null, ult = null; const tx = [], seen = {};
    for (const a of regs) {
      const type = (a.txt[0] || { s: '' }).s, rot = type.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toUpperCase();
      if (/^SALDOANTERIOR/.test(rot)) { if (ini === null) { ini = a.v; ult = a.d; } continue; }
      if (rot === 'SALDO') { fin = a.v; finD = a.d; break; }
      if (/^SALDO/.test(rot)) continue;
      const d = a.d || ult; if (!d) continue; ult = d;
      const memoC = semHora(a.txt.slice(1).map(x => x.s).join(' ')), desc = [type, memoC].filter(Boolean).join(' · ');
      const b = 'bb|' + d + '|' + desc + '|' + a.v; seen[b] = (seen[b] || 0) + 1;
      tx.push({ d, v: a.v, type, party: memoC, desc, est: memoC || type, id: 'b' + hash(b + '|' + seen[b]), src: 'bb' });
    }
    if (!tx.length && fin === null) throw new Error('extrato do BB reconhecido, mas em um modelo que o app ainda não lê');
    /* período: o do cabeçalho ou, sem ele, do primeiro lançamento ao último saldo */
    const ds = tx.map(t => t.d).concat(finD || []).sort(), T = txt.replace(/\s+/g, ' ');
    let start = ds[0], end = ds[ds.length - 1], m;
    if ((m = T.match(/Per[íi]odo(?: do extrato)?:? ?(\d{2}\/\d{2}\/\d{4}) ?(?:a|at[ée]) ?(\d{2}\/\d{2}\/\d{4})/i))) { start = iso(m[1]); end = iso(m[2]); }
    else if ((m = T.match(/Per[íi]odo(?: do extrato)?:? ?(\d{2})(?:\/(\d{2}))? (?:a|at[ée]) (\d{2})\/(\d{2})\/(\d{4})/i))) { start = m[5] + '-' + (m[2] || m[4]) + '-' + m[1]; end = m[5] + '-' + m[4] + '-' + m[3]; if (start > end) start = (+m[5] - 1) + start.slice(4); }
    else if ((m = T.match(/Per[íi]odo do extrato:? ?(\d{2}) ?\/ ?(\d{4})\b/i))) { start = m[2] + '-' + m[1] + '-01'; end = m[2] + '-' + m[1] + '-' + pad(new Date(+m[2], +m[1], 0).getDate()); }
    if (ds.length) { if (ds[0] < start) start = ds[0]; if (ds[ds.length - 1] > end) end = ds[ds.length - 1]; }
    const dif = ini !== null && fin !== null ? r2(ini + tx.reduce((s, t) => s + t.v, 0) - fin) : null;
    return { kind: 'ofx', bank: 'bb', fmt: 'pdf', start, end, bal: fin, balDate: finD || end, dif, ok: dif === null ? null : Math.abs(dif) < 0.01, tx };
  }

  /* ---------- OFX (BB e Nubank) ---------- */
  function parseOFX(text) {
    if (!/<OFX>/i.test(text)) return null;
    const tag = (s, t) => { const m = s.match(new RegExp('<' + t + '>([^<\\r\\n]*)', 'i')); return m ? m[1].trim() : ''; };
    const org = tag(text, 'ORG'), bankid = tag(text, 'BANKID');
    const bank = /brasil/i.test(org) || bankid === '001' || bankid === '1' ? 'bb' : /nu /i.test(org) || /nubank|nu pagamentos/i.test(text) || bankid === '0260' || bankid === '260' ? 'nu' : 'bb';
    const d8 = s => s ? s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) : '';
    const tx = [], seen = {};
    const items = text.split(/<STMTTRN>/i).slice(1).map(chunk => {
      chunk = chunk.split(/<\/STMTTRN>/i)[0];
      return { v: parseFloat(tag(chunk, 'TRNAMT').replace(',', '.')), d: d8(tag(chunk, 'DTPOSTED')), name: tag(chunk, 'NAME'), memo: tag(chunk, 'MEMO'), fitid: tag(chunk, 'FITID') };
    }).filter(x => isFinite(x.v));
    const balAmt = parseFloat((tag(text, 'BALAMT') || '').replace(',', '.'));
    /* fatura do cartão Nubank em OFX: compras negativas, pagamento recebido positivo */
    if (/<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(text)) {
      const end = d8(tag(text, 'DTEND')); if (!end) return null;
      const due = new Date(end + 'T12:00:00'); due.setDate(due.getDate() + 7);
      const key = due.getFullYear() + '-' + pad(due.getMonth() + 1);
      items.forEach(x => {
        const desc = (x.memo || x.name).trim(); if (/^Pagamento recebido/i.test(desc)) return;
        const v = Math.round(-x.v * 100) / 100, b = key + '|' + x.d + '|' + desc + '|' + v; seen[b] = (seen[b] || 0) + 1;
        const pm = desc.match(/ - Parcela (\d+)\/(\d+)$/);
        tx.push({ d: x.d, desc, v, id: 'c' + hash(b + '|' + seen[b]), src: 'card', fat: key, parc: pm ? pm[1] + '/' + pm[2] : '', est: desc.replace(/ - Parcela \d+\/\d+$/, '') });
      });
      const total = isFinite(balAmt) ? Math.round(-balAmt * 100) / 100 : null, sum = Math.round(tx.reduce((a, t) => a + t.v, 0) * 100) / 100;
      return { kind: 'fatura', key, total, sum, ok: total === null || Math.abs(total - sum) < 0.05, tx, fmt: 'ofx' };
    }
    /* conta Nubank em OFX: mesmo formato do extrato em PDF (tipo · contraparte) */
    if (bank === 'nu') {
      items.forEach(x => {
        const memo = x.memo || x.name, i = memo.indexOf(' - '), type = (i > 0 ? memo.slice(0, i) : memo).trim(), partyFull = i > 0 ? memo.slice(i + 3).trim() : '', party = cleanParty(partyFull);
        const desc = party ? type + ' · ' + party : type, v = x.v, b = 'nu|' + x.d + '|' + desc + '|' + v; seen[b] = (seen[b] || 0) + 1;
        tx.push({ d: x.d, type, party, partyFull, v, desc, est: party || type, id: 'n' + hash(b + '|' + seen[b]), src: 'nu' });
      });
      const rm = text.match(/<NAME>RENDIMENTO LIQUIDO<\/NAME>[\s\S]*?<VALUE>([^<\r\n]+)/i), rend = rm ? parseFloat(rm[1].replace(',', '.')) : 0;
      const ent = tx.filter(t => t.v > 0).reduce((a, t) => a + t.v, 0), sai = -tx.filter(t => t.v < 0).reduce((a, t) => a + t.v, 0);
      const fim = isFinite(balAmt) ? balAmt : null, r2 = n => Math.round(n * 100) / 100;
      return { kind: 'nuconta', ini: d8(tag(text, 'DTSTART')), fim: d8(tag(text, 'DTEND')), sum: { ini: fim !== null ? r2(fim - ent + sai - rend) : null, rend: r2(rend), ent: r2(ent), sai: r2(sai), fim }, ok: fim !== null, tx, fmt: 'ofx' };
    }
    text.split(/<STMTTRN>/i).slice(1).forEach(chunk => {
      chunk = chunk.split(/<\/STMTTRN>/i)[0];
      const v = parseFloat(tag(chunk, 'TRNAMT').replace(',', '.')); if (!isFinite(v)) return;
      const d = d8(tag(chunk, 'DTPOSTED')), name = tag(chunk, 'NAME'), memo = tag(chunk, 'MEMO'), fitid = tag(chunk, 'FITID');
      const memoC = semHora(memo);
      const desc = [name, memoC].filter(Boolean).join(' · ');
      const b = bank + '|' + d + '|' + desc + '|' + v; seen[b] = (seen[b] || 0) + 1;
      tx.push({ d, v, type: name, party: memoC, desc, est: memoC || name, fitid, id: (bank === 'bb' ? 'b' : 'n') + hash(b + '|' + seen[b]), src: bank });
    });
    const bal = parseFloat((tag(text, 'BALAMT') || '').replace(',', '.'));
    const balDate = d8(tag(text, 'DTASOF')) || d8(tag(text, 'DTEND'));
    return { kind: 'ofx', bank, start: d8(tag(text, 'DTSTART')), end: d8(tag(text, 'DTEND')), bal: isFinite(bal) ? bal : null, balDate, tx };
  }

  /* ---------- tabela de investimentos (PDF) ----------
     Uma ou mais tabelas lado a lado, cada uma com título, meses (em português ou inglês, com o ano) e as colunas Saldo e Entradas / Saídas.
     Página sem título: continua a tabela que estava na mesma posição na página anterior. */
  const MES3 = { jan:1, feb:2, fev:2, mar:3, apr:4, abr:4, may:5, mai:5, jun:6, jul:7, aug:8, ago:8, sep:9, set:9, oct:10, out:10, nov:11, dec:12, dez:12 };
  const nomeInv = s => { const t = s.replace(/\s+/g, ' ').trim(), nu = /nuban/i.test(t); return nu && /caixinha/i.test(t) ? 'Caixinhas (Nubank)' : nu && /renda\s*fixa/i.test(t) ? 'Investimento Renda Fixa (Nubank)' : t; };
  function parseInvest(pages) {
    const series = [];
    pages.forEach(lines => {
      const its = lines.flatMap(l => l.items.map(i => Object.assign({ y: l.y }, i))), meses = [];
      lines.forEach(l => l.items.forEach((i, n) => {
        const q = l.items[n + 1], t = /\d{4}$/.test(i.s) || !q ? i.s : i.s + ' ' + q.s, r = t.match(/^([a-zç]{3,})\.?(?:\s+de\s+|[\s/]+)(20\d{2})$/i), mm = r && MES3[r[1].slice(0, 3).toLowerCase()];
        if (mm) meses.push({ y: l.y, x: i.x, fim: t === i.s ? i.x + i.w : q.x + q.w, k: r[2] + '-' + pad(mm) });
      }));
      if (meses.length < 2) return;
      const blocos = [];
      meses.slice().sort((a, b) => a.fim - b.fim).forEach(z => { const b = blocos.find(c => Math.abs(c.fim - z.fim) < 25); if (b) { b.l.push(z); b.x = Math.min(b.x, z.x); } else blocos.push({ fim: z.fim, x: z.x, l: [z] }); });
      const topo = Math.max(...meses.map(z => z.y)), lim = b => { const n = blocos[blocos.indexOf(b) + 1]; return n ? n.x : Infinity; };
      const cab = blocos.map(b => { const c = its.filter(i => i.y > topo && i.x > b.fim && i.x < lim(b)); return { s: c.find(i => /^saldo$/i.test(i.s)), e: c.find(i => /^entradas/i.test(i.s)) }; });
      if (!cab.every(c => c.s && c.e)) return;
      blocos.forEach((b, n) => {
        const { s, e } = cab[n], yc = Math.max(s.y, e.y), esq = n ? (blocos[n - 1].dir + b.x) / 2 : -Infinity, cs = s.x + s.w / 2, ce = Math.max(e.x + e.w / 2, cs + (s.x - b.fim) + s.w);
        b.dir = Math.max(e.x + e.w, ...its.filter(i => i.y < yc && i.x > b.fim && i.x < lim(b)).map(i => i.x + i.w));
        const prox = blocos[n + 1], fimT = prox ? (b.dir + prox.x) / 2 : Infinity;
        const tit = its.filter(i => i.y > yc + 4 && i.x >= esq && i.x < fimT && !/^entradas|^sa[ií]das|^[/]$/i.test(i.s)).sort((p, q) => Math.abs(p.y - q.y) > 3 ? q.y - p.y : p.x - q.x).map(i => i.s).join(' ');
        let sr = series.find(z => z.pos === n); if (tit || !sr) { sr = { pos: n, nome: nomeInv(tit || 'Investimento ' + (n + 1)), m: {} }; series.forEach(z => { if (z.pos === n) z.pos = -1; }); series.push(sr); }
        b.l.forEach(z => {
          const li = its.filter(i => i.x > z.fim && i.x < lim(b) && Math.abs(i.y - z.y) <= 8 && !b.l.some(o => Math.abs(o.y - i.y) < Math.abs(z.y - i.y))).sort((p, q) => p.x - q.x), o = {};
          li.forEach((i, j) => {
            if (!/^[−-]?(R\$)?\s?[−-]?\s?[\d.]+,\d{2}$/.test(i.s)) return;
            const a = li[j - 1], rs = a && /^[−-]?\s?R\$\s?[−-]?$/.test(a.s) ? a : null, x0 = rs ? rs.x : i.x, v = Math.abs(num(i.s)) * (/[−-]/.test(i.s + (rs ? rs.s : '')) ? -1 : 1), c = (x0 + i.x + i.w) / 2;
            o[Math.abs(c - cs) <= Math.abs(c - ce) ? 'fim' : 'ap'] = v;
          });
          if (o.fim === undefined && o.ap < 0) o.fim = 0;
          if (o.fim !== undefined) sr.m[z.k] = o;
        });
      });
    });
    const l = series.filter(z => Object.keys(z.m).length).map(z => ({ nome: z.nome, m: z.m }));
    return l.length ? { kind: 'inv', series: l, tx: [], ok: true } : null;
  }

  /* ---------- entrada principal: lista de arquivos (aceita .zip) ---------- */
  async function readFiles(files, libs) {
    const out = [], errs = [];
    const handle = async (name, getBuf) => {
      const low = name.toLowerCase();
      if (/(^|\/)(__macosx|\.ds_store)|\/\._/.test(low) || /(^|\/)\._/.test(name)) return;
      try {
        if (low.endsWith('.zip')) {
          const zip = await libs.JSZip.loadAsync(await getBuf());
          for (const n of Object.keys(zip.files)) { const f = zip.files[n]; if (!f.dir) await handle(n, () => f.async('uint8array')); }
        } else if (/\.ofx(-\d+)?$/.test(low)) {
          const buf = await getBuf(); let text;
          try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('windows-1252').decode(buf); }
          const r = parseOFX(text); if (r) out.push(Object.assign(r, { file: name })); else errs.push(name + ': formato não reconhecido');
        } else if (low.endsWith('.pdf')) {
          const pages = await pdfPages(await getBuf(), libs.pdfjs);
          const r = parseFatura(pages) || parseNuConta(pages) || parseBB(pages) || parseInvest(pages);
          if (r) out.push(Object.assign(r, { file: name })); else errs.push(name + ': não parece fatura do Nubank, extrato do Nubank ou do BB nem tabela de investimentos');
        }
      } catch (e) { errs.push(name + ': ' + (e && e.message || e)); }
    };
    for (const f of files) await handle(f.name, async () => new Uint8Array(await f.arrayBuffer()));
    return { docs: out, errs };
  }

  root.FinImport = { readFiles, parseFatura, parseNuConta, parseBB, parseInvest, parseOFX, pdfPages, hash };
})(typeof window !== 'undefined' ? window : globalThis);
