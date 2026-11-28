/* Pustaka bawaan Template Loker Shelter
 * Disusun dari 60-an poster di D:\2. FLYER dan template PPT edited 12052026templateupdatev2.
 * Ejaan sudah dirapikan (pirma -> prima, Berpengaman -> Berpengalaman, dst).
 * Placeholder: {Area} = area huruf judul, {AREA} = area apa adanya, {KLIEN} = nama klien, {POSISI} = posisi.
 */
window.TL_DATA = (function () {
  const LINKS = {
    labour: 'https://bit.ly/FormPelamarLabour',
    backoffice: 'https://bit.ly/FormPelamarBackOffice',
    central: 'https://bit.ly/FormShelterCentral',
  };
  const CATS = [
    { id: 'labour', name: 'Labour', hint: 'Operator, helper gudang, mekanik, produksi' },
    { id: 'backoffice', name: 'Back Office', hint: 'Admin, staff, marketing, HR, finance' },
    { id: 'central', name: 'Security, CS, Driver', hint: 'Satpam, cleaning service, driver, helper driver' },
  ];

  const PHOTOS = [
    { id: 'driver_pria', name: 'Driver / Logistik Pria' },
    { id: 'driver_wanita', name: 'Logistik / Kurir Wanita' },
    { id: 'pabrik_pria', name: 'Pabrik / Gudang Pria' },
    { id: 'produksi_wanita', name: 'Produksi Wanita' },
    { id: 'operator_wanita', name: 'Operator Wanita (Studio)' },
    { id: 'kantor_pria', name: 'Kantor Pria (Jas)' },
    { id: 'kantor_pria2', name: 'Kantor Pria (Laptop)' },
    { id: 'kantor_wanita', name: 'Kantor Wanita' },
    { id: 'security_pria', name: 'Security Pria' },
    { id: 'security_wanita', name: 'Security Wanita' },
    { id: 'cs_pria', name: 'Cleaning Service Pria' },
    { id: 'cs_wanita', name: 'Cleaning Service Wanita' },
    { id: 'fnb', name: 'F&B / Barista' },
  ];

  // j(id, posisi, kategori, foto, kualifikasi[], alias[])
  function j(id, posisi, cat, photo, q, alias) { return { id, posisi, cat, photo, q, alias: alias || [], builtin: true }; }

  const JOBS = [
    // ---------- SECURITY, CS, DRIVER (FormShelterCentral)
    j('driver_b1', 'DRIVER B1', 'central', 'driver_pria', [
      'Pendidikan min SMP', 'Memiliki fisik yang kuat dan prima', 'Bisa diarahkan dengan baik',
      'Usia maksimal 40 tahun', 'Memiliki SIM B1/Umum', 'Penempatan {KLIEN} {Area}'], ['driver', 'sopir', 'supir', 'b1', 'truk']),
    j('driver_b1_exp', 'DRIVER B1 (BERPENGALAMAN)', 'central', 'driver_pria', [
      'Pendidikan min SMP', 'Memiliki fisik yang kuat dan prima', 'Usia minimal 30 tahun',
      'Memiliki pengalaman sebagai Driver', 'Wajib memiliki SIM B1/Umum'], ['driver', 'sopir', 'b1', 'pengalaman']),
    j('helper_driver', 'HELPER DRIVER', 'central', 'driver_pria', [
      'Laki-laki', 'Usia 20 – 35 tahun', 'Pendidikan min SMA/SMK', 'Memiliki fisik yang kuat dan prima',
      'Mampu bekerja secara tim maupun individu'], ['helper', 'kenek', 'driver', 'kernet']),
    j('driver_sima', 'DRIVER', 'central', 'driver_pria', [
      'Pendidikan min SMP', 'Memiliki fisik yang kuat dan prima', 'Memiliki SIM A aktif',
      'Sehat jasmani, tidak buta warna dan kuat mengangkat barang berat', 'Jujur dan bertanggung jawab'], ['driver', 'sopir', 'sim a', 'mobil']),
    j('helper', 'HELPER', 'central', 'driver_pria', [
      'Pendidikan min SMP', 'Memiliki fisik yang kuat dan prima', 'Mampu bekerja secara tim maupun individu',
      'Sehat jasmani, tidak buta warna dan kuat mengangkat barang berat', 'Jujur dan bertanggung jawab'], ['helper', 'kenek']),
    j('kurir', 'KURIR MOTOR', 'central', 'driver_wanita', [
      'Laki-laki usia maksimal 40 tahun', 'Pendidikan min SMP', 'Memiliki KTP & SIM C',
      'Memiliki motor pribadi', 'Memiliki HP Android min RAM 3 GB'], ['kurir', 'courier', 'ekspedisi', 'expedisi', 'motor']),
    j('security', 'SECURITY', 'central', 'security_pria', [
      'Pendidikan Minimal SMA/SMK', 'Berpengalaman sebagai Security', 'Usia maksimal 45 tahun',
      'Memiliki KTA Satpam aktif', 'Memiliki Ijazah Gada Pratama'], ['security', 'satpam', 'keamanan', 'satuan pengamanan']),
    j('security_wanita', 'SECURITY WANITA', 'central', 'security_wanita', [
      'Pendidikan Minimal SMA/SMK', 'Usia maksimal 35 tahun', 'Memiliki KTA Satpam aktif',
      'Memiliki Ijazah Gada Pratama', 'Memiliki tinggi dan berat badan ideal'], ['security', 'satpam', 'wanita', 'secwan', 'perempuan']),
    j('leader_security', 'LEADER SECURITY', 'central', 'security_pria', [
      'Pendidikan Minimal SMA/SMK', 'Berpengalaman sebagai Security', 'Usia maksimal 45 tahun',
      'Memiliki KTA Satpam aktif', 'Memiliki Ijazah Gada Madya'], ['leader', 'danru', 'komandan', 'security', 'satpam']),
    j('spv_security', 'SUPERVISOR OPERASIONAL', 'central', 'security_pria', [
      'Pendidikan Minimal SMA/SMK', 'Berpengalaman sebagai Leader/Chief Security', 'Usia maksimal 45 tahun',
      'Memiliki KTA Satpam aktif', 'Minimal Ijazah Gada Madya (Gada Pratama jika berpengalaman di industri outsourcing)'], ['supervisor', 'spv', 'operasional', 'security', 'chief']),
    j('cleaning', 'CLEANING SERVICE', 'central', 'cs_pria', [
      'Pendidikan min SLTA', 'Usia maksimal 45 tahun', 'Memiliki KTP & SIM C',
      'Memiliki motor pribadi', 'Memiliki HP Android min RAM 4 GB'], ['cleaning', 'cs', 'office boy', 'ob', 'kebersihan', 'cleaner']),
    j('cleaning_wanita', 'CLEANING SERVICE WANITA', 'central', 'cs_wanita', [
      'Pendidikan min SLTA', 'Wanita usia maksimal 47 tahun', 'Memiliki KTP',
      'Berpengalaman di bidangnya', 'Disiplin dan bertanggung jawab'], ['cleaning', 'cs', 'wanita', 'office girl', 'og', 'perempuan']),
    j('gardener', 'GARDENER', 'central', 'cs_pria', [
      'Pendidikan min SLTA', 'Usia maksimal 45 tahun', 'Memiliki KTP & SIM C',
      'Memiliki motor pribadi', 'Memiliki pengalaman sebagai CS/Gardener'], ['gardener', 'tukang kebun', 'taman']),

    // ---------- LABOUR (FormPelamarLabour)
    j('op_produksi', 'OPERATOR PRODUKSI', 'labour', 'operator_wanita', [
      'Perempuan usia 18 – 40 tahun', 'Pendidikan minimal SMA', 'Bersedia bekerja dengan sistem shift',
      'Jujur dan bertanggung jawab'], ['operator', 'produksi', 'pabrik', 'buruh']),
    j('op_assembly', 'OPERATOR ASSEMBLY', 'labour', 'pabrik_pria', [
      'Laki-laki usia 20 – 30 tahun', 'Pendidikan min SMA/SMK', 'Memiliki pengalaman di bidang perakitan',
      'Bersedia bekerja secara shift', 'Mampu bekerja secara tim'], ['assembly', 'perakitan', 'rakit', 'operator']),
    j('op_forklift', 'OPERATOR FORKLIFT', 'labour', 'pabrik_pria', [
      'Laki-laki', 'Pendidikan min SMA/SMK', 'Memiliki pengalaman di bidangnya',
      'Wajib memiliki SIO Forklift', 'Dapat bekerja sama dengan tim', 'Bersedia bekerja dengan sistem shift'], ['forklift', 'operator', 'sio']),
    j('op_sewing', 'OPERATOR SEWING', 'labour', 'produksi_wanita', [
      'Laki-laki/Perempuan', 'Usia 18 – 45 tahun', 'Pendidikan min SMP/SMA/SMK', 'Memiliki pengalaman di bidangnya',
      'Memiliki keterampilan menjahit cepat dan presisi sesuai standar industri'], ['sewing', 'jahit', 'penjahit', 'garment', 'garmen']),
    j('op_gudang', 'OPERATOR GUDANG', 'labour', 'pabrik_pria', [
      'Pendidikan SMA/SMK', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki pengalaman di bidangnya',
      'Mampu bekerja secara tim'], ['gudang', 'warehouse', 'operator']),
    j('helper_gudang', 'HELPER GUDANG', 'labour', 'pabrik_pria', [
      'Pendidikan SMA/SMK', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki fisik yang kuat dan prima',
      'Mampu bekerja secara tim'], ['helper', 'gudang', 'warehouse', 'loading']),
    j('op_maintenance', 'OPERATOR MAINTENANCE', 'labour', 'pabrik_pria', [
      'Pendidikan min SMA/SMK', 'Laki-laki usia maksimal 35 tahun', 'Memiliki pemahaman di bidang kelistrikan',
      'Memiliki pengalaman di bidangnya lebih disukai'], ['maintenance', 'listrik', 'kelistrikan', 'teknisi']),
    j('checker', 'CHECKER', 'labour', 'pabrik_pria', [
      'Pendidikan Minimal D3/S1', 'Laki-laki usia maksimal 35 tahun', 'Memiliki pengalaman sebagai Checker/Admin',
      'Teliti dan berorientasi pada target'], ['checker', 'qc', 'pemeriksa']),
    j('mekanik', 'MEKANIK', 'labour', 'pabrik_pria', [
      'Laki-laki usia 18 – 35 tahun', 'Pendidikan min SMK/D3 Teknik Mesin/Otomotif', 'Memiliki pengalaman di bidangnya min 1 tahun',
      'Mampu menggunakan alat ukur & tools workshop', 'Mampu bekerja dalam tim'], ['mekanik', 'mechanic', 'teknisi', 'bengkel', 'otomotif']),
    j('ev_mekanik', 'EV MEKANIK', 'labour', 'pabrik_pria', [
      'Pendidikan Minimal SMK Jurusan Otomotif', 'Laki-laki usia maksimal 35 tahun', 'Memiliki pemahaman di bidang mekanik',
      'Memiliki pengalaman di bidangnya lebih disukai'], ['ev', 'mekanik', 'motor listrik', 'otomotif']),
    j('customer_service', 'CUSTOMER SERVICE', 'labour', 'pabrik_pria', [
      'Pendidikan Minimal SMA/SMK', 'Laki-laki usia maksimal 35 tahun', 'Memiliki pemahaman di bidang kelistrikan',
      'Memiliki pengalaman di bidangnya lebih disukai'], ['customer service', 'service', 'pelayanan']),

    // ---------- BACK OFFICE (FormPelamarBackOffice)
    j('admin_gudang', 'ADMIN GUDANG', 'backoffice', 'pabrik_pria', [
      'Pendidikan Minimal S1', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki pengalaman di bidangnya',
      'Mampu bekerja secara tim'], ['admin', 'gudang', 'warehouse', 'inventory', 'stok']),
    j('admin_produksi', 'ADMIN PRODUKSI', 'backoffice', 'pabrik_pria', [
      'Pendidikan Minimal S1', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki pengalaman di bidangnya',
      'Mampu bekerja secara tim'], ['admin', 'produksi', 'ppic']),
    j('admin_accounting', 'ADMIN ACCOUNTING', 'backoffice', 'kantor_wanita', [
      'Pendidikan Minimal S1 Akuntansi', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki pengalaman di bidangnya',
      'Menguasai Microsoft Office', 'Mampu bekerja secara tim'], ['admin', 'accounting', 'akuntansi', 'akunting']),
    j('admin_finance', 'ADMIN FINANCE', 'backoffice', 'kantor_wanita', [
      'Pendidikan D3/S1 Akuntansi', 'Usia maksimal 35 tahun', 'Menguasai Microsoft Office',
      'Memiliki pengalaman 1–2 tahun di bidangnya'], ['admin', 'finance', 'keuangan', 'kasir']),
    j('admin_marketing', 'ADMIN MARKETING', 'backoffice', 'kantor_wanita', [
      'Pendidikan D3/S1', 'Usia maksimal 35 tahun', 'Menguasai Microsoft Office',
      'Menguasai strategi pemasaran & media sosial'], ['admin', 'marketing', 'pemasaran', 'sosmed']),
    j('general_admin', 'GENERAL ADMIN', 'backoffice', 'kantor_wanita', [
      'Pendidikan SMA/D3 Jurusan Administrasi/Manajemen', 'Usia maksimal 33 tahun', 'Pengalaman min 2 tahun sebagai Admin/Customer Service',
      'Terbiasa menggunakan Microsoft Office', 'Siap bekerja dalam target'], ['admin', 'administrasi', 'general']),
    j('staff_ga', 'STAFF GENERAL AFFAIR', 'backoffice', 'kantor_pria', [
      'Pendidikan Minimal D3/S1', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Bersedia bekerja secara tim',
      'Memiliki pengalaman sebagai General Affair', 'Memiliki SIM A lebih disukai'], ['general affair', 'ga', 'staff', 'umum']),
    j('op_ga', 'OPERATOR GENERAL AFFAIR', 'backoffice', 'kantor_pria', [
      'Pendidikan Minimal SMA', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Bersedia bekerja secara tim',
      'Memiliki pengalaman sebagai General Affair', 'Memiliki SIM A lebih disukai'], ['general affair', 'ga', 'operator']),
    j('staff_impor', 'STAFF IMPOR', 'backoffice', 'kantor_wanita', [
      'Pendidikan D3/S1', 'Usia maksimal 35 tahun', 'Menguasai Microsoft Office',
      'Berpengalaman di bidang yang sama'], ['impor', 'import', 'ekspor', 'exim', 'staff']),
    j('marketing_b2b', 'MARKETING B2B', 'backoffice', 'kantor_pria', [
      'Pendidikan Minimal D3/S1', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Bersedia bekerja secara mobile',
      'Memiliki pengalaman sebagai Marketing', 'Jujur dan bertanggung jawab'], ['marketing', 'sales', 'b2b', 'pemasaran']),
    j('hr_recruitment', 'HR RECRUITMENT', 'backoffice', 'kantor_pria2', [
      'Pendidikan min S1', 'Laki-laki usia maksimal 35 tahun', 'Berpengalaman sebagai HR min 1 tahun',
      'Mahir menggunakan Ms Office', 'Terbiasa dengan mass hiring', 'Domisili {Area}'], ['hr', 'hrd', 'recruitment', 'rekrutmen', 'personalia']),
    j('cs_office', 'CUSTOMER SERVICE (KANTOR)', 'backoffice', 'kantor_pria2', [
      'Pendidikan Minimal D3/S1', 'Laki-laki usia maksimal 35 tahun', 'Memiliki pengalaman sebagai Customer Service',
      'Jujur dan bertanggung jawab'], ['customer service', 'cs', 'pelayanan', 'front office']),
  ];

  // Rekomendasi kualifikasi per kelompok (diambil dari pola seluruh poster)
  const SUGGEST = {
    'Pendidikan': [
      'Pendidikan min SMP', 'Pendidikan min SMA/SMK', 'Pendidikan min SLTA', 'Pendidikan min SMP/SMA/SMK',
      'Pendidikan Minimal D3/S1', 'Pendidikan Minimal S1', 'Pendidikan D3/S1 Akuntansi',
      'Pendidikan min SMK Jurusan Otomotif/Mesin', 'Pendidikan SMA/D3 Jurusan Administrasi/Manajemen'],
    'Usia & Gender': [
      'Laki-laki', 'Perempuan', 'Laki-laki/Perempuan', 'Usia maksimal 35 tahun', 'Usia maksimal 40 tahun',
      'Usia maksimal 45 tahun', 'Usia 18 – 40 tahun', 'Usia 20 – 35 tahun', 'Usia minimal 30 tahun', 'Domisili {Area}'],
    'Pengalaman': [
      'Memiliki pengalaman di bidangnya', 'Memiliki pengalaman di bidangnya lebih disukai',
      'Memiliki pengalaman min 1 tahun di bidangnya', 'Memiliki pengalaman sebagai {Posisi}',
      'Fresh graduate dipersilakan melamar', 'Berpengalaman sebagai Security', 'Berpengalaman di industri outsourcing'],
    'Dokumen & SIM': [
      'Memiliki KTP', 'Memiliki KTP & SIM C', 'Memiliki SIM A aktif', 'Memiliki SIM A lebih disukai',
      'Memiliki SIM B1/Umum', 'Wajib memiliki SIM B1/Umum', 'Wajib memiliki SIO Forklift',
      'Memiliki KTA Satpam aktif', 'Memiliki Ijazah Gada Pratama', 'Memiliki Ijazah Gada Madya',
      'Memiliki motor pribadi', 'Memiliki HP Android min RAM 4 GB'],
    'Fisik & Sikap': [
      'Memiliki fisik yang kuat dan prima', 'Sehat jasmani dan rohani', 'Tidak buta warna',
      'Sehat jasmani, tidak buta warna dan kuat mengangkat barang berat', 'Memiliki tinggi dan berat badan ideal',
      'Bisa diarahkan dengan baik', 'Jujur dan bertanggung jawab', 'Disiplin dan bertanggung jawab',
      'Teliti dan berorientasi pada target', 'Mampu bekerja secara tim', 'Mampu bekerja secara tim maupun individu',
      'Dapat bekerja di bawah tekanan'],
    'Kesediaan Kerja': [
      'Bersedia bekerja dengan sistem shift', 'Bersedia lembur jika dibutuhkan', 'Bersedia bekerja secara mobile',
      'Bersedia ditempatkan di {Area}', 'Bisa bergabung secepatnya', 'Siap bekerja dalam target'],
    'Keahlian': [
      'Menguasai Microsoft Office', 'Mahir menggunakan Ms Excel', 'Memiliki pemahaman di bidang kelistrikan',
      'Memiliki pemahaman di bidang mekanik', 'Mampu menggunakan alat ukur & tools workshop',
      'Memiliki keterampilan menjahit cepat dan presisi', 'Menguasai strategi pemasaran & media sosial',
      'Komunikatif dan berorientasi pelayanan', 'Terbiasa dengan mass hiring'],
    'Penempatan': [
      'Penempatan {KLIEN} {Area}', 'Penempatan {Area}', 'Penempatan sesuai domisili', 'Tanpa dipungut biaya'],
  };

  // Bobot relevansi rekomendasi per kategori
  const CAT_HINT = {
    central: /SIM|KTA|Gada|fisik|motor|HP Android|KTP|buta warna|diarahkan|Security|SLTA|SMP|Penempatan|tinggi/i,
    labour: /shift|lembur|SIO|perakitan|mekanik|kelistrikan|menjahit|fisik|pengalaman|tim|SMA\/SMK|alat ukur|Laki-laki|Usia/i,
    backoffice: /D3|S1|Office|Excel|pemasaran|komunikatif|tekanan|target|mobile|SIM A|Akuntansi|Administrasi|pengalaman/i,
  };

  const CAT_DEFAULT = {
    central: ['Pendidikan min SMA/SMK', 'Usia maksimal 45 tahun', 'Memiliki fisik yang kuat dan prima', 'Memiliki KTP & SIM C', 'Jujur dan bertanggung jawab'],
    labour: ['Pendidikan min SMA/SMK', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Memiliki pengalaman di bidangnya', 'Bersedia bekerja dengan sistem shift', 'Mampu bekerja secara tim'],
    backoffice: ['Pendidikan Minimal D3/S1', 'Laki-laki/Perempuan usia maksimal 35 tahun', 'Menguasai Microsoft Office', 'Memiliki pengalaman di bidangnya', 'Jujur dan bertanggung jawab'],
  };

  const AREAS = ['SEMARANG', 'SEMARANG (TERBOYO)', 'KAB SEMARANG', 'KENDAL', 'DEMAK (KARANGAWEN)', 'KUDUS', 'JEPARA',
    'BUMIAYU', 'BATANG', 'REMBANG', 'TEGAL', 'PEKALONGAN', 'SALATIGA', 'PATI', 'SURAKARTA'];
  const KLIEN = ['Wings', 'RPM', 'Techpack', 'Matahari', 'Gonusa', 'Safemate'];

  // Salah ketik yang sering muncul di poster lama
  const TYPOS = [
    [/\bpirma\b/gi, 'prima'], [/\bprlma\b/gi, 'prima'], [/\bBerpengaman\b/g, 'Berpengalaman'],
    [/\bberpengaman\b/g, 'berpengalaman'], [/\bbuda warna\b/gi, 'buta warna'], [/\bMeguasai\b/g, 'Menguasai'],
    [/\bMicrofot\b/gi, 'Microsoft'], [/\bAkuntasi\b/gi, 'Akuntansi'], [/\bmenggunkaan\b/gi, 'menggunakan'],
    [/\bberkerja\b/gi, 'bekerja'], [/\bbertanggug\b/gi, 'bertanggung'], [/\bsecapatnya\b/gi, 'secepatnya'],
    [/\bExpedisi\b/g, 'Ekspedisi'], [/\bdibidangnya\b/gi, 'di bidangnya'], [/\bdibawah\b/gi, 'di bawah'],
  ];

  return { LINKS, CATS, PHOTOS, JOBS, SUGGEST, CAT_HINT, CAT_DEFAULT, AREAS, KLIEN, TYPOS,
    PHONE: '0858-6682-5230', EMAIL: 'recruitmentcentral.shelter@gmail.com' };
})();
