const PSA = require('../src/engine.js');
let pass = 0, fail = 0;
function chk(name, inp, cases) {
  for (const [date, exp, field] of cases) {
    const i = Object.assign({ gugatan: 'tidak', keberatan: 'tidak', sanksi: 1000000 }, inp);
    i[field || 'tglUtama'] = date;
    const r = PSA.compute(i);
    const ok = r.pct === exp;
    ok ? pass++ : fail++;
    if (!ok) console.log('FAIL', name, date, 'exp', exp, 'got', r.pct, r.status, r.reason || '', JSON.stringify(r.tiers));
  }
}
// 1.a Contoh 1: STP p7 12 Okt 2026, SPT dates
chk('p7 SPT window', { jenis: 'STP', pasal: 'p7', tglTerbit: '2026-10-12' },
  [['2026-10-25', 100], ['2027-01-02', 50], ['2027-05-04', 25], ['2027-07-01', 0]]);
// 1.a Contoh 3: SPT 30 Aug 2026, STP 12 Oct, bayar sebagian
chk('p7 part new', { jenis: 'STP', pasal: 'p7', tglTerbit: '2026-10-12', tglUtama: '2026-08-30' },
  [['2026-11-12', 90, 'tglSebagian'], ['2026-12-12', 90, 'tglSebagian'], ['2027-01-01', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 1.b p8
chk('p8', { jenis: 'STP', pasal: 'p8', tglTerbit: '2026-10-12' },
  [['2026-12-31', 100], ['2027-03-31', 50], ['2027-06-30', 25], ['2027-07-01', 0]]);
// 1.c p14(3)
chk('p14_3', { jenis: 'STP', pasal: 'p14_3', tglTerbit: '2026-10-12' },
  [['2026-11-01', 100], ['2026-12-12', 50], ['2027-01-12', 25], ['2027-06-30', 25], ['2027-07-01', 0]]);
// 1.d p14(4)
chk('p14_4 Oct', { jenis: 'STP', pasal: 'p14_4', tglTerbit: '2026-10-12' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-03-31', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
chk('p14_4 Jun27', { jenis: 'STP', pasal: 'p14_4', tglTerbit: '2027-06-04' },
  [['2027-06-30', 90, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 2.a SKPKB 12 Okt 2026
chk('skpkb Oct', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2026-10-12' },
  [['2026-10-31', 100], ['2026-11-10', 100], ['2026-11-13', 100], ['2027-01-02', 25], ['2027-03-25', 25], ['2027-07-01', 0]]);
chk('skpkb Dec', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2026-12-02' },
  [['2026-12-31', 100], ['2027-01-02', 100], ['2027-01-03', 50], ['2027-02-03', 25]]);
// 2.b STP 14(4) Jun 1 2027
chk('p14_4 Jun1', { jenis: 'STP', pasal: 'p14_4', tglTerbit: '2027-06-01' },
  [['2027-06-30', 90, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 2.c SKP PBB 12 Oct 2026
chk('pbb10 new', { jenis: 'SKP_PBB', pasal: 'pbb10', tglTerbit: '2026-10-12' },
  [['2026-10-31', 100], ['2026-11-10', 100], ['2026-12-25', 100], ['2027-01-11', 25], ['2027-06-30', 25], ['2027-07-02', 0]]);
// 3.a STP 14(4) 1 Jan 2026
chk('p14_4 old', { jenis: 'STP', pasal: 'p14_4', tglTerbit: '2026-01-01' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-03-31', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 3.b contoh 1 SKPKB 1 Jan 2026 pokok lunas
chk('skpkb old', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2026-01-01' },
  [['2026-12-31', 100], ['2027-03-31', 50], ['2027-06-30', 25], ['2027-07-01', 0]]);
chk('p19_1 old', { jenis: 'STP', pasal: 'p19_1', tglTerbit: '2026-03-01' },
  [['2026-12-31', 100], ['2027-03-31', 50], ['2027-06-30', 25], ['2027-07-01', 0]]);
// 3.b contoh 2 keberatan
chk('p19_1 keberatan', { jenis: 'STP', pasal: 'p19_1', tglTerbit: '2026-03-01', keberatan: 'diajukan' },
  [['2026-12-31', 100], ['2027-03-31', 50], ['2027-06-30', 25], ['2027-07-01', 0]]);
chk('skpkb keberatan not eligible', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2025-01-01', keberatan: 'diajukan' }, [['2026-12-31', 0]]);
// 3.b contoh 3 SKP PBB 15 Mar 2025
chk('pbb10 old', { jenis: 'SKP_PBB', pasal: 'pbb10', tglTerbit: '2025-03-15' },
  [['2026-12-31', 100], ['2027-01-01', 50], ['2027-06-30', 25], ['2027-07-02', 0]]);
chk('pbb11 old', { jenis: 'STP_PBB', pasal: 'pbb11', tglTerbit: '2026-08-15' },
  [['2026-12-31', 100], ['2027-01-01', 50], ['2027-06-30', 25], ['2027-07-02', 0]]);
// 3.c STP 19(1) 1 Jan 2026
chk('p19_1 3c', { jenis: 'STP', pasal: 'p19_1', tglTerbit: '2026-01-01' },
  [['2026-12-31', 100], ['2027-03-31', 50], ['2027-06-30', 25], ['2027-07-01', 0]]);
// 3.d SKPKB 1 Jan 2026 pokok lunas 7 Jul 2026
chk('skpkb part old', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2026-01-01', tglUtama: '2026-07-07' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-01-01', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
chk('p19 part old', { jenis: 'STP', pasal: 'p19_1', tglTerbit: '2026-08-08', tglUtama: '2026-07-07' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 3.e contoh 1 & 2
for (const p of ['p19_1', 'p19_2'])
  chk(p + ' new', { jenis: 'STP', pasal: p, tglTerbit: '2026-10-12' },
    [['2026-10-31', 100], ['2026-12-20', 100], ['2027-01-05', 50], ['2027-04-02', 25], ['2027-06-30', 25], ['2027-07-02', 0]]);
// 3.e contoh 3: 19(3) pokok lunas 1 Aug 2026, STP 12 Oct
chk('p19_3 part new', { jenis: 'STP', pasal: 'p19_3', tglTerbit: '2026-10-12', tglUtama: '2026-08-01' },
  [['2026-10-31', 90, 'tglSebagian'], ['2026-12-31', 90, 'tglSebagian'], ['2027-01-01', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 3.e contoh 4: STP 16 Dec 2026 utang lunas 15 Sep 2026 (keberatan)
chk('p19_1 part new dec', { jenis: 'STP', pasal: 'p19_1', tglTerbit: '2026-12-16', tglUtama: '2026-09-15', keberatan: 'diajukan' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-01-16', 90, 'tglSebagian'], ['2027-01-17', 75, 'tglSebagian'], ['2027-06-30', 75, 'tglSebagian'], ['2027-07-01', 0, 'tglSebagian']]);
// 4.a basis data p7 + p9
chk('basis data', { jenis: 'STP', pasal: 'p9', tglTerbit: '2027-02-01' },
  [['2026-10-25', 100], ['2027-01-02', 50], ['2027-05-04', 25], ['2027-07-01', 0]]);
// 4.b PPS
chk('pps 1', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2027-01-01', pps: true },
  [['2027-01-31', 100], ['2027-02-28', 50], ['2027-03-01', 25], ['2027-12-31', 25], ['2028-01-01', 0]]);
chk('pps 2', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2027-11-30', pps: true },
  [['2027-12-31', 100], ['2028-01-01', 0]]);
// terbit tanggal 1: batas 1 bulan = akhir bulan itu (masukan lapangan, konsisten dengan contoh PPS)
chk('skpkb 1 Dec', { jenis: 'SKPKB', pasal: 'p13_2', tglTerbit: '2026-12-01' },
  [['2026-12-31', 100], ['2027-01-01', 50], ['2027-01-31', 50], ['2027-02-01', 25]]);
chk('p14_4 1 Dec', { jenis: 'STP', pasal: 'p14_4', tglTerbit: '2026-12-01' },
  [['2026-12-31', 90, 'tglSebagian'], ['2027-01-01', 75, 'tglSebagian']]);
chk('p14_3 1 Nov', { jenis: 'STP', pasal: 'p14_3', tglTerbit: '2026-11-01' },
  [['2026-11-30', 100], ['2026-12-01', 50], ['2026-12-31', 50], ['2027-01-01', 25]]);
// STP hasil pemeriksaan (Lampiran B): 90/75 tanpa syarat tanggal lapor/status SPT
const PE = (extra) => PSA.compute(Object.assign({ jenis: 'STP', pasal: 'p7', tglTerbit: '2026-12-09', tglUtama: '2026-12-10', statusSPT: 'N', gugatan: 'tidak', sanksi: 1e6 }, extra));
for (const [ex, exp, label] of [
  [{ asal: 'periksa', tglSebagian: '2026-12-20' }, 90, 'periksa nihil Des'],
  [{ asal: 'periksa', tglSebagian: '2027-01-09' }, 90, 'periksa nihil 1 bln'],
  [{ asal: 'periksa', tglSebagian: '2027-01-10' }, 75, 'periksa nihil >1 bln'],
  [{ asal: 'awas', tglSebagian: '2026-12-20' }, 0, 'awas nihil'],
  [{ asal: '', tglSebagian: '2026-12-20' }, 0, 'tidak tahu nihil'],
  [{ asal: 'periksa', statusSPT: 'KB', tglSebagian: '2026-12-20' }, 100, 'periksa KB pilih jalur A'],
  [{ asal: 'periksa', statusSPT: 'KB', tglTerbit: '2027-02-01', tglUtama: '2027-02-10', tglSebagian: '2027-02-15' }, 90, 'periksa KB 2027 pilih jalur B'],
  [{ asal: 'awas', statusSPT: 'KB', tglTerbit: '2027-02-01', tglUtama: '2027-02-10', tglSebagian: '2027-02-15' }, 50, 'awas KB 2027'],
]) { const r = PE(ex); const ok = r.pct === exp; ok ? pass++ : fail++; if (!ok) console.log('FAIL', label, r.pct, r.status); }
{ const r = PE({ asal: '', tglSebagian: '2026-12-20' }); const ok = r.alt && r.alt.pct === 90; ok ? pass++ : fail++; if (!ok) console.log('FAIL alt'); }
// excluded
const ex = PSA.compute({ jenis: 'STP', pasal: 'excl', tglTerbit: '2026-11-01' }); console.log('excl', ex.status);
console.log(PSA.parseNomor('00222/107/22/435/24'));
console.log(PSA.parseNomor(' 00007/206/24/011/26 '));
console.log(PSA.parseNomor('00001/677/25/011/26'));
console.log(PSA.addMonths('2026-01-31', 1), PSA.addMonths('2026-11-30', 1), PSA.addMonths('2026-12-16', 1));
console.log('pass', pass, 'fail', fail);
