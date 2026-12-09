import json, datetime, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter
from openpyxl.comments import Comment

L = json.load(open(os.path.join(ROOT,'template','lists.json')))
COLS = L['cols']
F = 'Arial'
INK = '121212'; RED = 'E3120B'; SLATE = '2E6F8E'; PALE = 'E3ECF0'
thin = Side(style='thin', color='C9D3D9')
B = Border(left=thin, right=thin, top=thin, bottom=thin)

# kolom: key -> (wajib, lebar, format, petunjuk singkat, penjelasan panjang)
META = {
 'no': ('', 7, None, 'No', 'Nomor urut bebas. Baris bertuliskan "Contoh" tidak diproses.'),
 'nama': ('*', 24, '@', 'Nama yang tanda tangan', 'Nama Wajib Pajak, Wakil, atau Kuasa yang menandatangani surat.'),
 'npwp': ('*', 20, '@', '16 digit', 'NPWP/NIK penandatangan, 16 digit. Kolom berformat teks agar angka 0 di depan tidak hilang.'),
 'jabatan': ('', 16, '@', 'Kosongkan jika OP', 'Jabatan Wakil/Kuasa (mis. Direktur). Kosongkan jika Wajib Pajak orang pribadi.'),
 'alamat': ('*', 30, '@', 'Alamat penandatangan', 'Alamat penandatangan.'),
 'telp': ('*', 15, '@', 'No. HP/telepon', 'Nomor telepon penandatangan.'),
 'selaku': ('*', 14, None, 'Pilih dari daftar', 'Wajib Pajak, Wakil, atau Kuasa. Jika Kuasa, Surat Kuasa Khusus otomatis masuk daftar lampiran.'),
 'wpNama': ('', 24, '@', 'Isi jika Wakil/Kuasa', 'Nama Wajib Pajak yang diwakili. Wajib jika bertindak sebagai Wakil/Kuasa.'),
 'wpNpwp': ('', 20, '@', '16 digit', 'NPWP Wajib Pajak yang diwakili.'),
 'wpAlamat': ('', 30, '@', 'Alamat WP', 'Alamat Wajib Pajak yang diwakili.'),
 'noSurat': ('', 18, '@', 'Nomor surat WP', 'Nomor surat permohonan sesuai administrasi Wajib Pajak. Boleh kosong untuk WP orang pribadi.'),
 'tempat': ('*', 12, '@', 'Kota', 'Tempat surat ditandatangani.'),
 'tglSurat': ('*', 13, 'DD/MM/YYYY', 'dd/mm/yyyy', 'Tanggal surat ditandatangani. Kosong = tanggal hari ini.'),
 'kpp': ('*', 26, '@', 'Tanpa kata "KPP"', 'Nama KPP tempat terdaftar, mis. "Pratama Jakarta Setiabudi Tiga".'),
 'kppAlamat': ('', 30, '@', 'Alamat KPP', 'Alamat KPP tempat terdaftar.'),
 'jenis': ('*', 11, None, 'Pilih', 'STP, SKPKB, SKPKBT, SKP PBB, atau STP PBB. Kosong = dibaca dari kode nomor ketetapan.'),
 'nomor': ('*', 21, '@', '00001/107/25/011/26', 'Nomor SKP/STP persis seperti di dokumen/Coretax. Satu baris = satu ketetapan (1 permohonan untuk 1 SKP/STP).'),
 'tglTerbit': ('*', 13, 'DD/MM/YYYY', 'dd/mm/yyyy', 'Tanggal terbit SKP/STP.'),
 'jenisPajak': ('', 14, '@', 'mis. PPN', 'Jenis pajak, mis. PPN, PPh Badan, PPh Pasal 21. Kosong = dibaca dari kode nomor ketetapan.'),
 'masa': ('*', 20, '@', 'Masa Pajak Agustus 2026', 'Tulis "Masa Pajak Agustus 2026" atau "Tahun Pajak 2025".'),
 'pasal': ('*', 40, None, 'Pilih dari daftar', 'Penyebab sanksi. Cocokkan pasal dalam kurung dengan dasar penagihan di SKP/STP. Menentukan skema dan persentase.'),
 'sanksi': ('*', 16, '#,##0', 'Rupiah', 'Sanksi yang BELUM dibayar. Hanya sanksi belum dibayar yang bisa dikurangi/dihapus.'),
 'pokok': ('', 16, '#,##0', 'Rupiah', 'Pokok pajak dalam ketetapan, atau PBB terutang untuk PBB. Dipakai di teks surat.'),
 'tglUtama': ('*', 15, 'DD/MM/YYYY', 'dd/mm/yyyy', 'Pasal 7/8/9: tanggal SPT (atau pembetulan) disampaikan. Sanksi lain: tanggal pokok pajak (atau utang pajak jika keberatan) dilunasi. Tidak perlu untuk Pasal 14 ayat (4).'),
 'tglSebagian': ('', 15, 'DD/MM/YYYY', 'dd/mm/yyyy', 'Hanya jika SPT/pokok sudah beres sebelum 8 Okt 2026, atau sanksi Pasal 14 ayat (4): tanggal bayar 10% (atau 25%) dari sanksi.'),
 'statusSPT': ('', 12, None, 'Pilih', 'Untuk Pasal 7 ayat (1): status SPT. Kebijakan SPT yang disampaikan mulai 8 Okt 2026 hanya untuk SPT kurang bayar.'),
 'keberatan': ('', 18, None, 'Pilih', 'Status keberatan atas SKP (atau SKP terkait untuk STP Pasal 19). SKP yang diajukan keberatan tidak bisa dimohonkan.'),
 'pps': ('', 10, None, 'Ya/Tidak', 'Ya jika SKPKB terkait Program Pengungkapan Sukarela (harta kurang diungkap). Batas pelunasan sampai 31 Des 2027.'),
 'asal': ('', 16, None, 'Pilih', 'Khusus STP Pasal 7/8/9 yang terbit mulai 8 Okt 2026: Pemeriksaan atau Pengawasan (AR). STP hasil pemeriksaan bisa dapat 90%/75% cukup dengan membayar 10%/25% sanksi.'),
 'gugatan': ('*', 20, None, 'Pilih', 'Upaya hukum harus tidak diajukan, atau sudah dicabut. Jika dicabut, surat pernyataan tidak gugatan diganti surat pencabutan.'),
 'pctManual': ('', 12, '0', 'Kosongkan', 'Kosongkan agar dihitung otomatis dari tanggal-tanggal di atas. Isi hanya jika ingin menimpa (mis. 90).'),
 'nop': ('', 22, '@', 'Khusus PBB', 'Nomor Objek Pajak, khusus PBB.'),
 'nopAlamat': ('', 26, '@', 'Khusus PBB', 'Alamat letak objek pajak, khusus PBB.'),
 'alasan': ('', 34, '@', 'Kosong = otomatis', 'Alasan permohonan. Kosong = dibuatkan otomatis sesuai skema KEP-239.'),
 'uraian': ('', 34, '@', 'Kosong = otomatis', 'Isian (13) surat pernyataan kekhilafan. Kosong = dibuatkan otomatis.'),
 'lampiran': ('', 28, '@', 'Pisahkan dengan ;', 'Lampiran tambahan di luar yang otomatis, pisahkan dengan titik koma.'),
}
GROUPS = [('Penandatangan', 'nama', 'selaku', SLATE), ('Wajib Pajak (jika Wakil/Kuasa)', 'wpNama', 'wpAlamat', '5B8FA8'),
          ('Surat permohonan', 'noSurat', 'kppAlamat', INK), ('Ketetapan', 'jenis', 'pokok', RED),
          ('Untuk hitung persentase otomatis', 'tglUtama', 'pctManual', '7A4E9C'), ('PBB', 'nop', 'nopAlamat', '4E7A3C'),
          ('Isi surat (opsional)', 'alasan', 'lampiran', '6B6B6B')]
LISTS = {
 'selaku': ['Wajib Pajak', 'Wakil', 'Kuasa'],
 'jenis': ['STP', 'SKPKB', 'SKPKBT', 'SKP PBB', 'STP PBB'],
 'pasal': L['pasal'],
 'statusSPT': ['Kurang Bayar', 'Nihil', 'Lebih Bayar'],
 'keberatan': ['Tidak diajukan', 'Diajukan', 'Diajukan, lalu dicabut', 'Diajukan, tidak dipertimbangkan'],
 'pps': ['Ya', 'Tidak'],
 'asal': ['Pengawasan (AR)', 'Pemeriksaan'],
 'gugatan': ['Tidak mengajukan', 'Diajukan, sudah dicabut'],
}
keys = [k for k, _ in COLS]
col = {k: i + 1 for i, k in enumerate(keys)}
N = 100; FIRST = 6; LAST = FIRST + N - 1

wb = Workbook()
# ---------- Isi Data ----------
ws = wb.active; ws.title = 'Isi Data'
ws.sheet_view.zoomScale = 90
ws['A1'] = 'Data Permohonan Pengurangan/Penghapusan Sanksi Administratif — KEP-239/PJ/2026'
ws['A1'].font = Font(name=F, size=14, bold=True, color=INK)
ws['A2'] = 'Satu baris = satu SKP/STP. Kolom bertanda * wajib. Baris "Contoh" tidak ikut diproses. Simpan sebagai .xlsx lalu unggah di halaman Kalkulator PSA.'
ws['A2'].font = Font(name=F, size=9, italic=True, color='555555')
ws.row_dimensions[1].height = 24
# group header row 3
for name, a, b, color in GROUPS:
    c1, c2 = col[a], col[b]
    ws.merge_cells(start_row=3, start_column=c1, end_row=3, end_column=c2)
    c = ws.cell(row=3, column=c1, value=name)
    c.font = Font(name=F, size=10, bold=True, color='FFFFFF'); c.alignment = Alignment(horizontal='left', vertical='center', indent=1)
    for cc in range(c1, c2 + 1): ws.cell(row=3, column=cc).fill = PatternFill('solid', fgColor=color)
ws.cell(row=3, column=1).fill = PatternFill('solid', fgColor=INK)
# header row 4, hint row 5? -> header row 4, petunjuk row 5, contoh row 5? use: 4 header, 5 contoh
ws.row_dimensions[3].height = 20; ws.row_dimensions[4].height = 42
for k, h in COLS:
    m = META[k]; c = ws.cell(row=4, column=col[k], value=h + (' *' if m[0] else ''))
    c.font = Font(name=F, size=10, bold=True, color=INK); c.fill = PatternFill('solid', fgColor=PALE)
    c.alignment = Alignment(wrap_text=True, vertical='center'); c.border = B
    c.comment = Comment(m[4], 'Template PSA'); c.comment.width = 260; c.comment.height = 110
    ws.column_dimensions[get_column_letter(col[k])].width = m[1]

ex = {'no': 'Contoh', 'nama': 'Budi Santoso', 'npwp': '3171234567890001', 'jabatan': 'Direktur', 'alamat': 'Jl. Tebet Raya No. 10, Jakarta Selatan',
      'telp': '081234567890', 'selaku': 'Wakil', 'wpNama': 'PT Contoh Sejahtera', 'wpNpwp': '0012345678912000', 'wpAlamat': 'Jl. Contoh Kav. 5, Jakarta Selatan',
      'noSurat': '001/CS/XII/2026', 'tempat': 'Jakarta', 'tglSurat': datetime.date(2026, 12, 10), 'kpp': 'Pratama Jakarta Contoh', 'kppAlamat': 'Jl. Contoh No. 1, Jakarta Selatan',
      'jenis': 'SKPKB', 'nomor': '00007/206/24/011/26', 'tglTerbit': datetime.date(2026, 11, 16), 'jenisPajak': 'PPh Badan', 'masa': 'Tahun Pajak 2024',
      'pasal': L['pasal'][8], 'sanksi': 15000000, 'pokok': 100000000, 'tglUtama': datetime.date(2026, 12, 8),
      'keberatan': 'Tidak diajukan', 'pps': 'Tidak', 'gugatan': 'Tidak mengajukan'}
grey = PatternFill('solid', fgColor='EFEFEF'); yellow = PatternFill('solid', fgColor='FFF6D5')
for k in keys:
    m = META[k]; c = ws.cell(row=5, column=col[k], value=ex.get(k))
    c.font = Font(name=F, size=10, italic=True, color='6B6B6B'); c.fill = grey; c.border = B
    if m[2]: c.number_format = m[2]
    c.alignment = Alignment(vertical='top')
    for r in range(FIRST, LAST + 1):
        d = ws.cell(row=r, column=col[k]); d.font = Font(name=F, size=10); d.border = B
        d.fill = yellow if k != 'no' else PatternFill(None)
        if m[2]: d.number_format = m[2]
        d.alignment = Alignment(vertical='top', wrap_text=k in ('alamat', 'wpAlamat', 'kppAlamat', 'alasan', 'uraian', 'lampiran', 'pasal'))
for r in range(FIRST, LAST + 1): ws.cell(row=r, column=1, value=r - FIRST + 1).alignment = Alignment(horizontal='center', vertical='top')
ws.freeze_panes = 'C6'

# ---------- Daftar (lists) ----------
dl = wb.create_sheet('Daftar')
for j, (k, vals) in enumerate(LISTS.items()):
    dl.cell(row=1, column=j + 1, value=k).font = Font(name=F, bold=True)
    for i, v in enumerate(vals): dl.cell(row=i + 2, column=j + 1, value=v).font = Font(name=F)
    letter = get_column_letter(j + 1)
    dv = DataValidation(type='list', formula1="=Daftar!$%s$2:$%s$%d" % (letter, letter, len(vals) + 1), allow_blank=True,
                        showErrorMessage=k != 'pasal', errorTitle='Pilih dari daftar', error='Gunakan pilihan dari daftar.')
    ws.add_data_validation(dv)
    cl = get_column_letter(col[k]); dv.add('%s5:%s%d' % (cl, cl, LAST))
    dl.column_dimensions[letter].width = 60 if k == 'pasal' else 26
dl.sheet_state = 'hidden'
# date validation
for k in ('tglSurat', 'tglTerbit', 'tglUtama', 'tglSebagian'):
    dv = DataValidation(type='date', operator='greaterThan', formula1='DATE(2010,1,1)', allow_blank=True,
                        showErrorMessage=True, errorTitle='Tanggal', error='Isi tanggal, format dd/mm/yyyy.')
    ws.add_data_validation(dv); cl = get_column_letter(col[k]); dv.add('%s6:%s%d' % (cl, cl, LAST))

# ---------- Petunjuk ----------
pj = wb.create_sheet('Petunjuk', 0)
pj.sheet_view.showGridLines = False
pj.column_dimensions['A'].width = 3; pj.column_dimensions['B'].width = 36; pj.column_dimensions['C'].width = 9; pj.column_dimensions['D'].width = 92
r = 2
def put(text, size=10, bold=False, color=INK, italic=False, col_=2, merge=True, h=None):
    global r
    c = pj.cell(row=r, column=col_, value=text); c.font = Font(name=F, size=size, bold=bold, color=color, italic=italic)
    c.alignment = Alignment(wrap_text=True, vertical='top')
    if merge: pj.merge_cells(start_row=r, start_column=col_, end_row=r, end_column=4)
    if h: pj.row_dimensions[r].height = h
    r += 1
put('Template Permohonan Pengurangan/Penghapusan Sanksi Administratif', 16, True, h=26)
put('Dasar: PMK 118/2024 s.t.d.d. PMK 71/2026 dan KEP-239/PJ/2026. Hasilnya: Surat Permohonan, Surat Pernyataan Tidak Mengajukan Gugatan dan/atau Upaya Hukum Lainnya, dan Surat Pernyataan Sanksi Timbul karena Kekhilafan, format .docx.', 10, color='444444', h=30)
r += 1
put('Cara pakai', 12, True, RED)
steps = ['Buka sheet "Isi Data". Satu baris untuk satu SKP/STP, karena 1 permohonan hanya untuk 1 ketetapan.',
         'Isi sel kuning. Kolom bertanda * wajib. Arahkan kursor ke judul kolom untuk melihat penjelasannya.',
         'Baris abu-abu "Contoh" boleh dibiarkan; baris itu tidak ikut diproses.',
         'Tanggal ditulis dd/mm/yyyy. NPWP dan nomor ketetapan sudah berformat teks.',
         'Simpan sebagai .xlsx, lalu unggah di halaman Kalkulator PSA, bagian "Buat dokumen dari Excel".',
         'Halaman akan menghitung persentase tiap baris, menandai baris yang belum lengkap, lalu membuat file ZIP berisi dokumen per ketetapan.',
         'Cetak dan tanda tangani. Kedua surat pernyataan ditandatangani di atas meterai Rp10.000. Di Coretax, surat permohonan dibuat oleh sistem (Create PDF); surat pernyataan diunggah di menu Dokumen.']
for i, s in enumerate(steps, 1):
    pj.cell(row=r, column=2, value='%d.' % i).font = Font(name=F, size=10, bold=True)
    pj.cell(row=r, column=2).alignment = Alignment(horizontal='right', vertical='top')
    c = pj.cell(row=r, column=3, value=s); c.font = Font(name=F, size=10); c.alignment = Alignment(wrap_text=True, vertical='top')
    pj.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4); pj.row_dimensions[r].height = 28 if len(s) > 95 else 16; r += 1
r += 1
put('Hal yang sering terlewat', 12, True, RED)
for s in ['Pokok pajak (atau utang pajak, jika SKP diajukan keberatan) harus sudah lunas sebelum permohonan diajukan. Pembayaran dihitung ke pokok lebih dulu.',
          'Hanya sanksi yang belum dibayar yang bisa dikurangi atau dihapus.',
          'Persentase ditentukan oleh tanggal bayar (atau tanggal lapor SPT), bukan tanggal permohonan. Bayar dulu sebelum batasnya; permohonan boleh menyusul sampai 1 Oktober 2028. Maksimal 2 kali per ketetapan; denda PBB hanya 1 kali.',
          'Sanksi STP Pasal 25 ayat (9), Pasal 27 ayat (5d), dan Pasal 27 ayat (5f) UU KUP tidak bisa diajukan.',
          'Batas "1 bulan/2 bulan setelah terbit" dihitung sampai tanggal yang sama di bulan berikutnya; jika surat terbit tanggal 1, sampai akhir bulan.']:
    c = pj.cell(row=r, column=2, value='•  ' + s); c.font = Font(name=F, size=10); c.alignment = Alignment(wrap_text=True, vertical='top')
    pj.merge_cells(start_row=r, start_column=2, end_row=r, end_column=4); pj.row_dimensions[r].height = 28 if len(s) > 120 else 16; r += 1
r += 1
put('Penjelasan kolom', 12, True, RED)
for j, t in enumerate(['Kolom', 'Wajib', 'Isi']):
    c = pj.cell(row=r, column=2 + j, value=t); c.font = Font(name=F, size=10, bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor=INK)
r += 1
for k, h in COLS:
    if k == 'no': continue
    m = META[k]
    vals = [h, 'Ya' if m[0] else '', m[4]]
    for j, v in enumerate(vals):
        c = pj.cell(row=r, column=2 + j, value=v); c.font = Font(name=F, size=10, bold=(j == 0)); c.alignment = Alignment(wrap_text=True, vertical='top')
        c.border = Border(bottom=thin)
    pj.row_dimensions[r].height = 15 * max(1, -(-len(m[4]) // 88)); r += 1
r += 1
put('Template ini alat bantu. Persentase final ditentukan dalam surat keputusan Direktur Jenderal Pajak.', 9, italic=True, color='6B6B6B')
wb.active = 0
wb.save(os.path.join(ROOT,'template','Template_Permohonan_PSA_KEP-239.xlsx'))
print('ok', LAST)
