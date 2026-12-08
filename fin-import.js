/* Rafael Alves · Finanças — leitura de arquivos dos bancos.
   Lê, no próprio navegador, faturas do cartão Nubank (PDF), extratos da conta Nubank (PDF ou OFX),
   extratos do BB (OFX) e arquivos .zip com esses documentos. Nada é enviado a servidores. */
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
      const memoC = memo.replace(/^\d{2}\/\d{2}\s+\d{2}:\d{2}\s+/, '').replace(/^\d{3} \d{4} \d{8,14} /, '');
      const desc = [name, memoC].filter(Boolean).join(' · ');
      const b = bank + '|' + d + '|' + desc + '|' + v; seen[b] = (seen[b] || 0) + 1;
      tx.push({ d, v, type: name, party: memoC, desc, est: memoC || name, fitid, id: (bank === 'bb' ? 'b' : 'n') + hash(b + '|' + seen[b]), src: bank });
    });
    const bal = parseFloat((tag(text, 'BALAMT') || '').replace(',', '.'));
    const balDate = d8(tag(text, 'DTASOF')) || d8(tag(text, 'DTEND'));
    return { kind: 'ofx', bank, start: d8(tag(text, 'DTSTART')), end: d8(tag(text, 'DTEND')), bal: isFinite(bal) ? bal : null, balDate, tx };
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
          const r = parseFatura(pages) || parseNuConta(pages);
          if (r) out.push(Object.assign(r, { file: name })); else errs.push(name + ': não parece fatura nem extrato do Nubank');
        }
      } catch (e) { errs.push(name + ': ' + (e && e.message || e)); }
    };
    for (const f of files) await handle(f.name, async () => new Uint8Array(await f.arrayBuffer()));
    return { docs: out, errs };
  }

  root.FinImport = { readFiles, parseFatura, parseNuConta, parseOFX, pdfPages, hash };
})(typeof window !== 'undefined' ? window : globalThis);
