# Sambung Seduh

Puzzle racik kopi. Sambung bahan sesuai resep, lalu sajikan.

![Layar judul](judul-preview.jpg)

Buka index.html di Chrome, lalu tekan Mulai. Untuk versi ZIP, ekstrak seluruh isi sebelum membuka index.html. Game dapat dimainkan offline.

## Cara bermain

Mode awal adalah Santai, tanpa batas waktu. Ketuk tombol Santai di kartu pesanan untuk tantangan waktu dengan tambahan 1 koin per pesanan.

Pemain baru langsung mendapat latihan singkat. Latihan bisa dilewati dan diulang lewat tombol Cara main di layar judul. Latihan tidak memberi koin dan tidak memengaruhi combo.

Usap petak dengan satu jari atau tahan tombol kiri mouse. Ikuti urutan ikon dari kiri ke kanan. Hanya petak yang berbagi sisi yang dapat disambung. Kembali satu petak untuk membatalkan langkah terakhir. Ikuti nomor dan panah di antara petak. Lepas saat tepi petak berubah menjadi emas.

Pada level 1, mulai di kiri atas, geser ke kanan satu petak lalu turun satu petak. Jalur lengkap yang salah memotong dua detik. Lepas di luar papan untuk membatalkan tanpa penalti. Mode Santai mematikan hitung mundur. Tombol bergambar angin mengurangi gerakan.

## Proyek

- puzzle.mjs berisi generator papan, validasi, timer dan skor. Level 1 menggunakan papan tetap. Level 2–5 memperkenalkan tiga resep awal. Level 6–20 memakai resep lanjutan dan mulai level 11 ada pengecoh tambahan. Level 21–30 berisi pesanan yang berubah, level 31–50 dua gelas dengan satu waktu: gelas pertama empat bahan, gelas kedua tiga bahan (31–40) atau empat bahan (41–50). Level 51–60 memakai resep lima bahan, level 61–70 menambah petak kosong yang tidak bisa dilewati, level 71–80 menggabungkan keduanya dengan sifat pelanggan. Batas waktu: 30 detik (1–5), 25 (6–10), 20 (11–30), 35 (31–50), 30 (51–80).
- game.js mengatur interaksi, gesture, UI, hasil dan progres lokal. Penyimpanan memakai kunci keburu. Data versi lama tidak dihapus.
- customer.mjs melenturkan gambar pelanggan secara utuh di kanvas (kepala condong, mengangguk, berkedip, tangan menekan meja) dan mengatur ekspresi Laras, Dimas, Nisa, Pak Joko, Bu Sari, Tara, Mbah Karto, dan Kirana serta merender gelas dengan Phaser 3. Ilustrasi enam menu ada di assets/menu.png. Versi ini memakai karakter clay, menggantikan rencana sprite Rubber Hose.
- index.html dan style.css memuat tata letak responsif, wajah pelanggan, dan papan.
- sw.js dan manifest.webmanifest membuat versi web bisa dipasang di HP dan dimainkan offline. Tombol Back di HP menjeda permainan, lalu kembali ke layar judul.
- kedai.mjs berisi barang di Hias kedai serta cerita pelanggan. Cerita terbuka setelah 2, 5, 9, 12, dan 15 pesanan per pelanggan.
- Setiap 10 level membuka satu barang baru di Hias kedai: pajangan, hiasan dinding, atau nampan. Warna dan motif nampan dibuat otomatis, jadi barang baru tidak pernah habis.
- Setiap 50 bintang membuka satu hadiah gratis di Hias kedai: suasana Sakura (50), Tepi laut (150), Salju (250), selain itu tatakan gelas baru tanpa batas.
- minuman.mjs menyusun gambar minuman dari lapisan resepnya. Bagian-bagiannya dirender oleh tools/minuman.py. Sembilan resep awal tetap memakai assets/menu.webp.
- cadangan.mjs mengubah progres menjadi kode teks dan sebaliknya (tombol panah di layar judul). Isi kode diperiksa dan dibatasi sebelum dipakai.
- Pesanan Hari Ini: satu papan yang sama untuk semua orang pada tanggal yang sama, hadiah 5 koin sekali sehari.
- tools/kedai.py merender latar kedai dari sudut pandang barista (pagi, senja, hujan, malam, sakura, laut, salju) dan tools/hiasan.py merender pajangan meja, keduanya dengan Blender 5.
- Petunjuk (ikon lampu) menyalakan jalur satu bahan demi satu bahan. Gratis di Santai, 5 detik saat memakai waktu.
- Mulai level 11 papan dipilih supaya punya jebakan, yaitu jalur yang cocok sampai hampir selesai lalu buntu. Tara, Mbah Karto, dan Kirana mulai datang di level 81–83. Setiap 80 level lima pelanggan berkumpul untuk pesta kecil.
- Petak emas ada di semua level mulai level 9, tetapi tidak di Hari Ini dan Kejar waktu. Papan selalu punya jalur lewat petak emas dan jalur biasa yang menghindarinya. Petaknya selalu di awal atau akhir jalur, karena petak emas di tengah justru menunjukkan jalannya. Di dua gelas, petak emas ada di gelas pertama.
- Jika browser menolak menyimpan, layar judul dan layar hasil memberi peringatan.
- Level tidak pernah habis. Mulai level 81 setiap 10 level menjadi bab baru dengan satu dari delapan tema bergiliran: resep ciptaan kedai, papan 20 petak, dua gelas, papan berlubang, sifat pelanggan, pesanan berubah, resep enam bahan, dan jam sibuk. Setiap putaran delapan tema sedikit lebih sulit sampai batas yang wajar. Nomor level yang sama selalu memberi papan yang sama.
- Peta menampilkan perjalanan pemain. Level berikutnya terbuka setelah level sebelumnya selesai. Tiga bintang untuk tanpa salah, tanpa petunjuk, dan mulai level 9 lewat petak emas. Dua bintang untuk paling banyak satu salah, selain itu satu bintang. Level kesepuluh setiap bab memberi hadiah 15 koin sekali. Main ulang hanya menghitung rekor dan bintang.
- cursor.mjs menampilkan kursor sarung tangan clay (assets/sarung.png) beserta efek arah, klik, usap, lepas dan match. Hanya muncul untuk mouse.
- sparks.mjs menggambar semua partikel di satu kanvas.
- Combo: pesanan berturut-turut tanpa salah. Mulai combo ke-2 ada bonus 20 poin per tingkat, maksimal 80. Mulai combo ke-3 tip bertambah 1 koin. Salah, waktu habis, atau keluar di tengah ronde memutus combo. Main ulang papan yang sudah selesai hanya menghitung rekor. Mode Santai tidak memberi bonus waktu.
- sound.mjs membuat musik latar dan semua efek suara langsung di browser tanpa berkas audio.
- build.mjs membundel modul ke app.js dan menyalin distribusi offline ke dist.
- Untuk membangun dari sumber, gunakan Node 22, npm ci, npm run build. Gunakan npm test untuk tes logika dan npm run test:browser untuk tes interaksi dengan Chrome terpasang.
- Pesanan berubah sekali saat sisa 15 detik (mode Santai: setelah 5 detik), menunggu usapan selesai. Dua gelas mendapat tambahan 50 poin dan tip dua kali lipat.
- Kejar waktu (di layar judul): pelanggan datang terus, waktu turun dari 30 ke 15 detik, dan sesi berakhir saat waktu habis. Mode ini selalu memakai waktu, juga saat Santai aktif. Rekornya terpisah.
- Sifat pelanggan muncul di level 11–20, 41–50, dan di Kejar waktu setelah 11 pesanan:
  - Laras, Si Pelupa: resep tertutup setelah 3 detik, ketuk untuk mengintip.
  - Dimas, Si Buru-buru: waktu dipotong 5 detik, minimal 15 detik.
  - Nisa, Si Perfeksionis: sekali salah langsung gagal. Di Kejar waktu, pelanggan berikutnya tetap datang.
  - Pak Joko, Si Langganan: memesan racikan terakhir yang berhasil disajikan. Resep tampil jika belum ada riwayat.
  - Bu Sari, Si Sultan: dua gelas, tip dua kali lipat.
  - Si Labil: siapa pun di level 21–30, pesanannya berubah sekali.


