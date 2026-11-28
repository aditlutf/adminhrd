/* Copywriting Loker — database teks lowongan (pengganti Text Blaze) di dalam Flyer Maker.
 * Sumber kebenaran: Google Sheet lewat Apps Script (config.js COPY_API atau Pengaturan).
 * Semua perubahan masuk antrean di browser dulu -> dikirim ke Sheet; gagal kirim = tetap aman di antrean.
 * Belum ada URL = mode browser; antrean otomatis terkirim begitu URL diisi.
 */
(function () {
  'use strict';
  const A = window.TL_APP, D = window.TL_DATA, R = window.TL_RENDER;
  const { $, $$, esc, ic, toast, modal, confirmBox, choiceBox, copyText, shareText, norm, uid, store } = A;
  const CFG = window.TL_CONFIG || {};

  const DEF = {
    wa: D.PHONE,
    email: 'Recruitmentcentral.shelter@gmail.com',
    alamat: 'Jl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
  };
  const setv = k => (A.S.set['copy' + k[0].toUpperCase() + k.slice(1)] != null ? A.S.set['copy' + k[0].toUpperCase() + k.slice(1)] : DEF[k]);
  const api = () => String(A.S.set.copyApi || CFG.COPY_API || '').trim();

  const C = {
    items: store.get('tl_copies', []),
    queue: store.get('tl_copy_queue', []),
    lastSync: store.get('tl_copy_sync', null),
    status: 'idle', err: '', q: '', klien: 'all', tempat: 'all', group: 'posisi', synced: false,
  };
  const saveLocal = () => { store.set('tl_copies', C.items); store.set('tl_copy_queue', C.queue); };
  const tc = s => R.titleCase(String(s || '').trim());

  // Contoh awal = copy yang dipakai di Text Blaze. ID tetap -> tidak pernah dobel di Sheet walau dari banyak perangkat.
  const SEED = [
    'Dibutuhkan Segera : \nDriver B1/B1 Umum penempatan Semarang\nKualifikasi :\n- Pendidikan minimal SMP\n- Umur maks 40th\n- Memiliki pengalaman dibidangnya 1 tahun\n- Disiplin dan bertanggung jawab\n- Memiliki SIM B1/B1 Umum\n\nKirim lamaran ke\nWA : 0858-6682-5230 / Recruitmentcentral.shelter@gmail.com\n\natau bisa langsung datang ke\nJl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
    'Dibutuhkan Segera (Penempatan Rembang) :\nDriver B1/B1 Umum\nHelper \nKualifikasi :\n- Pendidikan minimal SMP\n- Umur maks 40th\n- Memiliki pengalaman dibidangnya 1 tahun\n- Disiplin dan bertanggung jawab\n- Memiliki SIM B1/B1 Umum (Driver) \n-Memiliki Fisik yang kuat dan prima\n\nKirim lamaran ke\nWA : 0858-6682-5230 / Recruitmentcentral.shelter@gmail.com\n\natau bisa langsung datang ke\nJl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
    'Dibutuhkan Segera :\nHelper penempatan Semarang\nKualifikasi :\n- Pendidikan minimal SMA\n- Umur maks 40th\n- Diusahakan memiliki pengalaman sebagai Helper bongkar muat\n- Disiplin dan bertanggung jawab\n\nKirim lamaran ke\nWA : 0858-6682-5230 / Recruitmentcentral.shelter@gmail.com\n\natau bisa datang langsung membawa cv dan lamaran ke\nJl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
    'Dibutuhkan Segera :\nHelper penempatan Semarang\nKualifikasi :\n- Pendidikan minimal SMA\n- Umur maks 40th\n- Diusahakan Memiliki Pengalaman Sebagai Sewing\n- Disiplin dan bertanggung jawab\n\nKirim lamaran ke\nWA : 0858-6682-5230 / Recruitmentcentral.shelter@gmail.com\n\natau bisa datang langsung membawa cv dan lamaran ke\nJl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
    'Dibutuhkan Segera :\nCleaning Service penempatan Terboyo\nKualifikasi :\n- Pendidikan minimal SMA\n- Umur maks 40th\n- Wajib Memiliki pengalaman di CS 1 tahun\n- Disiplin dan bertanggung jawab\n\nKirim lamaran ke\nWA : 0858-6682-5230 / Recruitmentcentral.shelter@gmail.com\n\natau bisa datang langsung membawa cv dan lamaran ke\nJl. Jatiluhur Raya No.205, Jatingaleh, Kec. Banyumanik, Kota Semarang, Jawa Tengah 50261',
  ];

  // ------------------------------------------------------------ baca teks copy -> data
  function makeTitle(posisi, tempat) {
    return [String(posisi || '').trim(), tc(tempat)].filter(Boolean).join(' — ') || 'Copy tanpa judul';
  }
  function parseCopy(text) {
    const t = String(text || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
    const lines = t.split('\n').map(s => s.trim());
    const mT = /penempatan\s+([^\n):]+)/i.exec(t);
    const penempatan = mT ? tc(mT[1].replace(/\s*[-–,].*$/, '')) : '';
    const kIdx = lines.findIndex(l => /^kualifikasi\b/i.test(l));
    const start = /dibutuhkan|lowongan|loker|hiring|dicari|open recruitment/i.test(lines[0] || '') ? 1 : 0;
    const end = kIdx > start ? kIdx : Math.min(lines.length, start + 1);
    const pos = lines.slice(start, end)
      .map(l => l.replace(/\s*\(?\s*penempatan\s+[^)]*\)?\s*/i, ' ').replace(/^[-•*]\s*/, '').replace(/\s*[:]+\s*$/, '').trim())
      .filter(Boolean);
    const posisi = pos.join(' / ');
    const klien = D.KLIEN.find(k => new RegExp('\\b' + k + '\\b', 'i').test(t)) || '';
    const job = A.matchJobs(pos[0] || '', 1)[0];
    return { posisi, penempatan, klien, kategori: job ? job.cat : A.guessCat(posisi), judul: makeTitle(posisi, penempatan), isi: t, tag: '' };
  }

  // ------------------------------------------------------------ pola tulisan Shelter
  function pola(o) {
    const pos = (o.posisiList || []).map(s => String(s).trim()).filter(Boolean);
    const tempat = tc(o.penempatan);
    const L = [];
    if (pos.length > 1) {
      L.push('Dibutuhkan Segera' + (tempat ? ' (Penempatan ' + tempat + ')' : '') + ' :');
      pos.forEach(p => L.push(p));
    } else {
      L.push('Dibutuhkan Segera :');
      L.push((pos[0] || 'Posisi') + (tempat ? ' penempatan ' + tempat : ''));
    }
    L.push('Kualifikasi :');
    (o.kualifikasi || []).filter(Boolean).forEach(q => L.push('- ' + q));
    if (o.link) L.push('', 'Daftar online : ' + o.link);
    if (o.kontak) L.push('', 'Kirim lamaran ke', 'WA : ' + setv('wa') + ' / ' + setv('email'));
    if (o.datang && setv('alamat')) L.push('', 'atau bisa datang langsung membawa cv dan lamaran ke', setv('alamat'));
    return L.join('\n');
  }

  // ------------------------------------------------------------ antrean & sinkron
  async function call(aksi, data) {
    const url = api();
    if (!url) throw new Error('Belum tersambung');
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({}, data || {}, { aksi, pin: A.S.set.copyPin || '' })) });
    } catch (e) { throw new Error(navigator.onLine === false ? 'tidak ada koneksi internet' : 'server tidak bisa dihubungi'); }
    if (!res.ok) throw new Error('server tidak merespons (HTTP ' + res.status + ')');
    let j;
    try { j = await res.json(); } catch (e) { throw new Error('Jawaban server tidak terbaca (cek URL /exec & akses "Siapa saja")'); }
    if (!j.ok) { const e = new Error(j.error || 'Gagal'); e.pinSalah = j.pinSalah; throw e; }
    return j;
  }
  function enqueue(op) {
    // salinan, bukan objek yang sama dengan daftar (kalau sama, perubahan berikutnya ikut "menumpang" ke antrean)
    if (op.item) op = Object.assign({}, op, { item: JSON.parse(JSON.stringify(op.item)) });
    if (op.aksi === 'save') C.queue = C.queue.filter(q => !(q.aksi === 'save' && q.item.id === op.item.id));
    if (op.aksi === 'delete') C.queue = C.queue.filter(q => !(q.aksi === 'used' && q.id === op.id) && !(q.aksi === 'save' && q.item.id === op.id));
    if (op.aksi === 'used') {
      const ex = C.queue.find(q => q.aksi === 'used' && q.id === op.id);
      if (ex) { ex.n++; saveLocal(); flushSoon(); return; }
      op.n = 1;
    }
    C.queue.push(op);
    saveLocal();
    flushSoon();
  }
  let flushT = null, flushing = null;
  function flushSoon() { clearTimeout(flushT); flushT = setTimeout(() => flush().then(paintStatus), 600); }
  function flush() {
    if (!api() || !C.queue.length) return Promise.resolve(true);
    if (flushing) return flushing;
    flushing = (async () => {
      while (C.queue.length) {
        const op = C.queue[0];
        try {
          if (op.aksi === 'save') {
            let n = 0;
            while (n < 40 && C.queue[n] && C.queue[n].aksi === 'save') n++;
            await call('bulk', { items: C.queue.slice(0, n).map(q => q.item) });
            C.queue.splice(0, n);
          } else {
            await call(op.aksi, { id: op.id, n: op.n });
            C.queue.shift();
          }
          saveLocal();
        } catch (e) {
          C.status = 'error'; C.err = e.pinSalah ? 'PIN salah — isi PIN di Pengaturan' : e.message;
          return false;
        }
      }
      if (C.status === 'error') C.status = 'ok';
      return true;
    })();
    return flushing.finally(() => { flushing = null; });
  }
  function applyQueue(items) {
    C.queue.forEach(q => {
      if (q.aksi === 'save') { const i = items.findIndex(x => x.id === q.item.id); if (i >= 0) items[i] = q.item; else items.push(q.item); }
      if (q.aksi === 'delete') items = items.filter(x => x.id !== q.id);
    });
    return items;
  }
  function seedIfEmpty() {
    if (C.items.length || store.get('tl_copy_seeded', false)) return;
    const now = new Date().toISOString();
    SEED.forEach((t, i) => {
      const it = Object.assign(parseCopy(t), { id: 'seed-' + (i + 1), dipakai: 0, dibuat: now, diubah: now });
      C.items.push(it); enqueue({ aksi: 'save', item: it });
    });
    store.set('tl_copy_seeded', true);
    saveLocal();
  }
  async function sync() {
    if (!api()) { C.status = 'local'; seedIfEmpty(); paint(); return; }
    C.status = 'sync'; paintStatus();
    if (!(await flush())) { paint(); return; }
    try {
      const r = await call('list');
      C.items = applyQueue((r.items || []).map(x => Object.assign({ tag: '' }, x)));
      C.lastSync = Date.now(); store.set('tl_copy_sync', C.lastSync);
      C.status = 'ok'; C.err = '';
      saveLocal();
      if (!C.items.length) { seedIfEmpty(); await flush(); }
    } catch (e) { C.status = 'error'; C.err = e.pinSalah ? 'PIN salah — isi PIN di Pengaturan' : e.message; }
    paint();
  }
  window.addEventListener('online', () => { if (C.queue.length) flush().then(paintStatus); });

  // ------------------------------------------------------------ tampilan
  const isActive = () => A.S.tab === 'copy';
  function paint() { if (isActive()) render(true); }
  function statusHtml() {
    const n = C.queue.length;
    const antre = n ? ' · <b>' + n + '</b> perubahan menunggu dikirim' : '';
    if (!api()) return '<div class="note warn">' + ic('alert') + '<span><b>Mode browser</b> — belum tersambung ke Google Sheet. Copy aman di browser ini dan otomatis terunggah ke Sheet setelah disambungkan (Pengaturan › Copywriting).' + antre + '</span></div>';
    if (C.status === 'sync') return '<div class="note">' + ic('refresh') + '<span>Menyinkronkan dengan Google Sheet…</span></div>';
    if (C.status === 'error') return '<div class="note warn">' + ic('alert') + '<span>Gagal tersambung: ' + esc(C.err) + '. Perubahan tetap aman di browser' + antre + '.</span><button class="btn sm" data-csync style="margin-left:auto">Coba lagi</button></div>';
    const jam = C.lastSync ? new Date(C.lastSync).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';
    return '<div class="note ok">' + ic('check') + '<span>Tersimpan di Google Sheet · disinkron ' + jam + antre + '</span><button class="btn sm" data-csync style="margin-left:auto;background:#fff">Sinkron</button></div>';
  }
  function paintStatus() {
    const b = $('#copyStatus');
    if (!b) return;
    b.innerHTML = statusHtml();
    const s = $('[data-csync]', b);
    if (s) s.onclick = sync;
  }
  function filtered() {
    const q = norm(C.q);
    return C.items.filter(x => (C.klien === 'all' || (C.klien === '-' ? !x.klien : x.klien === C.klien)) &&
      (C.tempat === 'all' || tc(x.penempatan) === C.tempat) &&
      (!q || norm([x.judul, x.posisi, x.klien, x.penempatan, x.tag, x.isi].join(' ')).indexOf(q) >= 0));
  }
  function groupKey(x) {
    if (C.group === 'klien') return x.klien || 'Tanpa klien';
    if (C.group === 'tempat') return tc(x.penempatan) || 'Tanpa penempatan';
    if (C.group === 'baru') return '';
    return x.posisi || 'Tanpa posisi';
  }
  function cardHtml(x) {
    return '<div class="cc" data-cid="' + esc(x.id) + '">' +
      '<div class="cch"><b>' + esc(x.judul || makeTitle(x.posisi, x.penempatan)) + '</b>' + (x.klien ? '<span class="badge central">' + esc(x.klien) + '</span>' : '') + '</div>' +
      '<div class="ccm">' + [x.penempatan ? tc(x.penempatan) : '', x.kategori ? A.catName(x.kategori) : '', (x.dipakai ? 'dipakai ' + x.dipakai + '×' : 'belum dipakai')].filter(Boolean).map(esc).join(' · ') +
      (C.queue.some(q => (q.item && q.item.id === x.id)) ? ' · <span class="pend">belum terkirim</span>' : '') + '</div>' +
      '<div class="ccp" data-copen>' + esc(x.isi) + '</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-ccopy>' + ic('copy') + 'Salin</button><button class="btn sm line" data-cshare>' + ic('share') + 'Bagikan</button><span class="grow"></span>' +
      '<button class="iconbtn" data-cmore>' + ic('more') + '</button></div></div>';
  }
  function render(keepScroll) {
    const el = $('#view-copy');
    A.removeFloating();
    $('#barAct').innerHTML = '<button class="ib" id="cPaste">' + ic('layers') + 'Tempel banyak</button>';
    $('#cPaste').onclick = pasteMany;
    if (!api()) seedIfEmpty();
    const list = filtered();
    const kliens = Array.from(new Set(D.KLIEN.concat(C.items.map(x => x.klien).filter(Boolean))));
    const tempats = Array.from(new Set(C.items.map(x => tc(x.penempatan)).filter(Boolean))).sort();
    let h = '<div id="copyStatus" style="margin-bottom:10px"></div>' +
      '<div class="toolbar"><div class="search"><svg class="i"><use href="#i-search"/></svg><input class="t" id="cq" placeholder="Cari posisi, klien, penempatan, atau isi" value="' + esc(C.q) + '"></div></div>' +
      '<div class="muted" style="margin:2px 0 6px">Klien</div><div class="chips scroll" style="margin-bottom:8px">' +
      [['all', 'Semua (' + C.items.length + ')'], ['-', 'Tanpa klien']].concat(kliens.map(k => [k, k])).map(k => '<button class="chip ' + (C.klien === k[0] ? 'on' : '') + '" data-ck="' + esc(k[0]) + '">' + esc(k[1]) + '</button>').join('') + '</div>' +
      (tempats.length ? '<div class="muted" style="margin:2px 0 6px">Penempatan</div><div class="chips scroll" style="margin-bottom:10px">' +
        [['all', 'Semua']].concat(tempats.map(t => [t, t])).map(k => '<button class="chip ' + (C.tempat === k[0] ? 'on' : '') + '" data-ct="' + esc(k[0]) + '">' + esc(k[1]) + '</button>').join('') + '</div>' : '') +
      '<div class="seg" style="margin-bottom:12px">' + [['posisi', 'Per posisi'], ['klien', 'Per klien'], ['tempat', 'Per penempatan'], ['baru', 'Terbaru']]
        .map(g => '<button data-cg="' + g[0] + '" class="' + (C.group === g[0] ? 'on' : '') + '">' + g[1] + '</button>').join('') + '</div>';
    if (!list.length) {
      h += '<div class="empty" style="padding:24px 10px"><h2>' + (C.items.length ? 'Tidak ada copy yang cocok' : 'Belum ada copywriting') + '</h2><p class="muted">Ketuk <b>Copy baru</b>, buat dari poster (menu titik tiga di poster), atau <b>Tempel banyak</b> untuk memindahkan isi Text Blaze.</p></div>';
    } else {
      const sorted = list.slice().sort((a, b) => C.group === 'baru' ? String(b.diubah).localeCompare(String(a.diubah))
        : groupKey(a).localeCompare(groupKey(b)) || tc(a.penempatan).localeCompare(tc(b.penempatan)) || String(b.diubah).localeCompare(String(a.diubah)));
      let cur = null;
      sorted.forEach(x => {
        const g = groupKey(x);
        if (C.group !== 'baru' && g !== cur) { cur = g; h += '<div class="cgrp">' + esc(g) + ' <span>' + sorted.filter(y => groupKey(y) === g).length + '</span></div>'; }
        h += cardHtml(x);
      });
    }
    const y = window.scrollY;
    el.innerHTML = h;
    if (keepScroll) window.scrollTo(0, y);
    paintStatus();
    const cq = $('#cq', el);
    cq.oninput = () => { C.q = cq.value; const p = cq.selectionStart; render(true); const n = $('#cq'); n.focus(); n.setSelectionRange(p, p); };
    $$('[data-ck]', el).forEach(b => b.onclick = () => { C.klien = b.dataset.ck; render(true); });
    $$('[data-ct]', el).forEach(b => b.onclick = () => { C.tempat = b.dataset.ct; render(true); });
    $$('[data-cg]', el).forEach(b => b.onclick = () => { C.group = b.dataset.cg; render(true); });
    $$('.cc', el).forEach(c => {
      const x = C.items.find(i => i.id === c.dataset.cid);
      $('[data-ccopy]', c).onclick = () => doCopy(x);
      $('[data-cshare]', c).onclick = () => doShare(x);
      $('[data-cmore]', c).onclick = () => more(x);
      $('[data-copen]', c).onclick = () => detail(x);
    });
    const fab = document.createElement('button');
    fab.className = 'fab';
    fab.innerHTML = ic('plus') + 'Copy baru';
    fab.onclick = () => editor(null);
    document.body.appendChild(fab);
    if (!C.synced) { C.synced = true; sync(); }
  }

  // ------------------------------------------------------------ aksi
  function markUsed(x) {
    x.dipakai = (+x.dipakai || 0) + 1; x.terakhir = new Date().toISOString();
    enqueue({ aksi: 'used', id: x.id });
    saveLocal();
  }
  function doCopy(x) { copyText(x.isi); markUsed(x); toast('Copy disalin — tinggal tempel'); paint(); }
  function doShare(x) { shareText(x.isi); markUsed(x); }
  function upsert(it) {
    const i = C.items.findIndex(x => x.id === it.id);
    if (i >= 0) C.items[i] = it; else C.items.unshift(it);
    enqueue({ aksi: 'save', item: it });
    saveLocal();
  }
  function detail(x) {
    const m = modal(x.judul || 'Copy', '<div class="ccfull">' + esc(x.isi) + '</div>',
      '<button class="btn line" data-e>' + ic('edit') + 'Sunting</button><button class="btn line" data-s>' + ic('share') + 'Bagikan</button><button class="btn pri" data-c>' + ic('copy') + 'Salin</button>');
    $('[data-c]', m).onclick = () => { m.close(); doCopy(x); };
    $('[data-s]', m).onclick = () => { m.close(); doShare(x); };
    $('[data-e]', m).onclick = () => { m.close(); editor(x); };
  }
  async function more(x) {
    const v = await choiceBox(x.judul || 'Copy', '', [
      { label: 'Sunting', icon: 'edit', value: 'edit' },
      { label: 'Duplikat ke penempatan lain', icon: 'pin', value: 'areas', sub: 'Nama penempatan di dalam teks ikut diganti' },
      { label: 'Duplikat', icon: 'dup', value: 'dup' },
      { label: 'Hapus', icon: 'trash', value: 'del', sub: 'Di Google Sheet hanya ditandai terhapus, tidak hilang' },
    ]);
    if (v === 'edit') editor(x);
    if (v === 'areas') dupAreas(x);
    if (v === 'dup') { const now = new Date().toISOString(); upsert(Object.assign({}, x, { id: uid(), judul: x.judul + ' (salinan)', dipakai: 0, dibuat: now, diubah: now })); paint(); toast('Copy diduplikat'); }
    if (v === 'del' && await confirmBox('Hapus copy', 'Hapus <b>' + esc(x.judul) + '</b>?', 'Hapus', true)) {
      C.items = C.items.filter(i => i.id !== x.id); enqueue({ aksi: 'delete', id: x.id }); saveLocal(); paint(); toast('Copy dihapus');
    }
  }
  function dupAreas(x) {
    const chosen = [];
    const opts = Array.from(new Set(A.allAreas().map(a => tc(a.replace(/\s*\(.*?\)\s*/g, ' '))).concat(A.allAreas().map(tc)))).filter(a => a && a !== tc(x.penempatan));
    const m = modal('Duplikat ke penempatan lain', '<p class="muted" style="margin-top:0">Kata "' + esc(tc(x.penempatan) || '-') + '" di dalam teks diganti otomatis.</p>' +
      '<div class="chips">' + opts.map(a => '<button class="chip" data-a="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
      '<div class="row" style="margin-top:10px"><input class="t grow" id="dan" placeholder="Penempatan lain, pisahkan koma"></div>',
      '<button class="btn pri block" id="dgo">Buat copy</button>');
    const upd = () => { const n = chosen.length + $('#dan', m).value.split(',').map(s => s.trim()).filter(Boolean).length; $('#dgo', m).textContent = n ? 'Buat ' + n + ' copy' : 'Buat copy'; };
    $$('[data-a]', m).forEach(b => b.onclick = () => { const a = b.dataset.a, i = chosen.indexOf(a); i >= 0 ? chosen.splice(i, 1) : chosen.push(a); b.classList.toggle('on'); upd(); });
    $('#dan', m).oninput = upd;
    $('#dgo', m).onclick = () => {
      const all = chosen.concat($('#dan', m).value.split(',').map(s => tc(s)).filter(Boolean));
      if (!all.length) { toast('Pilih minimal satu penempatan'); return; }
      const now = new Date().toISOString();
      all.forEach(a => upsert(Object.assign({}, x, {
        id: uid(), penempatan: a, isi: x.penempatan ? A.swapArea(x.isi, x.penempatan, a) : x.isi,
        judul: makeTitle(x.posisi, a), dipakai: 0, dibuat: now, diubah: now,
      })));
      m.close(); paint(); toast(all.length + ' copy dibuat');
    };
  }

  // Editor copy (baru / sunting). init boleh berisi isi dari poster.
  function editor(x, init) {
    const isNew = !x;
    const it = Object.assign({ id: uid(), judul: '', posisi: '', klien: '', penempatan: '', kategori: 'labour', isi: '', tag: '', dipakai: 0 }, x || {}, init || {});
    const areaOpts = Array.from(new Set(A.allAreas().map(a => tc(a.replace(/\s*\(.*?\)\s*/g, ' ')))));
    const jobs = A.jobs();
    const m = modal(isNew ? 'Copy baru' : 'Sunting copy',
      '<label class="f">Posisi</label><input class="t" id="eP" placeholder="Contoh: Driver B1/B1 Umum" value="' + esc(it.posisi) + '">' +
      '<div class="row"><div class="grow"><label class="f">Klien</label><input class="t" id="eK" placeholder="Contoh: Wings" value="' + esc(it.klien) + '"></div>' +
      '<div class="grow"><label class="f">Penempatan</label><input class="t" id="eT" placeholder="Contoh: Semarang" value="' + esc(tc(it.penempatan)) + '"></div></div>' +
      '<div class="chips scroll" style="margin-top:6px">' + D.KLIEN.map(k => '<button class="chip" data-ek="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
      '<div class="chips scroll" style="margin-top:6px">' + areaOpts.map(a => '<button class="chip" data-et="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
      '<label class="f">Kategori</label><div class="seg" id="eC">' + D.CATS.map(c => '<button data-c="' + c.id + '" class="' + (it.kategori === c.id ? 'on' : '') + '">' + esc(c.name) + '</button>').join('') + '</div>' +
      '<details class="pola" ' + (it.isi ? '' : 'open') + '><summary><b>Buat isi otomatis dari pola</b> <span class="muted">— gaya tulisan "Dibutuhkan Segera"</span></summary>' +
      '<label class="f">Ambil kualifikasi dari pustaka</label><select class="t" id="eJ"><option value="">(pilih posisi)</option>' +
      jobs.map(j => '<option value="' + j.id + '">' + esc(j.posisi) + '</option>').join('') + '</select>' +
      '<label class="f">Posisi tambahan untuk penempatan yang sama (opsional, satu per baris)</label><textarea class="t" id="eP2" rows="2" placeholder="Helper"></textarea>' +
      '<label class="switch"><input type="checkbox" id="eKt" checked><span class="tg"></span><span class="lb">Kontak WA & email<small>' + esc(setv('wa') + ' / ' + setv('email')) + '</small></span></label>' +
      '<label class="switch"><input type="checkbox" id="eDt" checked><span class="tg"></span><span class="lb">Alamat datang langsung<small>' + esc(setv('alamat')) + '</small></span></label>' +
      '<label class="switch"><input type="checkbox" id="eLk"><span class="tg"></span><span class="lb">Link daftar online<small id="eLkTx"></small></span></label>' +
      '<button class="btn sm block" id="eGo" style="margin-top:6px">' + ic('wand') + 'Isi dari pola</button></details>' +
      '<label class="f">Isi copywriting</label><textarea class="t" id="eI" rows="12" placeholder="Tulis atau tempel teks loker di sini">' + esc(it.isi) + '</textarea>' +
      '<label class="f">Judul di daftar (kosong = otomatis)</label><input class="t" id="eJu" placeholder="' + esc(makeTitle(it.posisi, it.penempatan)) + '" value="' + esc(isNew && !x ? '' : it.judul) + '">' +
      '<label class="f">Tag (opsional)</label><input class="t" id="eTg" placeholder="Contoh: urgent, walk in" value="' + esc(it.tag) + '">',
      '<button class="btn line" data-x>Batal</button><button class="btn pri" id="eSave">' + ic('save') + 'Simpan</button>');
    let kat = it.kategori;
    const lk = () => { $('#eLkTx', m).textContent = A.S.set.links[kat] || ''; };
    lk();
    $$('#eC button', m).forEach(b => b.onclick = () => { kat = b.dataset.c; $$('#eC button', m).forEach(y => y.classList.toggle('on', y === b)); lk(); });
    $$('[data-ek]', m).forEach(b => b.onclick = () => { $('#eK', m).value = $('#eK', m).value === b.dataset.ek ? '' : b.dataset.ek; });
    $$('[data-et]', m).forEach(b => b.onclick = () => { $('#eT', m).value = b.dataset.et; });
    const titleHint = () => { $('#eJu', m).placeholder = makeTitle($('#eP', m).value, $('#eT', m).value); };
    $('#eP', m).oninput = titleHint; $('#eT', m).oninput = titleHint;
    $('#eJ', m).onchange = () => {
      const j = A.jobById($('#eJ', m).value);
      if (!j) return;
      if (!$('#eP', m).value.trim()) { $('#eP', m).value = tc(j.posisi); titleHint(); }
      kat = j.cat; $$('#eC button', m).forEach(y => y.classList.toggle('on', y.dataset.c === kat)); lk();
    };
    $('#eGo', m).onclick = async () => {
      const j = A.jobById($('#eJ', m).value);
      const ctx = { area: $('#eT', m).value, klien: $('#eK', m).value, posisi: $('#eP', m).value };
      const kual = init && init.kualifikasi && !j ? init.kualifikasi : (j ? j.q.map(q => R.fill(q, ctx)) : (A.matchJobs($('#eP', m).value, 1)[0] || { q: D.CAT_DEFAULT[kat] }).q.map(q => R.fill(q, ctx)));
      const teks = pola({
        posisiList: [$('#eP', m).value || (j ? tc(j.posisi) : '')].concat($('#eP2', m).value.split('\n')),
        penempatan: $('#eT', m).value, kualifikasi: kual,
        kontak: $('#eKt', m).checked, datang: $('#eDt', m).checked, link: $('#eLk', m).checked ? A.S.set.links[kat] : '',
      });
      if ($('#eI', m).value.trim() && !await confirmBox('Ganti isi', 'Isi copy sekarang akan diganti dengan hasil pola. Lanjutkan?', 'Ganti')) return;
      $('#eI', m).value = teks;
      $('#eI', m).scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    $('#eSave', m).onclick = () => {
      const isi = $('#eI', m).value.replace(/\r/g, '').trim();
      if (!isi) { toast('Isi copywriting masih kosong'); $('#eI', m).focus(); return; }
      const now = new Date().toISOString();
      const posisi = $('#eP', m).value.trim(), penempatan = tc($('#eT', m).value);
      const out = Object.assign({}, it, {
        posisi, penempatan, klien: $('#eK', m).value.trim(), kategori: kat, isi, tag: $('#eTg', m).value.trim(),
        judul: $('#eJu', m).value.trim() || makeTitle(posisi, penempatan), diubah: now, dibuat: it.dibuat || now,
      });
      delete out.kualifikasi;
      upsert(out);
      m.close();
      if (!isActive()) A.setTab('copy'); else paint();
      toast(isNew ? 'Copy tersimpan' : 'Perubahan tersimpan');
    };
  }

  function fromPoster(p) {
    const posisi = tc(R.coreTitle(p.posisi));
    const penempatan = tc(String(p.area || '').replace(/\s*\(.*?\)\s*/g, ' '));
    const kualifikasi = (p.kualifikasi || []).map(q => R.fill(q, p)).filter(Boolean);
    editor(null, {
      posisi, penempatan, klien: p.klien || '', kategori: p.cat, kualifikasi,
      isi: pola({ posisiList: [posisi], penempatan, kualifikasi, kontak: true, datang: true }),
    });
  }

  // Tempel banyak copy sekaligus (pisahkan dengan baris "--"), misalnya dari Text Blaze
  function pasteMany() {
    const m = modal('Tempel banyak copy', '<p class="muted" style="margin-top:0">Tempel beberapa copy sekaligus, <b>pisahkan dengan baris --</b>. Posisi, penempatan, dan klien dibaca otomatis.</p>' +
      '<textarea class="t" id="pm" rows="10" placeholder="Dibutuhkan Segera :\nDriver B1 penempatan Semarang\nKualifikasi :\n- ...\n--\nDibutuhkan Segera :\nHelper penempatan Rembang\n..."></textarea><div id="pmv"></div>',
      '<button class="btn line" data-x>Batal</button><button class="btn pri" id="pmGo" disabled>Simpan</button>');
    const parts = () => $('#pm', m).value.replace(/\r/g, '').split(/\n\s*-{2,}\s*\n|^\s*-{2,}\s*$/m).map(s => s.trim()).filter(s => s.length > 10);
    let t;
    $('#pm', m).oninput = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const rows = parts().map(parseCopy);
        $('#pmv', m).innerHTML = rows.length ? '<table class="parse">' + rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.posisi || '(posisi tidak terbaca)') + '</b>' +
          (r.penempatan ? ' · ' + esc(r.penempatan) : '') + (r.klien ? ' · ' + esc(r.klien) : '') + '</td><td><span class="badge ' + r.kategori + '">' + esc(A.catName(r.kategori)) + '</span></td></tr>').join('') + '</table>' : '';
        const b = $('#pmGo', m); b.disabled = !rows.length; b.textContent = rows.length ? 'Simpan ' + rows.length + ' copy' : 'Simpan';
      }, 300);
    };
    $('#pmGo', m).onclick = () => {
      const rows = parts().map(parseCopy);
      const now = new Date().toISOString();
      rows.forEach(r => upsert(Object.assign(r, { id: uid(), dipakai: 0, dibuat: now, diubah: now })));
      m.close(); C.group = 'posisi'; paint(); toast(rows.length + ' copy tersimpan');
    };
  }

  // ------------------------------------------------------------ pengaturan
  function settingsHtml() {
    const st = A.S.set;
    return '<div class="card"><h3>Copywriting (Google Sheet)</h3>' +
      '<label class="f">URL Apps Script (/exec)</label><input class="t" id="cApi" placeholder="' + esc(CFG.COPY_API || 'https://script.google.com/macros/s/.../exec') + '" value="' + esc(st.copyApi || '') + '">' +
      '<p class="muted" style="margin:4px 0 0">' + (CFG.COPY_API ? 'Kosongkan untuk memakai URL bawaan dari server.' : 'Belum ada URL bawaan. Selama kosong, copy tersimpan di browser dan terunggah otomatis setelah diisi.') + '</p>' +
      '<label class="f">PIN (hanya bila diaktifkan di Apps Script)</label><input class="t" id="cPin" type="password" autocomplete="off" value="' + esc(st.copyPin || '') + '">' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" id="cTest">' + ic('check') + 'Tes koneksi</button><span class="muted grow" id="cTestRes"></span></div>' +
      '<label class="f">Nomor WA di copy</label><input class="t" id="cWa" value="' + esc(setv('wa')) + '">' +
      '<label class="f">Email di copy</label><input class="t" id="cEmail" value="' + esc(setv('email')) + '">' +
      '<label class="f">Alamat datang langsung</label><textarea class="t" id="cAlamat" rows="3">' + esc(setv('alamat')) + '</textarea></div>';
  }
  function bindSettings(el) {
    const st = A.S.set;
    const bind = (sel, key, trim) => { const i = $(sel, el); if (i) i.oninput = () => { st[key] = trim === false ? i.value : i.value.trim(); A.saveSet(); }; };
    bind('#cApi', 'copyApi'); bind('#cPin', 'copyPin'); bind('#cWa', 'copyWa'); bind('#cEmail', 'copyEmail'); bind('#cAlamat', 'copyAlamat', false);
    const t = $('#cTest', el);
    if (t) t.onclick = async () => {
      const res = $('#cTestRes', el);
      if (!api()) { res.textContent = 'URL belum diisi.'; return; }
      res.textContent = 'Menghubungi…';
      try {
        const r = await call('ping');
        res.textContent = 'Tersambung ke "' + r.sheet + '"' + (r.pinAktif ? ' (PIN aktif)' : '') + '. Menyinkronkan…';
        C.synced = true; await sync();
        res.textContent = 'Tersambung ke "' + r.sheet + '"' + (r.pinAktif ? ' (PIN aktif)' : '') + ' · ' + C.items.length + ' copy' + (C.queue.length ? ' · ' + C.queue.length + ' masih antre' : ' · semua terkirim');
      } catch (e) { res.textContent = 'Gagal: ' + (e.pinSalah ? 'PIN salah' : e.message); }
    };
  }

  window.TL_COPY = { render: () => render(false), fromPoster, settingsHtml, bindSettings, sync, parseCopy, pola, _state: C };
})();
