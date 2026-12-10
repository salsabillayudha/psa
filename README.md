# Cek Potongan Sanksi Pajak

Alat bantu untuk Wajib Pajak mengecek berapa persen sanksi administratif yang bisa dihapus atau dikurangi lewat kebijakan **KEP-239/PJ/2026**, lalu membuat surat permohonan dan surat pernyataannya.

Semuanya jalan di browser. Tidak ada server, tidak ada data yang dikirim ke mana pun.

## Isi aplikasi

**Tanya-jawab.** WP menjawab 5–6 pertanyaan: nomor STP/SKP, tanggal terbit, penyebab sanksi, nilai sanksi, dan status pelunasan pokok. Hasilnya:

- persentase potongan dan rupiah yang tetap dibayar,
- satu syarat dengan tanggal batasnya,
- daftar potongan per periode (100/50/25% atau 90/75%),
- langkah pengajuan di Coretax.

**Surat otomatis.** Dari halaman hasil, WP mengisi identitas lalu mengunduh tiga file Word:

1. Surat permohonan (format Lampiran C.1 PMK 71/2026)
2. Surat pernyataan tidak mengajukan gugatan dan/atau upaya hukum lainnya (Lampiran F KEP-239)
3. Surat pernyataan sanksi timbul karena kekhilafan (Lampiran G KEP-239)

**Format kosong.** Untuk WP yang mau mengisi sendiri: tiga format Word (surat permohonan dan dua surat pernyataan) dengan nomor isian dan petunjuk pengisian. File jadinya juga ada di folder `template/`.

**Mode Excel.** Untuk banyak ketetapan sekaligus: unduh template, isi satu baris per SKP/STP, unggah, lalu unduh ZIP berisi surat untuk setiap baris.

## Struktur

```
index.html                 hasil build, file yang dibuka/di-hosting
src/page.html              tampilan dan logika halaman
src/engine.js              aturan KEP-239: tabel persentase, periode, pembaca nomor ketetapan
src/docgen.js              pembaca Excel dan pembuat dokumen Word
template/                  template Excel yang diunduh pengguna
scripts/build.js           menggabungkan semuanya jadi index.html
scripts/make_template.py   membuat template Excel
scripts/make_blanks.js     membuat format kosong surat (.docx) di template/
tests/engine.test.js       uji aturan terhadap contoh kasus di lampiran KEP-239
```

## Mengubah dan membangun ulang

```bash
npm install
npm test            # 111 pengecekan dari contoh kasus KEP-239
npm run template    # kalau kolom/daftar pilihan Excel diubah (butuh Python + openpyxl)
npm run build       # menghasilkan index.html
```

Aturan ada di `src/engine.js`. Pemetaan kode nomor ketetapan (digit 1 = jenis surat, digit 2–3 = jenis pajak) ada di objek `SURAT` dan `PAJAK` di file yang sama. Pemetaan ini perkiraan, jadi sesuaikan kalau ada kode yang berbeda.

## Menaruh online dengan GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → branch `main`, folder `/ (root)`. Halaman akan tersedia di `https://<username>.github.io/<nama-repo>/`.

## Catatan aturan

- Batas "1 bulan" dan "2 bulan" setelah terbit dihitung sampai tanggal yang sama di bulan berikutnya (contoh KEP: terbit 2 Desember, batas 2 Januari). Kalau surat terbit tanggal 1, dihitung per bulan kalender: terbit 1 Desember, batas 1 bulannya 31 Desember. Ini sesuai contoh SKPKB PPS di KEP dan masukan dari praktik lapangan.
- STP Pasal 19 ayat (2)/(3) yang terbit sebelum 8 Oktober 2026 tanpa keberatan: tabel KEP hanya menyebut ayat (1), slide sosialisasi DJP memasukkan ayat (2) dan (3). Aplikasi mengikuti slide dan memberi catatan.
- STP Pasal 7/8/9 yang terbit mulai 8 Oktober 2026 dari hasil pemeriksaan mengikuti Lampiran B: 90%/75% cukup dengan membayar 10%/25% sanksi, tanpa syarat tanggal lapor atau status SPT. Karena asal STP tidak terbaca dari nomornya, aplikasi menanyakannya. Jika jalur Lampiran A dan B sama-sama terpenuhi, yang ditampilkan persentase yang lebih tinggi dengan catatan untuk dikonfirmasi ke KPP.
- STP Pasal 14 ayat (3) yang terbit sebelum 8 Oktober 2026 tidak ada di tabel KEP, jadi ditampilkan tidak tercakup.

## Dasar hukum

- PMK 118 Tahun 2024 sebagaimana diubah dengan PMK 71 Tahun 2026
- Keputusan Direktur Jenderal Pajak Nomor KEP-239/PJ/2026

Hasil aplikasi ini perkiraan. Besaran final ditetapkan dalam surat keputusan Direktur Jenderal Pajak.
