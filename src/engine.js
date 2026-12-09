/* PSA engine — KEP-239/PJ/2026 jo. PMK 118/2024 s.t.d.d. PMK 71/2026 */
var PSA = (function () {
  const P0 = '2026-10-08', DEC = '2026-12-31', END = '2027-06-30', PPS_END = '2027-12-31', DEADLINE = '2028-10-01';
  const BLN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

  // Kode ketetapan (BBB pada AAAAA/BBB/CC/DDD/EE). Digit 1 = jenis surat, digit 2-3 = jenis pajak.
  // Pemetaan best-effort; selalu ditampilkan sebagai "terdeteksi" dan bisa diubah pengguna.
  const SURAT = { '1': 'STP', '2': 'SKPKB', '3': 'SKPKBT', '4': 'SKPLB', '5': 'SKPN' };
  const PAJAK = { '01': 'PPh Pasal 21', '02': 'PPh Pasal 22', '03': 'PPh Pasal 22 Impor', '04': 'PPh Pasal 23',
    '05': 'PPh Orang Pribadi', '06': 'PPh Badan', '07': 'PPN', '08': 'PPnBM' };

  const JENIS = {
    STP: 'Surat Tagihan Pajak', SKPKB: 'Surat Ketetapan Pajak Kurang Bayar',
    SKPKBT: 'Surat Ketetapan Pajak Kurang Bayar Tambahan', SKP_PBB: 'Surat Ketetapan Pajak Pajak Bumi dan Bangunan',
    STP_PBB: 'Surat Tagihan Pajak Pajak Bumi dan Bangunan'
  };
  const JENIS_SHORT = { STP: 'STP', SKPKB: 'SKPKB', SKPKBT: 'SKPKBT', SKP_PBB: 'SKP PBB', STP_PBB: 'STP PBB' };

  const PASAL = {
    p7:   { j: ['STP'], s: 'Pasal 7 ayat (1) UU KUP', d: 'Denda terlambat/tidak lapor SPT', u: 'Keterlambatan penyampaian Surat Pemberitahuan' },
    p8:   { j: ['STP'], s: 'Pasal 8 ayat (2)/(2a) UU KUP', d: 'Bunga pembetulan SPT yang kurang bayar', u: 'Pembetulan Surat Pemberitahuan yang menyebabkan pajak kurang dibayar' },
    p9:   { j: ['STP'], s: 'Pasal 9 ayat (2a)/(2b) UU KUP', d: 'Bunga terlambat bayar/setor pajak SPT', u: 'Keterlambatan pembayaran atau penyetoran pajak' },
    p14_3:{ j: ['STP'], s: 'Pasal 14 ayat (3) UU KUP', d: 'Bunga atas pajak tidak/kurang dibayar (mis. PPh Pasal 25)', u: 'Tidak atau kurang dibayarnya pajak' },
    p14_4:{ j: ['STP'], s: 'Pasal 14 ayat (4) UU KUP', d: 'Denda faktur pajak (tidak/terlambat/tidak lengkap)', u: 'Tidak dibuat, terlambat dibuat, atau tidak lengkapnya pengisian Faktur Pajak' },
    p19_1:{ j: ['STP'], s: 'Pasal 19 ayat (1) UU KUP', d: 'Bunga terlambat lunasi SKPKB/SKPKBT/keputusan', u: 'Keterlambatan pelunasan ketetapan pajak' },
    p19_2:{ j: ['STP'], s: 'Pasal 19 ayat (2) UU KUP', d: 'Bunga angsuran/penundaan pembayaran', u: 'Pengangsuran atau penundaan pembayaran pajak' },
    p19_3:{ j: ['STP'], s: 'Pasal 19 ayat (3) UU KUP', d: 'Bunga penundaan penyampaian SPT Tahunan (KB)', u: 'Kekurangan pembayaran pajak akibat penundaan penyampaian SPT Tahunan' },
    p13_2:{ j: ['SKPKB'], s: 'Pasal 13 ayat (2) UU KUP', d: 'Bunga dalam SKPKB', u: 'Kekurangan pembayaran pajak' },
    p13_3:{ j: ['SKPKB'], s: 'Pasal 13 ayat (3) UU KUP', d: 'Kenaikan dalam SKPKB', u: 'Kekurangan pembayaran pajak' },
    p15_2:{ j: ['SKPKBT'], s: 'Pasal 15 ayat (2) UU KUP', d: 'Kenaikan dalam SKPKBT', u: 'Kekurangan pembayaran pajak' },
    p17c: { j: ['SKPKB'], s: 'Pasal 17C ayat (5) UU KUP', d: 'Kenaikan 100% setelah restitusi dipercepat (kriteria tertentu)', u: 'Kekurangan pembayaran pajak setelah pengembalian pendahuluan' },
    p17d: { j: ['SKPKB'], s: 'Pasal 17D ayat (5) UU KUP', d: 'Kenaikan 100% setelah restitusi dipercepat (persyaratan tertentu)', u: 'Kekurangan pembayaran pajak setelah pengembalian pendahuluan' },
    pbb10:{ j: ['SKP_PBB'], s: 'Pasal 10 ayat (3)/(4) UU PBB', d: 'Denda 25% dalam SKP PBB', u: 'Kekurangan pembayaran Pajak Bumi dan Bangunan' },
    pbb11:{ j: ['STP_PBB'], s: 'Pasal 11 ayat (3) UU PBB', d: 'Denda 2% per bulan PBB terlambat dibayar', u: 'Keterlambatan pembayaran Pajak Bumi dan Bangunan' },
    excl: { j: ['STP'], s: 'Pasal 25 ayat (9) / 27 ayat (5d) / 27 ayat (5f) UU KUP', d: 'Sanksi keberatan/banding ditolak', u: '' },
    other:{ j: ['STP','SKPKB','SKPKBT','SKP_PBB','STP_PBB'], s: 'Sanksi lain', d: 'Tidak ada di daftar', u: '' }
  };
  const PLAIN = {
    p7: 'Telat atau tidak lapor SPT', p8: 'Membetulkan SPT sehingga kurang bayar', p9: 'Telat bayar atau setor pajak',
    p14_3: 'Pajak tidak atau kurang dibayar (mis. angsuran PPh 25)', p14_4: 'Faktur pajak tidak dibuat, telat, atau tidak lengkap',
    p19_1: 'Telat melunasi SKPKB/SKPKBT atau tagihan sebelumnya', p19_2: 'Mengangsur atau menunda pembayaran pajak', p19_3: 'Menunda lapor SPT Tahunan',
    p13_2: 'Bunga atas kurang bayar hasil pemeriksaan', p13_3: 'Kenaikan atas kurang bayar hasil pemeriksaan', p15_2: 'Kenaikan atas kurang bayar tambahan',
    p17c: 'Kenaikan setelah restitusi dipercepat (WP kriteria tertentu)', p17d: 'Kenaikan setelah restitusi dipercepat (WP persyaratan tertentu)',
    pbb10: 'Denda dalam SKP PBB', pbb11: 'Denda PBB terlambat dibayar', excl: 'Sanksi karena keberatan atau banding ditolak', other: 'Tidak ada di daftar ini'
  };
  for (const k in PLAIN) PASAL[k].t = PLAIN[k];
  const SKP_PASAL = ['p13_2','p13_3','p15_2','p17c','p17d','pbb10'];
  const P19 = ['p19_1','p19_2','p19_3','pbb11'];

  // ---- dates (YYYY-MM-DD strings, no timezone) ----
  const pad = n => String(n).padStart(2, '0');
  const ymd = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
  const parts = s => s.split('-').map(Number);
  const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  function addMonths(s, n) {
    let [y, m, d] = parts(s);
    if (d === 1) { // terbit tanggal 1: dihitung per bulan kalender (1 Des + 1 bulan = 31 Des), sesuai contoh PPS di KEP-239
      m += n - 1; while (m > 12) { m -= 12; y++; }
      return ymd(y, m, dim(y, m));
    }
    const last = d === dim(y, m);
    m += n; while (m > 12) { m -= 12; y++; }
    const L = dim(y, m);
    return ymd(y, m, last ? L : Math.min(d, L));
  }
  function addDays(s, n) { const [y, m, d] = parts(s); const t = new Date(Date.UTC(y, m - 1, d + n)); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  const max = (a, b) => a > b ? a : b, min = (a, b) => a < b ? a : b;
  function tgl(s) { if (!s) return '…'; const [y, m, d] = parts(s); return d + ' ' + BLN[m - 1] + ' ' + y; }
  const BLS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'], HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  function tglS(s) { if (!s) return '…'; const [y, m, d] = parts(s); return d + ' ' + BLS[m - 1] + ' ' + y; }
  function hari(s) { const [y, m, d] = parts(s); return HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }
  function validDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && parts(s)[1] >= 1 && parts(s)[1] <= 12; }

  function rp(n) {
    if (n == null || isNaN(n)) return 'Rp…';
    const neg = n < 0; n = Math.abs(Math.round(n * 100) / 100);
    const [i, f] = n.toFixed(2).split('.');
    return (neg ? '-' : '') + 'Rp' + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + f;
  }
  function rp0(n) { return rp(n).replace(/,00$/, ''); }

  // ---- nomor ketetapan ----
  function parseNomor(raw) {
    const s = String(raw || '').trim().replace(/\s+/g, '');
    const m = s.match(/^(\d{5})\/(\d{3})\/(\d{2})\/(\d{3})\/(\d{2})$/);
    if (!m) return { ok: false, raw: s };
    const [, urut, kode, cc, kpp, ee] = m;
    let jenis = SURAT[kode[0]] || null, pajakKode = kode.slice(1);
    if (kode[0] === '6') { // kode KPBPB (SE-18/PJ/2022), mis. 677 STP PPN, 617 SKPKB PPN
      jenis = { '7': 'STP', '0': 'STP', '1': 'SKPKB', '2': 'SKPKBT', '3': 'SKPLB', '6': 'SKPN', '4': 'SKPN' }[kode[1]] || null;
      pajakKode = kode[2] === '7' ? '07' : kode[2] === '8' ? '08' : '';
    }
    return { ok: true, raw: s, urut, kode, kpp, jenis, jenisPajak: PAJAK[pajakKode] || null,
      tahunPajak: 2000 + Number(cc), tahunTerbit: 2000 + Number(ee) };
  }

  // ---- tier builders ----
  const T = (pct, from, to, extra) => Object.assign({ pct, from, to }, extra || {});
  function cal() { return [T(100, P0, DEC), T(50, '2027-01-01', '2027-03-31'), T(25, '2027-04-01', END)]; }
  function mon(d, decRule, cap) {
    let e1 = addMonths(d, 1); if (decRule && d <= DEC) e1 = max(e1, DEC);
    const e2 = max(addMonths(d, 2), e1), out = [T(100, d, min(e1, cap))];
    if (e2 > e1 && e1 < cap) out.push(T(50, addDays(e1, 1), min(e2, cap)));
    if (e2 < cap) out.push(T(25, addDays(e2, 1), cap));
    return out;
  }
  function partNew(d) {
    let e1 = addMonths(d, 1); if (d <= DEC) e1 = max(e1, DEC); e1 = min(e1, END);
    const out = [T(90, d, e1, { bayar: 10 })];
    if (e1 < END) out.push(T(75, addDays(e1, 1), END, { bayar: 25 }));
    return out;
  }
  function partOld() { return [T(90, P0, DEC, { bayar: 10 }), T(75, '2027-01-01', END, { bayar: 25 })]; }

  function computeCore(inp) {
    const r = { status: 'ok', pct: 0, tiers: [], notes: [], blockers: [], need: [] };
    const p = PASAL[inp.pasal], jenis = inp.jenis, d = inp.tglTerbit;
    const keb = inp.keberatan || 'tidak', kebAktif = keb === 'diajukan';
    const isPBB = jenis === 'SKP_PBB' || jenis === 'STP_PBB';
    if (!p || !jenis) { r.status = 'need'; r.need.push('jenis', 'pasal'); return r; }
    if (!validDate(d)) { r.status = 'need'; r.need.push('tglTerbit'); return r; }
    r.permohonan = isPBB ? 'pengurangan denda administratif Pajak Bumi dan Bangunan' : 'pengurangan atau penghapusan sanksi administratif';

    // persyaratan umum
    if (inp.pasal === 'excl') { r.status = 'no'; r.reason = 'Sanksi dalam STP berdasarkan Pasal 25 ayat (9), Pasal 27 ayat (5d), dan Pasal 27 ayat (5f) UU KUP tidak dapat diajukan pengurangan atau penghapusan (Pasal 21A huruf b PMK 118/2024 s.t.d.d. PMK 71/2026).'; return r; }
    if (inp.pasal === 'other') { r.status = 'no'; r.reason = 'Jenis sanksi ini tidak tercantum dalam tabel KEP-239/PJ/2026. Masih dapat diajukan permohonan reguler Pasal 36 ayat (1) huruf a UU KUP, tanpa besaran pasti.'; return r; }
    if (inp.gugatan === 'ada') r.blockers.push('Masih ada gugatan dan/atau upaya hukum lain yang berjalan. Cabut dulu, lalu lampirkan surat permohonan pencabutannya.');
    const maxAju = isPBB ? 1 : 2;
    if ((inp.sebelumnya || 0) >= maxAju) r.blockers.push(isPBB ? 'Permohonan pengurangan denda PBB hanya bisa diajukan 1 kali (Pasal 24 ayat (2)).' : 'Permohonan sudah diajukan 2 kali; batas maksimal 2 kali (Pasal 24 ayat (1)).');
    if (SKP_PASAL.includes(inp.pasal) && kebAktif) { r.status = 'no'; r.reason = 'SKP yang diajukan keberatan (dan tidak dicabut) tidak bisa dimohonkan pengurangan sanksinya (Pasal 23 ayat (2)). Sanksi Pasal 19 ayat (1) atas keterlambatan pelunasannya masih bisa, lewat STP-nya.'; return r; }
    if (inp.pasal === 'pbb11' && kebAktif) { r.status = 'no'; r.reason = 'STP PBB yang terbit berdasarkan keputusan keberatan atas SKP PBB tidak dapat dimohonkan pengurangan denda (contoh kasus 3.b KEP-239).'; return r; }
    if (inp.sebelumnya === 1 && !isPBB) r.notes.push('Permohonan kedua wajib diajukan paling lama 3 bulan sejak SK atas permohonan pertama dikirim (Pasal 24 ayat (3)).');

    const ppsOk = inp.pps && (inp.pasal === 'p13_2' || inp.pasal === 'p15_2') && d >= P0;
    const cap = ppsOk ? PPS_END : END;
    if (d > cap) { r.status = 'no'; r.reason = 'Ketetapan terbit setelah ' + tgl(cap) + ', di luar periode kebijakan KEP-239/PJ/2026.'; return r; }

    const old = d < P0, u = inp.tglUtama, s = inp.tglSebagian;
    const utang = P19.includes(inp.pasal) && kebAktif;
    const objPokok = utang ? 'utang pajak (pokok + sanksi sesuai keputusan keberatan)' : (isPBB ? 'pokok PBB' : 'pokok pajak');
    let track, ev;

    if (['p7', 'p8', 'p9'].includes(inp.pasal)) {
      const spt = inp.pasal === 'p8' ? 'pembetulan SPT' : 'SPT';
      if (!validDate(u)) { r.status = 'need'; r.need.push('tglUtama'); r.uLabel = 'Tanggal ' + spt + ' disampaikan'; return r; }
      r.uLabel = 'Tanggal ' + spt + ' disampaikan';
      if (u >= P0) {
        track = 'CAL'; ev = u;
        r.tiers = cal().map(t => Object.assign(t, { act: (inp.pasal === 'p7' ? 'Sampaikan SPT' : inp.pasal === 'p8' ? 'Sampaikan pembetulan SPT dan setor kurang bayarnya' : 'Sampaikan SPT dan setor pajaknya') }));
        r.dasar = 'Diktum KESATU huruf ' + { p7: 'a', p8: 'b', p9: 'c' }[inp.pasal] + ', Lampiran huruf A';
        r.notes.push('Berlaku untuk SPT Tahunan PPh s.d. Tahun Pajak 2025 dan/atau SPT Masa s.d. Masa Pajak September 2026 dengan status kurang bayar.');
        if (inp.pasal === 'p7' && inp.statusSPT && inp.statusSPT !== 'KB') { r.status = 'no'; r.reason = 'Untuk denda Pasal 7 ayat (1) atas SPT yang disampaikan mulai 8 Oktober 2026, kebijakan hanya berlaku bagi SPT berstatus kurang bayar.'; return r; }
        if (inp.pasal === 'p7' && !inp.statusSPT) r.notes.push('Pastikan SPT-nya berstatus kurang bayar.');
        r.notes.push('WP yang baru terdaftar/dikukuhkan PKP dalam periode program dihitung dengan cara yang sama (Lampiran huruf D).');
      } else {
        track = old ? 'PART_OLD' : 'PART_NEW';
        r.tiers = (old ? partOld() : partNew(d));
        r.dasar = old ? 'Diktum KESATU huruf e, Lampiran huruf C' : 'Diktum KESATU huruf f, Lampiran huruf A';
      }
    } else if (inp.pasal === 'p14_3') {
      if (old) { r.status = 'no'; r.reason = 'STP Pasal 14 ayat (3) yang terbit sebelum 8 Oktober 2026 tidak tercantum dalam tabel KEP-239/PJ/2026. Masih dapat diajukan permohonan reguler, tanpa besaran pasti.'; return r; }
      r.uLabel = 'Tanggal pelunasan pokok pajak';
      if (!validDate(u)) { r.status = 'need'; r.need.push('tglUtama'); return r; }
      track = 'MON'; ev = u; r.tiers = mon(d, false, END).map(t => Object.assign(t, { act: 'Lunasi pokok pajak' }));
      r.dasar = 'Diktum KESATU huruf f, Lampiran huruf A';
    } else if (inp.pasal === 'p14_4') {
      track = old ? 'PART_OLD' : 'PART_NEW'; r.tiers = old ? partOld() : partNew(d);
      r.dasar = old ? 'Diktum KESATU huruf e, Lampiran huruf C' : 'Diktum KESATU huruf d/f, Lampiran huruf A dan B';
    } else if (P19.includes(inp.pasal)) {
      r.uLabel = utang ? 'Tanggal pelunasan utang pajak' : 'Tanggal pelunasan ' + objPokok;
      if (!validDate(u)) { r.status = 'need'; r.need.push('tglUtama'); return r; }
      if (u >= P0) {
        track = 'CAL'; ev = u;
        r.tiers = cal().map(t => Object.assign(t, { act: 'Lunasi ' + objPokok }));
        r.dasar = old ? 'Diktum KESATU huruf e, Lampiran huruf C' : 'Diktum KESATU huruf f, Lampiran huruf A dan C';
        if (old && !utang && (inp.pasal === 'p19_2' || inp.pasal === 'p19_3')) r.notes.push('Untuk STP Pasal 19 ayat (2)/(3) terbit sebelum 8 Okt 2026 tanpa keberatan, tabel KEP hanya menyebut Pasal 19 ayat (1); slide sosialisasi DJP memasukkannya. Konfirmasi ke KPP.');
      } else {
        track = old ? 'PART_OLD' : 'PART_NEW'; r.tiers = old ? partOld() : partNew(d);
        r.dasar = old ? 'Diktum KESATU huruf e, Lampiran huruf C' : 'Diktum KESATU huruf f, Lampiran huruf C';
      }
    } else if (SKP_PASAL.includes(inp.pasal)) {
      r.uLabel = 'Tanggal pelunasan ' + objPokok;
      if (!validDate(u)) { r.status = 'need'; r.need.push('tglUtama'); return r; }
      if (ppsOk) {
        track = 'MON'; ev = u; r.tiers = mon(d, false, PPS_END).map(t => Object.assign(t, { act: 'Lunasi pokok pajak' }));
        r.dasar = 'Diktum KESATU huruf g, Lampiran huruf D';
      } else if (!old) {
        if (u < P0) { r.status = 'no'; r.reason = 'Tanggal pelunasan sebelum ketetapan terbit. Cek lagi tanggalnya.'; return r; }
        track = 'MON'; ev = u; r.tiers = mon(d, true, END).map(t => Object.assign(t, { act: 'Lunasi ' + objPokok }));
        r.dasar = 'Diktum KESATU huruf d, Lampiran huruf B';
      } else if (u >= P0) {
        track = 'CAL'; ev = u; r.tiers = cal().map(t => Object.assign(t, { act: 'Lunasi ' + objPokok }));
        r.dasar = 'Diktum KESATU huruf e, Lampiran huruf C';
      } else {
        track = 'PART_OLD'; r.tiers = partOld();
        r.dasar = 'Diktum KESATU huruf e, Lampiran huruf C';
      }
    }

    if (track === 'PART_OLD' || track === 'PART_NEW') {
      r.tiers.forEach(t => t.act = 'Bayar ' + t.bayar + '% dari sanksi');
      r.sLabel = 'Tanggal bayar sebagian sanksi';
      if (['p7','p8','p9'].includes(inp.pasal)) r.notes.push('SPT/pembetulan disampaikan sebelum 8 Oktober 2026, jadi skemanya bayar sebagian sanksi.');
      else if (inp.pasal !== 'p14_4') r.notes.push(cap1(objPokok) + ' sudah lunas sebelum 8 Oktober 2026, jadi skemanya bayar sebagian sanksi.');
      if (!validDate(s)) { r.status = 'need'; r.need.push('tglSebagian'); r.track = track; return r; }
      ev = s;
    }
    r.track = track; r.ev = ev;
    if (ev && d > ev && track !== 'CAL' && track !== 'PART_OLD') r.notes.push('Tanggal pembayaran lebih awal dari tanggal terbit ketetapan; cek lagi.');
    const idx = r.tiers.findIndex(t => ev >= t.from && ev <= t.to);
    r.idx = idx;
    if (idx < 0) {
      r.pct = 0;
      r.status = ev > r.tiers[r.tiers.length - 1].to ? 'late' : 'early';
      r.reason = r.status === 'late' ? 'Tanggal itu sudah lewat batas akhir program (' + tgl(r.tiers[r.tiers.length - 1].to) + ').' : 'Tanggal itu sebelum periode program dimulai (' + tgl(r.tiers[0].from) + ').';
    } else r.pct = r.tiers[idx].pct;
    if (r.blockers.length && r.status === 'ok') r.status = 'blocked';

    // uang
    const S = Number(inp.sanksi) || 0;
    r.sanksi = S;
    r.kurang = Math.round(S * r.pct) / 100;
    r.bayarSebagian = r.tiers[idx] && r.tiers[idx].bayar ? Math.round(S * r.tiers[idx].bayar) / 100 : 0;
    r.menurutWP = S - r.kurang; // jumlah sanksi menurut WP (isian 26)
    r.jenisAju = isPBB ? 'pengurangan denda administratif Pajak Bumi dan Bangunan' : (r.pct === 100 ? 'penghapusan sanksi administratif' : 'pengurangan sanksi administratif');
    r.objPokok = objPokok;
    r.deadlineAju = DEADLINE;
    return r;
  }
  // STP Pasal 7/8/9 yang terbit 8 Okt 2026–30 Jun 2027 dari hasil pemeriksaan (Diktum KESATU huruf d, Lampiran huruf B):
  // 90%/75% cukup dengan membayar 10%/25% sanksi, tanpa syarat tanggal lapor atau status SPT.
  function compute(inp) {
    const base = computeCore(inp);
    const d = inp.tglTerbit;
    if (inp.jenis !== 'STP' || !['p7', 'p8', 'p9'].includes(inp.pasal) || !validDate(d) || d < P0 || d > END) return base;
    if (base.status === 'need' || base.track === 'PART_NEW' || inp.asal === 'awas') return base;
    const per = computeCore(Object.assign({}, inp, { tglUtama: '2026-10-01', statusSPT: '' }));
    if (per.status === 'need') return base;
    per.dasar = 'Diktum KESATU huruf d, Lampiran huruf B';
    per.notes = per.notes.filter(n => !/sebelum 8 Oktober 2026, jadi skemanya/.test(n));
    per.notes.unshift('STP hasil pemeriksaan: cukup membayar sebagian sanksi, tanpa syarat tanggal lapor atau status SPT.');
    per.asal = 'periksa';
    const basePct = ['ok', 'blocked'].includes(base.status) ? base.pct : 0;
    if (inp.asal === 'periksa') {
      if (per.pct > basePct) {
        if (basePct) per.notes.push('Jalur tanggal lapor SPT memberi ' + basePct + '%. KEP tidak mengatur mana yang dipakai jika keduanya terpenuhi; konfirmasi ke KPP.');
        return per;
      }
      return base;
    }
    if (per.pct > basePct) base.alt = per;
    return base;
  }
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  return { compute, parseNomor, addMonths, addDays, tgl, tglS, hari, SKP_PASAL, P19, END, rp, rp0, PASAL, JENIS, JENIS_SHORT, PAJAK, BLN, validDate, P0, DEADLINE, cap1 };
})();
if (typeof module !== 'undefined') module.exports = PSA;
