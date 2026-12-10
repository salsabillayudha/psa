/* Excel -> rows -> docx (Surat Permohonan, Pernyataan Tidak Gugatan, Pernyataan Kekhilafan) */
var DocGen = (function () {
  const D = () => (typeof docx !== 'undefined' ? docx : require('docx'));

  // ---------- kolom template ----------
  const COLS = [
    ['no', 'No'],
    ['nama', 'Nama Penandatangan'], ['npwp', 'NPWP/NIK Penandatangan'], ['jabatan', 'Jabatan (Wakil/Kuasa)'],
    ['alamat', 'Alamat Penandatangan'], ['telp', 'Nomor Telepon'], ['selaku', 'Bertindak Selaku'],
    ['wpNama', 'Nama Wajib Pajak'], ['wpNpwp', 'NPWP Wajib Pajak'], ['wpAlamat', 'Alamat Wajib Pajak'],
    ['noSurat', 'Nomor Surat Permohonan'], ['tempat', 'Tempat Surat'], ['tglSurat', 'Tanggal Surat'],
    ['kpp', 'Nama KPP'], ['kppAlamat', 'Alamat KPP'],
    ['jenis', 'Jenis Ketetapan'], ['nomor', 'Nomor SKP/STP'], ['tglTerbit', 'Tanggal SKP/STP'],
    ['jenisPajak', 'Jenis Pajak'], ['masa', 'Masa/Tahun Pajak'], ['pasal', 'Sanksi Karena'],
    ['sanksi', 'Sanksi Belum Dibayar (Rp)'], ['pokok', 'Pokok Pajak/PBB Terutang (Rp)'],
    ['tglUtama', 'Tgl Lapor SPT / Lunas Pokok'], ['tglSebagian', 'Tgl Bayar 10%/25% Sanksi'],
    ['statusSPT', 'Status SPT'], ['keberatan', 'Status Keberatan'], ['pps', 'Terkait PPS'], ['asal', 'Asal STP'],
    ['gugatan', 'Upaya Hukum'], ['pctManual', 'Persentase Diajukan (%)'],
    ['nop', 'NOP'], ['nopAlamat', 'Alamat Objek Pajak'],
    ['alasan', 'Alasan Permohonan'], ['uraian', 'Uraian Sanksi (Pernyataan Kekhilafan)'], ['lampiran', 'Lampiran Tambahan']
  ];
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const HEAD = { dasarsanksi: 'pasal', tglsptdisampaikanpokokdilunasi: 'tglUtama' }; COLS.forEach(([k, h]) => HEAD[norm(h)] = k);

  function pasalOptions() { const P = PSA.PASAL; return Object.keys(P).filter(k => k !== 'other').map(k => P[k].t + ' (' + P[k].s + ')'); }

  // ---------- parsing nilai ----------
  const BLN = ['januari','februari','maret','april','mei','juni','juli','agustus','september','oktober','november','desember'];
  function toDate(v, XLSX) {
    if (v == null || v === '') return '';
    const p2 = n => String(n).padStart(2, '0');
    if (typeof v === 'number' && XLSX) { const o = XLSX.SSF.parse_date_code(v); return o ? o.y + '-' + p2(o.m) + '-' + p2(o.d) : ''; }
    if (v instanceof Date) return v.getFullYear() + '-' + p2(v.getMonth() + 1) + '-' + p2(v.getDate());
    const s = String(v).trim().toLowerCase();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]);
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/); if (m) return m[3] + '-' + p2(m[2]) + '-' + p2(m[1]);
    m = s.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/); if (m) { const i = BLN.findIndex(b => b.startsWith(m[2].slice(0, 3))); if (i >= 0) return m[3] + '-' + p2(i + 1) + '-' + p2(m[1]); }
    return 'INVALID:' + v;
  }
  function toNum(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v;
    let s = String(v).replace(/rp/i, '').replace(/\s/g, '');
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/[.,]/g, '');
    const n = Number(s); return isNaN(n) ? NaN : n;
  }
  const txt = v => v == null ? '' : (typeof v === 'number' ? String(v) : String(v).trim());
  function mapJenis(v) { const n = norm(v); return { stp: 'STP', skpkb: 'SKPKB', skpkbt: 'SKPKBT', skppbb: 'SKP_PBB', stppbb: 'STP_PBB' }[n] || ''; }
  function mapPasal(v) {
    const n = norm(v); if (!n) return '';
    if (PSA.PASAL[v]) return v;
    let best = '', len = 0;
    for (const k in PSA.PASAL) { const s = norm(PSA.PASAL[k].s); if (k !== 'other' && s && n.includes(s) && s.length > len) { best = k; len = s.length; } }
    if (!best) for (const k in PSA.PASAL) { const t = norm(PSA.PASAL[k].t); if (t && n.startsWith(t)) best = k; }
    return best || 'other';
  }
  function mapKeb(v) { const n = norm(v); if (!n || n.startsWith('tidakdiajukan')) return 'tidak'; if (n.includes('dicabut')) return 'dicabut'; if (n.includes('tidakdipertimbangkan')) return 'tdk_dipertimbangkan'; return 'diajukan'; }
  function mapGug(v) { const n = norm(v); if (!n || n.startsWith('tidak')) return 'tidak'; if (n.includes('dicabut')) return 'dicabut'; return 'ada'; }
  function mapSelaku(v) { const n = norm(v); return n.startsWith('wakil') ? 'Wakil' : n.startsWith('kuasa') ? 'Kuasa' : 'Wajib Pajak'; }
  function mapAsal(v) { const n = norm(v); return n.startsWith('pemeriksaan') || n.startsWith('periksa') ? 'periksa' : n.startsWith('pengawasan') ? 'awas' : ''; }
  function mapSPT(v) { const n = norm(v); return !n ? '' : n.startsWith('kurang') || n === 'kb' ? 'KB' : n.startsWith('nihil') ? 'N' : 'LB'; }

  function parseWorkbook(wb, XLSX) {
    const name = wb.SheetNames.find(n => norm(n) === 'isidata') || wb.SheetNames[0];
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '' });
    const hi = aoa.findIndex(r => r.some(c => HEAD[norm(c)] === 'nomor'));
    if (hi < 0) throw new Error('Kolom "Nomor SKP/STP" tidak ditemukan. Pakai template dari halaman ini.');
    const idx = {}; aoa[hi].forEach((c, i) => { const k = HEAD[norm(c)]; if (k && !(k in idx)) idx[k] = i; });
    const rows = [];
    for (let r = hi + 1; r < aoa.length; r++) {
      const a = aoa[r], g = k => idx[k] == null ? '' : a[idx[k]];
      if (!txt(g('nomor'))) continue;
      if (/^contoh|^isi |petunjuk/i.test(txt(g('no')))) continue;
      rows.push(normalizeRow({
        excelRow: r + 1,
        nama: txt(g('nama')), npwp: txt(g('npwp')), jabatan: txt(g('jabatan')), alamat: txt(g('alamat')), telp: txt(g('telp')),
        selaku: mapSelaku(g('selaku')), wpNama: txt(g('wpNama')), wpNpwp: txt(g('wpNpwp')), wpAlamat: txt(g('wpAlamat')),
        noSurat: txt(g('noSurat')), tempat: txt(g('tempat')), tglSurat: toDate(g('tglSurat'), XLSX), kpp: txt(g('kpp')), kppAlamat: txt(g('kppAlamat')),
        jenis: mapJenis(g('jenis')), nomor: txt(g('nomor')), tglTerbit: toDate(g('tglTerbit'), XLSX), jenisPajak: txt(g('jenisPajak')), masa: txt(g('masa')),
        pasal: mapPasal(txt(g('pasal'))), sanksi: toNum(g('sanksi')), pokok: toNum(g('pokok')),
        tglUtama: toDate(g('tglUtama'), XLSX), tglSebagian: toDate(g('tglSebagian'), XLSX), statusSPT: mapSPT(g('statusSPT')),
        keberatan: mapKeb(g('keberatan')), asal: mapAsal(g('asal')), pps: norm(g('pps')) === 'ya', gugatan: mapGug(g('gugatan')), pctManual: toNum(g('pctManual')),
        nop: txt(g('nop')), nopAlamat: txt(g('nopAlamat')), alasan: txt(g('alasan')), uraian: txt(g('uraian')), lampiran: txt(g('lampiran'))
      }));
    }
    return rows;
  }

  function normalizeRow(row) {
    const err = [], warn = [];
    const pn = PSA.parseNomor(row.nomor);
    if (pn.ok) { if (!row.jenis && pn.jenis) row.jenis = pn.jenis; if (!row.jenisPajak && pn.jenisPajak) row.jenisPajak = pn.jenisPajak; }
    for (const k of ['tglSurat', 'tglTerbit', 'tglUtama', 'tglSebagian']) if (String(row[k]).startsWith('INVALID:')) { err.push('Format tanggal tidak terbaca: ' + row[k].slice(8)); row[k] = ''; }
    if (!row.nama) err.push('Nama penandatangan kosong');
    if (!row.npwp) err.push('NPWP penandatangan kosong');
    if (row.selaku !== 'Wajib Pajak' && !row.wpNama) err.push('Nama Wajib Pajak wajib diisi jika bertindak sebagai ' + row.selaku);
    if (!row.jenis) err.push('Jenis ketetapan kosong');
    if (!row.tglTerbit) err.push('Tanggal SKP/STP kosong');
    if (!row.pasal) err.push('Dasar sanksi kosong');
    if (row.sanksi == null || isNaN(row.sanksi)) err.push('Sanksi belum dibayar (Rp) kosong/tidak valid');
    if (!row.kpp) warn.push('Nama KPP kosong');
    if (!row.tglSurat) warn.push('Tanggal surat kosong — pakai tanggal hari ini');
    if (row.gugatan === 'ada') err.push('Upaya hukum masih berjalan — harus dicabut dulu');
    if ((row.jenis === 'SKP_PBB' || row.jenis === 'STP_PBB') && !row.nop) warn.push('NOP kosong (wajib untuk PBB)');
    if (row.pasal && row.pasal !== 'other' && row.jenis && !PSA.PASAL[row.pasal].j.includes(row.jenis)) warn.push('Dasar sanksi tidak lazim untuk ' + PSA.JENIS_SHORT[row.jenis]);
    row.calc = (row.jenis && row.tglTerbit && row.pasal) ? PSA.compute(row) : null;
    if (row.pctManual != null && !isNaN(row.pctManual)) row.pct = row.pctManual;
    else if (row.calc && row.calc.status !== 'need') row.pct = row.calc.pct;
    else { row.pct = null; if (row.calc && row.calc.need.length) err.push('Lengkapi: ' + row.calc.need.map(n => ({ tglUtama: row.calc.uLabel || 'tanggal SPT/pelunasan pokok', tglSebagian: 'tanggal bayar 10%/25% sanksi' }[n] || n)).join(', ')); }
    if (row.calc && ['no', 'late', 'early'].includes(row.calc.status) && row.pctManual == null) err.push(row.calc.reason);
    if (row.calc && row.calc.alt && row.pctManual == null) warn.push('Kalau STP ini hasil pemeriksaan, potongannya bisa ' + row.calc.alt.pct + '%: isi kolom Asal STP.');
    if (row.pct === 0 && !err.length) err.push('Persentase 0% — tidak memenuhi kebijakan');
    if (row.calc && row.calc.ev && row.tglSurat && row.calc.ev > row.tglSurat) warn.push('Tanggal pembayaran/SPT setelah tanggal surat. Syarat harus sudah terpenuhi saat permohonan diajukan.');
    row.err = err; row.warn = warn;
    return row;
  }

  // ---------- teks ----------
  const TB = ['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas','dua belas'];
  function isPBB(row) { return row.jenis === 'SKP_PBB' || row.jenis === 'STP_PBB'; }
  function amounts(row) {
    const S = row.sanksi || 0, pct = row.pct || 0;
    return { S, pct, kurang: Math.round(S * pct) / 100, menurut: S - Math.round(S * pct) / 100 };
  }
  function jenisAju(row) { return isPBB(row) ? 'pengurangan denda administratif Pajak Bumi dan Bangunan' : row.pct === 100 ? 'penghapusan sanksi administratif' : 'pengurangan sanksi administratif'; }
  function namaKetetapan(row) { return PSA.JENIS[row.jenis] + (row.jenisPajak && !isPBB(row) ? ' ' + row.jenisPajak : ''); }
  function uraian(row) {
    if (row.uraian) return row.uraian;
    const p = PSA.PASAL[row.pasal] || {}, a = amounts(row);
    return [p.u || 'Sanksi administratif', row.jenisPajak && !isPBB(row) ? row.jenisPajak : '', row.masa].filter(Boolean).join(' ') +
      ' yang mengakibatkan timbulnya sanksi administratif berdasarkan ' + (p.s || '') + ' sebesar ' + PSA.rp(a.S) +
      ' sebagaimana tercantum dalam ' + PSA.JENIS_SHORT[row.jenis] + ' Nomor ' + row.nomor;
  }
  function aksi(row) {
    const c = row.calc; if (!c || !c.ev || row.pctManual != null) return '';
    const t = c.tiers[c.idx]; if (!t) return '';
    if (c.track === 'PART_OLD' || c.track === 'PART_NEW') return 'Wajib Pajak telah membayar ' + t.bayar + '% dari sanksi administratif tersebut sebesar ' + PSA.rp(Math.round((row.sanksi || 0) * t.bayar) / 100) + ' pada tanggal ' + PSA.tgl(c.ev) + '. ';
    if (row.pasal === 'p7') return 'Wajib Pajak telah menyampaikan Surat Pemberitahuan pada tanggal ' + PSA.tgl(c.ev) + '. ';
    if (row.pasal === 'p8') return 'Wajib Pajak telah menyampaikan pembetulan Surat Pemberitahuan dan melunasi kekurangan pembayarannya pada tanggal ' + PSA.tgl(c.ev) + '. ';
    if (row.pasal === 'p9') return 'Wajib Pajak telah menyampaikan Surat Pemberitahuan dan menyetor pajak terutangnya pada tanggal ' + PSA.tgl(c.ev) + '. ';
    return 'Wajib Pajak telah melunasi ' + c.objPokok.replace(/ \(.*\)/, '') + (row.pokok ? ' sebesar ' + PSA.rp(row.pokok) : '') + ' pada tanggal ' + PSA.tgl(c.ev) + '. ';
  }
  function alasan(row) {
    if (row.alasan) return row.alasan;
    const verb = isPBB(row) ? 'pengurangan denda administratif' : (row.pct === 100 ? 'penghapusan' : 'pengurangan') + ' sanksi administratif';
    return 'Sanksi administratif tersebut timbul karena kekhilafan atau bukan karena kesalahan Wajib Pajak. ' + aksi(row) +
      'Dengan demikian Wajib Pajak memenuhi persyaratan ' + verb + ' sebesar ' + row.pct + '% sebagaimana diatur dalam Keputusan Direktur Jenderal Pajak Nomor KEP-239/PJ/2026 tentang Kebijakan Perpajakan sehubungan dengan Pengurangan atau Penghapusan Sanksi Administratif. ' +
      (row.gugatan === 'dicabut' ? 'Gugatan dan/atau upaya hukum lainnya yang pernah diajukan telah dicabut.' : 'Wajib Pajak tidak mengajukan gugatan dan/atau upaya hukum lainnya atas ketetapan tersebut.');
  }
  function lampiranList(row) {
    const L = [];
    L.push(row.gugatan === 'dicabut' ? ['Surat permohonan pencabutan gugatan dan/atau upaya hukum lainnya', '1 set'] : ['Surat Pernyataan Tidak Mengajukan Gugatan dan/atau Upaya Hukum Lainnya', '1 lembar']);
    L.push(['Surat Pernyataan Sanksi Administratif Timbul karena Kekhilafan atau Bukan karena Kesalahan', '1 lembar']);
    L.push(['Fotokopi ' + PSA.JENIS_SHORT[row.jenis] + ' Nomor ' + row.nomor, '1 set']);
    const c = row.calc;
    if (c && c.track) {
      if (c.track.startsWith('PART')) L.push(['Bukti pembayaran sebagian sanksi administratif', '1 set']);
      else if (row.pasal === 'p7') L.push(['Bukti penerimaan Surat Pemberitahuan', '1 set']);
      else if (row.pasal === 'p8' || row.pasal === 'p9') L.push(['Bukti penerimaan Surat Pemberitahuan dan bukti setor', '1 set']);
      else L.push(['Bukti pelunasan ' + c.objPokok.replace(/ \(.*\)/, ''), '1 set']);
    }
    if (row.selaku === 'Kuasa') L.push(['Surat Kuasa Khusus', '1 set']);
    if (row.lampiran) row.lampiran.split(/;|\n/).map(s => s.trim()).filter(Boolean).forEach(s => L.push([s, '1 set']));
    return L;
  }

  // ---------- docx ----------
  const FONT = 'Arial', SZ = 22, W = 8787; // A4, margin kiri 3 cm, kanan 2,5 cm
  function P(text, o) {
    const d = D(); o = o || {};
    const runs = (Array.isArray(text) ? text : [text]).map(t => typeof t === 'string' ? new d.TextRun({ text: t, font: FONT, size: SZ, bold: o.bold }) : new d.TextRun(Object.assign({ font: FONT, size: SZ }, t)));
    return new d.Paragraph({ children: runs, alignment: o.align, spacing: { after: o.after == null ? 60 : o.after, before: o.before || 0, line: o.line || 264 },
      indent: o.indent, tabStops: o.tabs, keepNext: o.keepNext, pageBreakBefore: o.pageBreak });
  }
  function kv(label, value, base) { // "label : value" dengan hanging indent
    const d = D(); base = base || 0; const c1 = base + 2100, c2 = c1 + 250;
    return P(label + '\t:\t' + (value || '-'), { tabs: [{ type: d.TabStopType.LEFT, position: c1 }, { type: d.TabStopType.LEFT, position: c2 }], indent: { left: c2, hanging: c2 - base }, after: 20 });
  }
  const box = on => on ? '\u2612' : '\u2610';
  function identitas(row, withPBB) {
    const out = [
      kv('Nama', row.nama), kv('NPWP', row.npwp), kv('Jabatan', row.selaku === 'Wajib Pajak' && !row.jabatan ? '-' : row.jabatan),
      kv('Alamat', row.alamat), kv('Nomor Telepon', row.telp),
      kv('Bertindak selaku', box(row.selaku === 'Wajib Pajak') + ' Wajib Pajak     ' + box(row.selaku === 'Wakil') + ' Wakil     ' + box(row.selaku === 'Kuasa') + ' Kuasa'),
      P('dari Wajib Pajak', { indent: { left: 2350 }, after: 20 }),
      kv('Nama', row.selaku === 'Wajib Pajak' ? '-' : row.wpNama, 2350), kv('NPWP', row.selaku === 'Wajib Pajak' ? '-' : row.wpNpwp, 2350),
      kv('Alamat', row.selaku === 'Wajib Pajak' ? '-' : row.wpAlamat, 2350)
    ];
    if (withPBB) out.push(P('atas objek pajak:', { indent: { left: 2350 }, after: 20, before: 60 }), kv('NOP', row.nop, 2350), kv('Alamat', row.nopAlamat, 2350));
    return out;
  }
  function signerLabel(row) { return row.selaku === 'Wajib Pajak' ? 'Wajib Pajak' : row.selaku + ' Wajib Pajak'; }
  function signature(row, opts) {
    const d = D(), nb = { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, NB = { top: nb, bottom: nb, left: nb, right: nb, insideHorizontal: nb, insideVertical: nb };
    const right = [];
    if (opts.dated) right.push(P((row.tempat || '…………') + ', ' + PSA.tgl(row.tglSurat), { after: 20 }));
    if (opts.lead) right.push(P(opts.lead, { after: 20 }));
    right.push(P(signerLabel(row), { after: 120 }));
    if (opts.meterai) {
      right.push(new d.Table({ width: { size: 1500, type: d.WidthType.DXA }, columnWidths: [1500],
        rows: [new d.TableRow({ height: { value: 900, rule: d.HeightRule.ATLEAST }, children: [new d.TableCell({ verticalAlign: d.VerticalAlign.CENTER,
          borders: { top: { style: d.BorderStyle.DASHED, size: 4, color: '808080' }, bottom: { style: d.BorderStyle.DASHED, size: 4, color: '808080' }, left: { style: d.BorderStyle.DASHED, size: 4, color: '808080' }, right: { style: d.BorderStyle.DASHED, size: 4, color: '808080' } },
          children: [P([{ text: 'Meterai', size: 16, color: '808080' }], { align: d.AlignmentType.CENTER, after: 0 }), P([{ text: 'Rp10.000', size: 16, color: '808080' }], { align: d.AlignmentType.CENTER, after: 0 })] })] })] }));
      right.push(P('', { after: 120 }));
    } else right.push(P('', { after: 600 }));
    right.push(P([{ text: row.nama || '……………………………', bold: true, underline: {} }], { after: 0 }));
    return new d.Table({ width: { size: W, type: d.WidthType.DXA }, columnWidths: [4600, W - 4600], borders: NB,
      rows: [new d.TableRow({ cantSplit: true, children: [new d.TableCell({ borders: NB, width: { size: 4600, type: d.WidthType.DXA }, children: [P('')] }),
        new d.TableCell({ borders: NB, width: { size: W - 4600, type: d.WidthType.DXA }, children: right })] })] });
  }
  function grid(head, rows, widths) {
    const d = D(), b = { style: d.BorderStyle.SINGLE, size: 4, color: '000000' }, B = { top: b, bottom: b, left: b, right: b };
    const cell = (t, w, bold, al) => new d.TableCell({ borders: B, width: { size: w, type: d.WidthType.DXA }, verticalAlign: d.VerticalAlign.CENTER,
      margins: { top: 60, bottom: 60, left: 90, right: 90 }, children: [P([{ text: t, bold }], { align: al, after: 0 })] });
    return new d.Table({ width: { size: widths.reduce((a, c) => a + c, 0), type: d.WidthType.DXA }, columnWidths: widths,
      rows: [new d.TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, widths[i], true, d.AlignmentType.CENTER)) })]
        .concat(rows.map(r => new d.TableRow({ children: r.map((t, i) => cell(t, widths[i], false, i === 0 && widths[0] < 800 ? d.AlignmentType.CENTER : d.AlignmentType.LEFT)) }))) });
  }
  function doc(children) {
    const d = D();
    return new d.Document({ creator: 'Kalkulator PSA KEP-239', styles: { default: { document: { run: { font: FONT, size: SZ } } } },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1701, right: 1418 } } }, children }] });
  }
  const J = () => D().AlignmentType.JUSTIFIED, C = () => D().AlignmentType.CENTER;

  function permohonan(row) {
    const d = D(), a = amounts(row), L = lampiranList(row), pbb = isPBB(row);
    const n = L.length, hal = pbb ? 'Permohonan Pengurangan Denda Administratif Pajak Bumi dan Bangunan' : 'Permohonan Pengurangan atau Penghapusan Sanksi Administratif';
    const tabsR = [{ type: d.TabStopType.LEFT, position: 1300 }, { type: d.TabStopType.LEFT, position: 1550 }, { type: d.TabStopType.RIGHT, position: W }];
    const ch = [
      P('Nomor\t:\t' + (row.noSurat || '…………') + '\t' + (row.tempat || '…………') + ', ' + PSA.tgl(row.tglSurat), { tabs: tabsR, after: 20 }),
      P('Lampiran\t:\t' + n + ' (' + (TB[n] || n) + ') berkas', { tabs: tabsR, after: 20 }),
      P('Hal\t:\t' + hal, { tabs: tabsR, indent: { left: 1550, hanging: 1550 }, after: 240 }),
      P('Yth. Direktur Jenderal Pajak', { after: 0 }),
      P('Melalui Kantor Pelayanan Pajak ' + (row.kpp || '…………………………'), { after: 0 }),
      P(row.kppAlamat || '……………………………………………', { after: 240 }),
      P('Yang bertanda tangan di bawah ini:', { after: 80 }),
      ...identitas(row, pbb),
      P('bersama ini mengajukan permohonan ' + (pbb ? 'pengurangan denda administratif Pajak Bumi dan Bangunan' : 'pengurangan atau penghapusan sanksi administratif') + ' yang tercantum dalam ' + namaKetetapan(row) + ':', { align: J(), before: 160, after: 80 }),
      kv('Nomor', row.nomor), kv('Tanggal', PSA.tgl(row.tglTerbit)), kv(/tahun/i.test(row.masa) ? 'Tahun Pajak' : /masa/i.test(row.masa) ? 'Masa Pajak' : 'Masa/Tahun Pajak', (row.masa || '-').replace(/^(masa|tahun)\s+pajak\s+/i, ''))
    ];
    if (pbb) ch.push(kv('Denda administrasi PBB', PSA.rp(a.S)), kv('Pengurangan sebesar', a.pct + '%'), kv('PBB Terutang', row.pokok != null ? PSA.rp(row.pokok) : '-'));
    ch.push(
      P('Alasan permohonan', { before: 160, after: 40, bold: true }),
      P(alasan(row), { align: J(), after: 160 }),
      P('Berdasarkan hal tersebut di atas, dengan ini dimohon ' + jenisAju(row) + ' menjadi sebesar ' + PSA.rp(a.menurut) + '.', { align: J(), after: 160 }),
      P('Sebagai kelengkapan permohonan, terlampir disampaikan:', { after: 80, keepNext: true }),
      grid(['No.', 'Jenis Dokumen', 'Set/Lembar'], L.map((x, i) => [String(i + 1), x[0], x[1]]), [600, W - 2200, 1600]),
      P('Demikian surat permohonan kami sampaikan untuk dapat dipertimbangkan.', { before: 160, after: 200 }),
      signature(row, { meterai: false })
    );
    return doc(ch);
  }
  function pernyataanGugatan(row) {
    const pbb = isPBB(row);
    return doc([
      P('SURAT PERNYATAAN', { align: C(), bold: true, after: 0 }),
      P('TIDAK MENGAJUKAN GUGATAN DAN/ATAU UPAYA HUKUM LAINNYA', { align: C(), bold: true, after: 320 }),
      P('Saya yang bertanda tangan di bawah ini:', { after: 80 }),
      ...identitas(row, pbb),
      P('dengan ini menyatakan bahwa sehubungan dengan permohonan pengurangan atau penghapusan sanksi administratif yang saya ajukan atas ' + PSA.JENIS_SHORT[row.jenis] + ',', { align: J(), before: 160, after: 120 }),
      grid(['Nomor SKP dan/atau STP', 'Tanggal SKP dan/atau Tanggal STP', 'Jenis Pajak', 'Masa atau Tahun Pajak'],
        [[row.nomor, PSA.tgl(row.tglTerbit), pbb ? 'PBB' : (row.jenisPajak || '-'), row.masa || '-']], [2500, 2300, 1900, W - 6700]),
      P('saya tidak mengajukan gugatan dan/atau upaya hukum lainnya.', { before: 120, after: 160 }),
      P('Demikian surat pernyataan ini saya buat dengan sebenarnya untuk digunakan sebagai kelengkapan permohonan pengurangan atau penghapusan sanksi administratif.', { align: J(), after: 240 }),
      signature(row, { meterai: true, dated: true, lead: 'Yang membuat pernyataan,' })
    ]);
  }
  function pernyataanKhilaf(row) {
    return doc([
      P('SURAT PERNYATAAN SANKSI ADMINISTRATIF TIMBUL KARENA', { align: C(), bold: true, after: 0 }),
      P('KEKHILAFAN ATAU BUKAN KARENA KESALAHAN', { align: C(), bold: true, after: 320 }),
      P('Saya yang bertanda tangan di bawah ini:', { after: 80 }),
      ...identitas(row, isPBB(row)),
      P('Sehubungan dengan permohonan pengurangan atau penghapusan sanksi administratif:', { before: 160, after: 60 }),
      kv('Nomor', row.nomor), kv('Tanggal', PSA.tgl(row.tglTerbit) + ','),
      P('dengan ini saya menyatakan bahwa:', { before: 120, after: 60 }),
      P(uraian(row) + ' dilakukan karena kekhilafan atau bukan karena kesalahan saya.', { align: J(), after: 160 }),
      P('Demikian Surat Pernyataan ini saya buat dengan sebenar-benarnya.', { after: 240 }),
      signature(row, { meterai: true, dated: true })
    ]);
  }
  const safe = s => String(s || '').replace(/[\/\\]/g, '-').replace(/[^A-Za-z0-9 ._-]/g, '').trim();
  function build(row) {
    if (!row.tglSurat) row.tglSurat = todayLocal();
    const tag = safe(row.nomor);
    const out = [{ name: '01 Surat Permohonan ' + tag + '.docx', doc: permohonan(row) }];
    if (row.gugatan !== 'dicabut') out.push({ name: '02 Pernyataan Tidak Mengajukan Gugatan ' + tag + '.docx', doc: pernyataanGugatan(row) });
    out.push({ name: '03 Pernyataan Kekhilafan ' + tag + '.docx', doc: pernyataanKhilaf(row) });
    return { folder: String(row.excelRow - 0 || '') + ' ' + (row.selaku === 'Wajib Pajak' ? row.nama : row.wpNama || row.nama).slice(0, 40).replace(/[^A-Za-z0-9 ._-]/g, '') + ' ' + tag, files: out };
  }
  function todayLocal() { const t = new Date(), p = n => String(n).padStart(2, '0'); return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); }


  // ---------- format kosong (untuk diisi tangan/Word) ----------
  function blank() {
    const d = D(), LD = (d.LeaderType && d.LeaderType.DOT) || 'dot';
    const sm = t => ({ text: t, size: 18 });
    const fld = (label, n, base, lw) => { base = base || 0; const c1 = base + (lw || 2100), c2 = c1 + 250;
      return P(label + '\t:\t\t(' + n + ')', { tabs: [{ type: d.TabStopType.LEFT, position: c1 }, { type: d.TabStopType.LEFT, position: c2 }, { type: d.TabStopType.RIGHT, position: W, leader: LD }], indent: { left: c2, hanging: c2 - base }, after: 24 }); };
    const line = n => P('\t' + (n ? '(' + n + ')' : ''), { tabs: [{ type: d.TabStopType.RIGHT, position: W, leader: LD }], after: 40 });
    const ident = (o) => [
      fld('Nama', o[0]), fld('NPWP', o[1]), fld('Jabatan', o[2]), fld('Alamat', o[3]), fld('Nomor Telepon', o[4]),
      P('Bertindak selaku\t:\t\u2610 Wajib Pajak     \u2610 Wakil     \u2610 Kuasa', { tabs: [{ type: d.TabStopType.LEFT, position: 2100 }, { type: d.TabStopType.LEFT, position: 2350 }], after: 40 }),
      P('dari Wajib Pajak', { indent: { left: 2350 }, after: 20 }),
      fld('Nama', o[5], 2350), fld('NPWP', o[6], 2350), fld('Alamat', o[7], 2350),
      P('atas objek pajak*):', { indent: { left: 2350 }, after: 20, before: 40 }), fld('NOP', o[8], 2350), fld('Alamat', o[9], 2350)
    ];
    const nb = { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, NB = { top: nb, bottom: nb, left: nb, right: nb, insideHorizontal: nb, insideVertical: nb };
    const sign = (lead, label, n, meterai) => {
      const right = [];
      if (meterai) right.push(P('……………………, ……………………', { after: 20 }));
      if (lead) right.push(P(lead, { after: 20 }));
      right.push(P(label, { after: 120 }));
      if (meterai) {
        const ds = { style: d.BorderStyle.DASHED, size: 4, color: '808080' };
        right.push(new d.Table({ width: { size: 1500, type: d.WidthType.DXA }, columnWidths: [1500], rows: [new d.TableRow({ height: { value: 900, rule: d.HeightRule.ATLEAST }, children: [new d.TableCell({ verticalAlign: d.VerticalAlign.CENTER, borders: { top: ds, bottom: ds, left: ds, right: ds },
          children: [P([{ text: 'Meterai', size: 16, color: '808080' }], { align: d.AlignmentType.CENTER, after: 0 }), P([{ text: 'Rp10.000', size: 16, color: '808080' }], { align: d.AlignmentType.CENTER, after: 0 })] })] })] }));
        right.push(P('', { after: 120 }));
      } else right.push(P('', { after: 600 }));
      right.push(P('……………………………………… (' + n + ')', { after: 0 }));
      return new d.Table({ width: { size: W, type: d.WidthType.DXA }, columnWidths: [4600, W - 4600], borders: NB,
        rows: [new d.TableRow({ cantSplit: true, children: [new d.TableCell({ borders: NB, width: { size: 4600, type: d.WidthType.DXA }, children: [P('')] }),
          new d.TableCell({ borders: NB, width: { size: W - 4600, type: d.WidthType.DXA }, children: right })] })] });
    };
    const ket = items => [P([sm('Keterangan:')], { before: 240, after: 20, bold: true })].concat(items.map((t, i) => P([sm((i + 1) + '. ' + t)], { indent: { left: 280, hanging: 280 }, after: 10 })));
    const guide = (title, rows) => [P(title, { align: C(), bold: true, pageBreak: true, after: 200 })].concat(rows.map(([n, t]) =>
      P([{ text: 'Nomor (' + n + ')\t:\t' + t, size: 20 }], { tabs: [{ type: d.TabStopType.LEFT, position: 1300 }, { type: d.TabStopType.LEFT, position: 1550 }], indent: { left: 1550, hanging: 1550 }, align: J(), after: 50 })));
    const identGuide = (base, word) => [
      [base, 'Nama Wajib Pajak/Wakil/Kuasa yang menandatangani ' + word + '.'],
      [base + 1, 'Nomor Pokok Wajib Pajak dari Wajib Pajak/Wakil/Kuasa yang menandatangani ' + word + '.'],
      [base + 2, 'Jabatan Wakil/Kuasa yang menandatangani ' + word + '. Dalam hal diajukan oleh Wajib Pajak orang pribadi, tidak perlu diisi.'],
      [base + 3, 'Alamat Wajib Pajak/Wakil/Kuasa yang menandatangani ' + word + '.'],
      [base + 4, 'Nomor telepon Wajib Pajak/Wakil/Kuasa yang menandatangani ' + word + '.'],
      [base + 5, 'Nama Wajib Pajak, dalam hal yang menandatangani adalah Wakil atau Kuasa.'],
      [base + 6, 'NPWP Wajib Pajak, dalam hal yang menandatangani adalah Wakil atau Kuasa.'],
      [base + 7, 'Alamat Wajib Pajak, dalam hal yang menandatangani adalah Wakil atau Kuasa.'],
      [base + 8, 'Nomor objek pajak, khusus Pajak Bumi dan Bangunan.'],
      [base + 9, 'Alamat letak objek pajak, khusus Pajak Bumi dan Bangunan.']];
    const T3 = [{ type: d.TabStopType.LEFT, position: 1300 }, { type: d.TabStopType.LEFT, position: 1550 }];

    const perm = doc([
      P('Nomor\t:\t…………………………… (1)\t……………………, …………………… (2)', { tabs: T3.concat([{ type: d.TabStopType.RIGHT, position: W }]), after: 20 }),
      P('Lampiran\t:\t…………………………… (3)', { tabs: T3, after: 20 }),
      P('Hal\t:\tPermohonan Pengurangan atau Penghapusan Sanksi Administratif / Pengurangan Denda Administratif Pajak Bumi dan Bangunan**) (4)', { tabs: T3, indent: { left: 1550, hanging: 1550 }, after: 240 }),
      P('Yth. Direktur Jenderal Pajak', { after: 0 }),
      P('Melalui Kantor Pelayanan Pajak ……………………………………………', { after: 0 }),
      line(5), P('', { after: 60 }),
      P('Yang bertanda tangan di bawah ini:', { after: 80 }),
      ...ident([6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      P('bersama ini mengajukan permohonan ………………………………………… (16) yang tercantum dalam ……………………………………………………………… (17):', { before: 160, after: 80 }),
      fld('Nomor', 18, 0, 3000), fld('Tanggal', 19, 0, 3000), fld('Masa/Tahun**) Pajak', 20, 0, 3000),
      fld('Denda administrasi PBB*)', 21, 0, 3000), fld('Pengurangan sebesar*)', 22, 0, 3000), fld('PBB Terutang*)', 23, 0, 3000),
      P('Alasan permohonan', { before: 160, after: 40, bold: true }),
      line(), line(), line(), line(24),
      P('Berdasarkan hal tersebut di atas, dengan ini dimohon …………………………………………… (25) menjadi sebesar Rp…………………………… (26).', { before: 120, after: 160 }),
      P('Sebagai kelengkapan permohonan, terlampir disampaikan: (27)', { after: 80, keepNext: true, pageBreak: true }),
      grid(['No.', 'Jenis Dokumen', 'Set/Lembar'], [1, 2, 3, 4, 5].map(i => [String(i), '', '']), [600, W - 2200, 1600]),
      P('Demikian surat permohonan kami sampaikan untuk dapat dipertimbangkan.', { before: 160, after: 200 }),
      sign('', 'Wajib Pajak/Wakil/Kuasa***)', 28, false),
      ...ket(['Beri tanda X pada yang sesuai.', '*) Diisi dalam hal permohonan pengurangan denda administratif Pajak Bumi dan Bangunan.', '**) Diisi dengan salah satu pilihan yang sesuai.', '***) Diisi dengan salah satu pilihan yang sesuai. Dalam hal surat permohonan ditandatangani oleh Kuasa, harus dilampiri Surat Kuasa Khusus.']),
      ...guide('PETUNJUK PENGISIAN SURAT PERMOHONAN', [
        [1, 'Nomor surat permohonan sesuai dengan administrasi Wajib Pajak.'],
        [2, 'Nama tempat dan tanggal surat permohonan ditandatangani.'],
        [3, 'Jumlah lampiran yang disertakan dalam surat permohonan.'],
        [4, 'Coret yang tidak sesuai. Pilih "Pengurangan Denda Administratif Pajak Bumi dan Bangunan" untuk SKP PBB atau STP PBB.'],
        [5, 'Nama dan alamat Kantor Pelayanan Pajak tempat Wajib Pajak terdaftar.'],
        ...identGuide(6, 'surat permohonan'),
        [16, '"pengurangan atau penghapusan sanksi administratif", atau "pengurangan denda administratif Pajak Bumi dan Bangunan" untuk PBB.'],
        [17, 'Jenis ketetapan dan jenis pajak, misalnya Surat Tagihan Pajak Pajak Pertambahan Nilai, Surat Ketetapan Pajak Kurang Bayar Pajak Penghasilan Badan, atau Surat Tagihan Pajak Pajak Bumi dan Bangunan.'],
        [18, 'Nomor SKP atau STP.'], [19, 'Tanggal SKP atau STP.'], [20, 'Masa pajak atau tahun pajak yang tercantum dalam SKP atau STP.'],
        [21, 'Khusus PBB: jumlah denda administrasi PBB.'], [22, 'Khusus PBB: persentase pengurangan yang dimohonkan.'], [23, 'Khusus PBB: jumlah PBB terutang.'],
        [24, 'Alasan permohonan. Contoh: "Sanksi administratif tersebut timbul karena kekhilafan atau bukan karena kesalahan Wajib Pajak. Wajib Pajak telah melunasi pokok pajak pada tanggal … sehingga memenuhi persyaratan pengurangan atau penghapusan sanksi administratif sebesar …% sebagaimana diatur dalam KEP-239/PJ/2026."'],
        [25, '"penghapusan sanksi administratif" jika dimohonkan dihapus seluruhnya, "pengurangan sanksi administratif" jika sebagian, atau "pengurangan denda administratif Pajak Bumi dan Bangunan" untuk PBB.'],
        [26, 'Jumlah sanksi menurut Wajib Pajak setelah pengurangan. Isi Rp0 jika dihapus seluruhnya. Contoh: sanksi Rp1.000.000 dengan pengurangan 90% menjadi Rp100.000.'],
        [27, 'Dokumen yang dilampirkan, misalnya surat pernyataan tidak mengajukan gugatan dan/atau upaya hukum lainnya, surat pernyataan sanksi timbul karena kekhilafan, fotokopi SKP/STP, bukti pelunasan pokok atau pembayaran sebagian sanksi, dan Surat Kuasa Khusus jika ditandatangani Kuasa.'],
        [28, 'Tanda tangan dan nama pemohon.']])
    ]);
    const gug = doc([
      P('SURAT PERNYATAAN', { align: C(), bold: true, after: 0 }),
      P('TIDAK MENGAJUKAN GUGATAN DAN/ATAU UPAYA HUKUM LAINNYA', { align: C(), bold: true, after: 320 }),
      P('Saya yang bertanda tangan di bawah ini:', { after: 80 }),
      ...ident([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      P('dengan ini menyatakan bahwa sehubungan dengan permohonan pengurangan atau penghapusan sanksi administratif yang saya ajukan atas SKP/STP/SKP PBB/STP PBB**),', { align: J(), before: 160, after: 120 }),
      grid(['Nomor SKP dan/atau STP', 'Tanggal SKP dan/atau Tanggal STP', 'Jenis Pajak', 'Masa atau Tahun Pajak'], [['….(11)….', '….(12)….', '….(13)….', '….(14)….']], [2500, 2300, 1900, W - 6700]),
      P('saya tidak mengajukan gugatan dan/atau upaya hukum lainnya.', { before: 120, after: 160 }),
      P('Demikian surat pernyataan ini saya buat dengan sebenarnya untuk digunakan sebagai kelengkapan permohonan pengurangan atau penghapusan sanksi administratif.', { align: J(), after: 240 }),
      sign('Yang membuat pernyataan,', 'Wajib Pajak/Wakil/Kuasa***)', 15, true),
      ...ket(['Beri tanda X pada yang sesuai.', '*) Diisi dalam hal permohonan pengurangan denda administratif PBB.', '**) Diisi dengan salah satu pilihan yang sesuai.', '***) Diisi dengan salah satu pilihan yang sesuai. Dalam hal surat pernyataan ditandatangani oleh Kuasa, harus dilampiri Surat Kuasa Khusus.']),
      ...guide('PETUNJUK PENGISIAN SURAT PERNYATAAN TIDAK MENGAJUKAN GUGATAN DAN/ATAU UPAYA HUKUM LAINNYA', [
        ...identGuide(1, 'surat pernyataan'),
        [11, 'Nomor SKP dan/atau STP yang dimohonkan pengurangan atau penghapusan sanksi administratif.'],
        [12, 'Tanggal terbit SKP dan/atau STP tersebut.'], [13, 'Jenis pajak yang tercantum dalam SKP dan/atau STP.'],
        [14, 'Masa pajak atau tahun pajak SKP dan/atau STP.'], [15, 'Tanda tangan di atas meterai Rp10.000 dan nama Wajib Pajak/Wakil/Kuasa.']])
    ]);
    const khilaf = doc([
      P('SURAT PERNYATAAN SANKSI ADMINISTRATIF TIMBUL KARENA', { align: C(), bold: true, after: 0 }),
      P('KEKHILAFAN ATAU BUKAN KARENA KESALAHAN', { align: C(), bold: true, after: 320 }),
      P('Saya yang bertanda tangan di bawah ini:', { after: 80 }),
      ...ident([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      P('Sehubungan dengan permohonan pengurangan atau penghapusan sanksi administratif:', { before: 160, after: 60 }),
      fld('Nomor', 11), fld('Tanggal', 12),
      P('dengan ini saya menyatakan bahwa:', { before: 120, after: 60 }),
      line(), line(13),
      P('dilakukan karena kekhilafan atau bukan karena kesalahan saya.', { after: 160 }),
      P('Demikian Surat Pernyataan ini saya buat dengan sebenar-benarnya.', { after: 240 }),
      sign('', 'Wajib Pajak/Wakil/Kuasa**)', 14, true),
      ...ket(['Beri tanda X pada yang sesuai.', '*) Diisi dalam hal permohonan pengurangan denda administratif PBB.', '**) Diisi dengan salah satu pilihan yang sesuai. Dalam hal surat pernyataan ditandatangani oleh Kuasa, harus dilampiri Surat Kuasa Khusus.']),
      ...guide('PETUNJUK PENGISIAN SURAT PERNYATAAN SANKSI ADMINISTRATIF TIMBUL KARENA KEKHILAFAN ATAU BUKAN KARENA KESALAHAN', [
        ...identGuide(1, 'surat pernyataan'),
        [11, 'Nomor SKP dan/atau STP yang dimohonkan pengurangan atau penghapusan sanksi administratif.'],
        [12, 'Tanggal terbit SKP dan/atau STP tersebut.'],
        [13, 'Sanksi administratif yang dimohonkan. Contoh: "Keterlambatan penyampaian Surat Pemberitahuan PPN Masa Pajak Agustus 2026 yang mengakibatkan timbulnya sanksi administratif berdasarkan Pasal 7 ayat (1) UU KUP sebesar Rp1.000.000,00 sebagaimana tercantum dalam STP Nomor …"'],
        [14, 'Tanda tangan di atas meterai Rp10.000 dan nama Wajib Pajak/Wakil/Kuasa.']])
    ]);
    return [{ name: 'Format Surat Permohonan PSA.docx', doc: perm }, { name: 'Format Surat Pernyataan Tidak Mengajukan Gugatan.docx', doc: gug }, { name: 'Format Surat Pernyataan Kekhilafan.docx', doc: khilaf }];
  }

  return { blank, COLS, parseWorkbook, normalizeRow, build, pasalOptions, alasan, uraian, amounts, lampiranList, safe };
})();
if (typeof module !== 'undefined') module.exports = DocGen;
