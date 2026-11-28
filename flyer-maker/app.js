/* Template Loker Shelter - logika aplikasi */
(function () {
  'use strict';
  const D = window.TL_DATA, R = window.TL_RENDER;
  const VERSION = '1.2'; // samakan dengan VERSION di sw.js ('flyer-maker-1.2'), dicek CEK_SKRIP.js
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ic = (n, cls) => '<svg class="i ' + (cls || '') + '"><use href="#i-' + n + '"/></svg>';
  const AND = window.Android || null;
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9{}]+/g, ' ').trim();

  // ------------------------------------------------------------ penyimpanan
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('Penyimpanan perangkat penuh'); return false; } },
  };
  // shareCaption: 'ask' | 'none' | 'with' -> perilaku saat membagikan 1 poster (banyak poster selalu tanpa caption)
  const DEF_SET = { phone: D.PHONE, phone2: '', email: D.EMAIL, links: Object.assign({}, D.LINKS), quality: 0.92, upper: true, shareCaption: 'ask' };
  const S = {
    posters: store.get('tl_posters', []),
    set: Object.assign({}, DEF_SET, store.get('tl_settings', {})),
    lib: store.get('tl_library', []),
    usage: store.get('tl_usage', {}),
    areas: store.get('tl_areas', []),
    customPhotos: store.get('tl_customphotos', []),
    tab: 'list', select: null, q: '', cat: 'all', batchIds: null,
  };
  S.set.links = Object.assign({}, D.LINKS, S.set.links || {});
  const savePosters = () => store.set('tl_posters', S.posters);
  const saveSet = () => store.set('tl_settings', S.set);
  const saveLib = () => store.set('tl_library', S.lib);

  // Foto kustom di IndexedDB
  const PDB = {
    db: null, cache: {},
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        try {
          const r = indexedDB.open('tl_db', 1);
          r.onupgradeneeded = () => r.result.createObjectStore('photos');
          r.onsuccess = () => { this.db = r.result; res(this.db); };
          r.onerror = () => rej(r.error);
        } catch (e) { rej(e); }
      });
    },
    async get(id) {
      if (id in this.cache) return this.cache[id];
      try {
        const db = await this.open();
        return await new Promise(res => {
          const q = db.transaction('photos').objectStore('photos').get(id);
          q.onsuccess = () => { this.cache[id] = q.result || null; res(this.cache[id]); };
          q.onerror = () => res(null);
        });
      } catch (e) { return null; }
    },
    async put(id, v) {
      this.cache[id] = v;
      try {
        const db = await this.open();
        await new Promise(res => { const tx = db.transaction('photos', 'readwrite'); tx.objectStore('photos').put(v, id); tx.oncomplete = res; tx.onerror = res; });
      } catch (e) { /* tetap di cache memori */ }
    },
    async del(id) {
      delete this.cache[id];
      try { const db = await this.open(); db.transaction('photos', 'readwrite').objectStore('photos').delete(id); } catch (e) { }
    },
  };
  const getCustomPhoto = id => PDB.get(id);

  // ------------------------------------------------------------ pustaka
  function jobs() {
    const over = {};
    S.lib.forEach(j => { over[j.id] = j; });
    const out = D.JOBS.filter(j => !(over[j.id] && over[j.id].hidden))
      .map(j => over[j.id] ? Object.assign({}, j, over[j.id], { builtin: true, edited: true }) : j);
    S.lib.forEach(j => { if (!D.JOBS.some(b => b.id === j.id) && !j.hidden) out.push(Object.assign({ builtin: false, alias: [] }, j)); });
    return out;
  }
  const jobById = id => jobs().find(j => j.id === id);
  const catName = c => (D.CATS.find(x => x.id === c) || {}).name || c;

  function matchJobs(title, n) {
    const t = ' ' + norm(R.coreTitle(title)) + ' ';
    if (!t.trim()) return [];
    const words = t.trim().split(' ');
    // kata umum tidak cukup untuk menyimpulkan posisi (STAFF PAJAK bukan STAFF GA)
    const GENERIC = ['staff', 'staf', 'admin', 'operator', 'helper', 'leader', 'supervisor', 'spv', 'officer', 'senior', 'junior', 'wanita', 'pria'];
    return jobs().map(j => {
      const jp = norm(j.posisi);
      let sc = 0;
      if (' ' + jp + ' ' === t) sc += 100;
      else if (t.indexOf(' ' + jp + ' ') >= 0) sc += 30;
      (j.alias || []).forEach(a => { const na = norm(a); if (t.indexOf(' ' + na + ' ') >= 0) sc += GENERIC.indexOf(na) >= 0 ? 1 : 4; });
      jp.split(' ').forEach(w => { if (w.length > 1 && words.indexOf(w) >= 0) sc += GENERIC.indexOf(w) >= 0 ? 1 : 3; });
      return { j, sc };
    }).filter(x => x.sc >= 3).sort((a, b) => b.sc - a.sc).slice(0, n || 4).map(x => x.j);
  }
  function guessCat(title) {
    const t = String(title || '').toUpperCase();
    if (/SECURITY|SATPAM|CLEANING|\bCS\b|DRIVER|SOPIR|SUPIR|KURIR|GARDENER|OFFICE BOY|\bOB\b|HELPER DRIVER/.test(t)) return 'central';
    if (/ADMIN|STAFF|SPV|SUPERVISOR|MANAGER|OFFICER|\bHR|FINANCE|MARKETING|ACCOUNT|LEGAL|SALES|IMPOR|EKSPOR|KASIR/.test(t)) return 'backoffice';
    return 'labour';
  }
  const CAT_PHOTO = { central: 'driver_pria', labour: 'pabrik_pria', backoffice: 'kantor_wanita' };

  // ------------------------------------------------------------ poster
  function effLink(p) { return (p.linkCustom || '').trim() || S.set.links[p.cat] || ''; }
  function eff(p) { return Object.assign({}, p, { link: effLink(p) }); }
  function newPoster(job, over) {
    const st = S.set;
    return Object.assign({
      id: uid(), posisi: job ? job.posisi : '', cat: job ? job.cat : 'labour', kualifikasi: job ? job.q.slice() : [],
      photo: job ? job.photo : 'pabrik_pria', photoZoom: 1, photoX: 0, photoY: 0, area: '', klien: '',
      phones: [st.phone, st.phone2].filter(Boolean), linkCustom: '', showLink: true, template: 'loker', upper: st.upper !== false,
      walkinOn: false, walkin: { tanggal: '', waktu: '08.00 – 12.00 WIB', lokasi: '' },
      emailOn: false, email: st.email, emailFormat: 'Nama_{Posisi}_Domisili', jobId: job ? job.id : null,
      created: Date.now(), updated: Date.now(),
    }, over || {});
  }
  function fileName(p) {
    const n = (R.coreTitle(p.posisi) || 'POSTER').toUpperCase() + (p.area ? ' - ' + p.area : '');
    return n.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim() + '.jpg';
  }
  function rememberArea(a) {
    a = String(a || '').trim().toUpperCase();
    if (!a) return;
    S.areas = [a].concat(S.areas.filter(x => x !== a)).slice(0, 24);
    store.set('tl_areas', S.areas);
  }
  function allAreas() {
    const out = S.areas.slice();
    D.AREAS.forEach(a => { if (out.indexOf(a) < 0) out.push(a); });
    return out;
  }
  function bumpUsage(p) {
    (p.kualifikasi || []).forEach(q => { S.usage[q] = (S.usage[q] || 0) + 1; });
    store.set('tl_usage', S.usage);
  }
  function typoFix(s) {
    let out = s;
    D.TYPOS.forEach(([re, to]) => { out = out.replace(re, to); });
    return out;
  }
  function caption(p) {
    const e = eff(p);
    const L = [];
    L.push('*LOWONGAN KERJA*');
    if (p.walkinOn) L.push('*WALK IN INTERVIEW*');
    L.push('*' + (R.coreTitle(p.posisi) || '').toUpperCase() + '*');
    if (p.area) L.push('Area : ' + p.area);
    L.push('', 'Kualifikasi :');
    (p.kualifikasi || []).map(q => R.fill(q, p)).filter(Boolean).forEach(q => L.push('- ' + q));
    if (p.walkinOn) {
      L.push('', '*Jadwal Walk In Interview*');
      if (p.walkin.tanggal) L.push('Hari/Tgl : ' + R.formatTanggal(p.walkin.tanggal));
      if (p.walkin.waktu) L.push('Waktu : ' + p.walkin.waktu);
      if (p.walkin.lokasi) L.push('Lokasi : ' + p.walkin.lokasi);
    }
    L.push('');
    if (e.showLink !== false && e.link) L.push('Daftar sekarang : ' + e.link);
    const ph = (p.phones || []).filter(Boolean);
    if (ph.length) L.push('Info (WhatsApp) : ' + ph.join(' / '));
    if (p.emailOn && p.email) L.push('Kirim lamaran : ' + p.email + ' (format: ' + R.fill(p.emailFormat || 'Nama_{Posisi}_Domisili', p) + ')');
    L.push('', 'Gratis, tidak dipungut biaya apa pun.');
    const tag = s => '#loker' + norm(s).replace(/\s+/g, '');
    const areaTag = p.area ? tag(String(p.area).replace(/\(.*?\)/g, '')) + ' ' : '';
    L.push('', areaTag + '#lowongankerja #infoloker #shelterindonesia');
    return L.join('\n');
  }

  // ------------------------------------------------------------ thumbnail
  const thumbCache = new Map();
  let thumbChain = Promise.resolve();
  function pKey(p) {
    return JSON.stringify([p.posisi, p.area, p.klien, p.kualifikasi, p.photo, p.photoZoom, p.photoX, p.photoY, p.template, p.phones,
      effLink(p), p.showLink, p.walkinOn, p.walkin, p.emailOn, p.email, p.emailFormat, p.upper]);
  }
  function thumbFor(p) {
    const k = pKey(p);
    if (thumbCache.has(k)) return Promise.resolve(thumbCache.get(k));
    const job = thumbChain.then(async () => {
      if (thumbCache.has(k)) return thumbCache.get(k);
      const c = document.createElement('canvas');
      const info = await R.render(eff(p), c, { getCustomPhoto });
      const t = document.createElement('canvas');
      t.width = 324; t.height = 512;
      const tc = t.getContext('2d');
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(c, 0, 0, 324, 512);
      const v = { url: t.toDataURL('image/jpeg', 0.82), info };
      thumbCache.set(k, v);
      return v;
    }).catch(err => { console.error(err); return null; });
    thumbChain = job;
    return job;
  }

  // ------------------------------------------------------------ UI dasar
  let toastT;
  function toast(msg) {
    let el = $('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    clearTimeout(toastT);
    toastT = setTimeout(() => el.remove(), 2600);
  }
  // Tumpukan modal/sheet untuk tombol kembali.
  // APK: tombol Back Android memanggil onAndroidBack.
  // Website: selama ada lapisan terbuka dipasang SATU entri "penjaga" di riwayat browser. Tombol Back HP/browser
  // memakan penjaga -> lapisan teratas ditutup -> penjaga dipasang lagi bila masih ada lapisan.
  // (Versi awal memasang 1 entri per lapisan + history.back() tiap tutup; saat modal langsung disusul modal lain
  //  riwayat jadi tidak sinkron dan situs bisa keluar ke about:blank.)
  const layers = [];
  const WEBNAV = !AND && !!(window.history && history.pushState);
  let guard = false, skipPop = 0, dropTimer = null;
  function armGuard() {
    if (WEBNAV && !guard && layers.length) { history.pushState({ tlGuard: 1 }, ''); guard = true; }
  }
  function pushLayer(close) {
    layers.push(close);
    armGuard();
  }
  function dropLayer(close, fromPop) {
    const i = layers.indexOf(close);
    if (i < 0) return;
    layers.splice(i, 1);
    if (!WEBNAV || fromPop) return;
    // Lepas penjaga hanya bila sesudah jeda singkat tetap tidak ada lapisan (modal sering langsung disusul modal lain)
    clearTimeout(dropTimer);
    dropTimer = setTimeout(() => {
      if (!layers.length && guard) { guard = false; skipPop++; history.back(); }
    }, 80);
  }
  if (WEBNAV) {
    window.addEventListener('popstate', () => {
      if (skipPop) { skipPop--; armGuard(); return; }
      guard = false; // penjaga baru saja dipakai oleh tombol Back
      if ($('.zoom')) $('.zoom').remove();
      else if (layers.length) layers[layers.length - 1](true);
      armGuard();
    });
  }
  function modal(title, bodyHtml, footHtml, opts) {
    opts = opts || {};
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="box"><div class="hd"><h3>' + esc(title) + '</h3><button class="iconbtn" data-x>' + ic('x') + '</button></div>' +
      '<div class="bd">' + bodyHtml + '</div>' + (footHtml ? '<div class="ft">' + footHtml + '</div>' : '') + '</div>';
    const close = fromPop => { if (!m.isConnected) return; m.remove(); dropLayer(close, fromPop === true); if (opts.onClose) opts.onClose(); };
    m.addEventListener('click', e => { if (opts.locked) return; if (e.target === m || e.target.closest('[data-x]')) close(); });
    document.body.appendChild(m);
    pushLayer(close);
    m.close = close;
    return m;
  }
  function confirmBox(title, msg, okText, danger) {
    return new Promise(res => {
      let done = false;
      const m = modal(title, '<p style="margin:4px 0 6px">' + msg + '</p>',
        '<button class="btn line" data-no>Batal</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" data-ok>' + esc(okText || 'Ya') + '</button>',
        { onClose: () => { if (!done) res(false); } });
      $('[data-no]', m).onclick = () => { done = true; m.close(); res(false); };
      $('[data-ok]', m).onclick = () => { done = true; m.close(); res(true); };
    });
  }
  function choiceBox(title, msg, options) {
    return new Promise(res => {
      let done = false;
      const m = modal(title, '<p style="margin:4px 0 10px">' + msg + '</p><div class="menu">' +
        options.map((o, i) => '<button data-i="' + i + '">' + ic(o.icon || 'check') + '<span>' + esc(o.label) + (o.sub ? '<br><small class="muted">' + esc(o.sub) + '</small>' : '') + '</span></button>').join('') + '</div>',
        '', { onClose: () => { if (!done) res(null); } });
      $$('[data-i]', m).forEach(b => b.onclick = () => { done = true; m.close(); res(options[+b.dataset.i].value); });
    });
  }
  window.onAndroidBack = function () {
    if ($('.zoom')) { $('.zoom').remove(); return true; }
    if (layers.length) { layers[layers.length - 1](); return true; }
    if (S.select) { S.select = null; renderList(); return true; }
    if (S.tab !== 'list') { setTab('list'); return true; }
    return false;
  };

  function setTab(t) {
    S.tab = t;
    $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    ['list', 'batch', 'copy', 'lib', 'set'].forEach(v => { $('#view-' + v).hidden = v !== t; });
    $('#pageSub').textContent = { list: 'Flyer Maker', batch: 'Buat Poster Massal', copy: 'Copywriting Loker', lib: 'Pustaka Posisi & Kualifikasi', set: 'Pengaturan' }[t];
    if (t !== 'list') S.select = null;
    ({ list: renderList, batch: renderBatch, copy: () => window.TL_COPY.render(), lib: renderLib, set: renderSet })[t]();
    window.scrollTo(0, 0);
  }
  $$('.tabbar button').forEach(b => b.onclick = () => setTab(b.dataset.tab));

  // ------------------------------------------------------------ ekspor
  async function renderFull(p) {
    const c = document.createElement('canvas');
    await R.render(eff(p), c, { getCustomPhoto });
    return c.toDataURL('image/jpeg', +S.set.quality || 0.92);
  }
  function downloadDataUrl(url, name) {
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  // Bagikan: 1 poster -> sesuai pengaturan (tanya / gambar saja / dengan caption); banyak poster -> gambar saja.
  // Caption + banyak gambar tidak konsisten antar-aplikasi (WhatsApp kadang hanya menempel di gambar pertama).
  async function sharePosters(list) {
    if (!list.length) return;
    let withCap = false;
    if (list.length === 1) {
      const mode = S.set.shareCaption || 'ask';
      if (mode === 'with') withCap = true;
      else if (mode === 'ask') {
        const v = await choiceBox('Bagikan poster', 'Mau sertakan caption WhatsApp?', [
          { label: 'Gambar saja', icon: 'image', value: 'img', sub: 'Tanpa caption — paling aman untuk semua aplikasi' },
          { label: 'Gambar + caption', icon: 'copy', value: 'cap', sub: 'Caption lowongan ikut terkirim sebagai teks' },
        ]);
        if (!v) return;
        withCap = v === 'cap';
      }
    }
    return exportPosters(list, true, withCap);
  }
  async function exportPosters(list, share, withCap) {
    if (!list.length) return;
    const m = modal(share ? 'Menyiapkan untuk dibagikan' : (AND ? 'Menyimpan ke galeri' : 'Menyiapkan unduhan'),
      '<div id="xpMsg" class="muted">Memproses 0 dari ' + list.length + '</div><div class="progress"><div id="xpBar"></div></div>', '', { locked: true });
    const uris = [], outs = [];
    let ok = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      $('#xpMsg', m).textContent = 'Memproses ' + (i + 1) + ' dari ' + list.length + ' — ' + fileName(p);
      try {
        const url = await renderFull(p);
        if (AND) {
          const u = AND.saveImage(url.split(',')[1], fileName(p));
          if (u) { uris.push(u); ok++; }
        } else { outs.push({ name: fileName(p), url }); ok++; }
        bumpUsage(p);
      } catch (e) { console.error(e); }
      $('#xpBar', m).style.width = Math.round((i + 1) / list.length * 100) + '%';
    }
    m.close();
    const text = withCap && list.length === 1 ? caption(list[0]) : '';
    if (AND) {
      if (share && uris.length) AND.shareImages(JSON.stringify(uris), text);
      else toast(ok + ' poster tersimpan di Galeri > Pictures/Loker Shelter');
      return;
    }
    if (!outs.length) { toast('Gagal membuat poster'); return; }
    if (share) return webShare(outs, text);
    webDownload(outs);
  }

  // ---- khusus website
  function dataUrlBytes(url) {
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  function ymd() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function uniqueNames(outs) {
    const used = {};
    return outs.map(o => {
      let n = o.name;
      if (used[n]) { used[n]++; n = n.replace(/\.jpg$/i, ' (' + used[n] + ').jpg'); } else used[n] = 1;
      return { name: n, url: o.url };
    });
  }
  // Banyak poster -> 1 file ZIP (tanpa kompresi; JPG memang sudah terkompresi), agar browser tidak minta izin unduh berkali-kali
  const CRC_T = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function makeZip(files) {
    const enc = new TextEncoder(), parts = [], central = [];
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    let offset = 0;
    files.forEach(f => {
      const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, size, true); lh.setUint32(22, size, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size;
    });
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }
  function webDownload(outs) {
    if (outs.length === 1) { downloadDataUrl(outs[0].url, outs[0].name); toast('Poster diunduh: ' + outs[0].name); return; }
    const blob = makeZip(uniqueNames(outs).map(o => ({ name: o.name, data: dataUrlBytes(o.url) })));
    const url = URL.createObjectURL(blob);
    downloadDataUrl(url, 'Poster Loker Shelter - ' + ymd() + '.zip');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(outs.length + ' poster diunduh dalam 1 file ZIP');
  }
  // Web Share butuh ketukan yang masih "segar"; render banyak poster bisa lebih lama dari batas itu,
  // jadi setelah siap ditampilkan tombol "Bagikan sekarang" untuk diketuk.
  function webShare(outs, text) {
    const files = uniqueNames(outs).map(o => new File([dataUrlBytes(o.url)], o.name, { type: 'image/jpeg' }));
    const can = navigator.canShare && navigator.share && navigator.canShare({ files });
    if (!can) {
      toast('Browser ini belum bisa membagikan gambar langsung — poster diunduh');
      webDownload(outs);
      return;
    }
    const m = modal('Siap dibagikan', '<p style="margin:4px 0 6px">' + files.length + ' poster siap. Ketuk <b>Bagikan sekarang</b> lalu pilih WhatsApp atau aplikasi lain.' +
      (text ? ' Caption ikut terkirim.' : '') + '</p>',
      '<button class="btn line" data-dl>' + ic('down') + 'Unduh saja</button><button class="btn pri" data-go>' + ic('share') + 'Bagikan sekarang</button>');
    $('[data-dl]', m).onclick = () => { m.close(); webDownload(outs); };
    $('[data-go]', m).onclick = async () => {
      m.close();
      try { await navigator.share(text ? { files, text } : { files }); }
      catch (e) {
        if (e && e.name === 'AbortError') return;
        toast('Gagal membagikan — poster diunduh');
        webDownload(outs);
      }
    };
  }
  function copyText(t) {
    if (AND && AND.copyText) { AND.copyText(t); toast('Caption disalin'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Caption disalin'), () => {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Caption disalin'); } catch (e) { toast('Gagal menyalin'); }
      ta.remove();
    });
  }
  function shareText(t) {
    if (AND && AND.shareText) AND.shareText(t);
    else if (navigator.share) navigator.share({ text: t }).catch(() => { });
    else copyText(t);
  }

  // ------------------------------------------------------------ daftar poster
  function filteredPosters() {
    const q = norm(S.q);
    return S.posters.filter(p => (S.cat === 'all' || p.cat === S.cat) &&
      (!q || norm(p.posisi + ' ' + p.area + ' ' + p.klien).indexOf(q) >= 0) &&
      (!S.batchIds || S.batchIds.indexOf(p.id) >= 0));
  }
  function renderList() {
    const el = $('#view-list');
    $('#barAct').innerHTML = S.posters.length ? '<button class="ib" id="selToggle">' + ic(S.select ? 'x' : 'select') + (S.select ? 'Batal' : 'Pilih') + '</button>' : '';
    const st = $('#selToggle');
    if (st) st.onclick = () => { S.select = S.select ? null : new Set(); renderList(); };
    if (!S.posters.length) {
      el.innerHTML = '<div class="empty"><img src="assets/icon.png" alt=""><h2>Belum ada poster</h2>' +
        '<p class="muted">Pilih posisi dari pustaka, isi area, dan poster langsung jadi persis seperti template PPT Shelter.</p>' +
        '<div class="row" style="justify-content:center;margin-top:14px;flex-wrap:wrap"><button class="btn pri" id="eNew">' + ic('plus') + 'Poster Baru</button>' +
        '<button class="btn" id="eBatch">' + ic('layers') + 'Buat Massal</button></div></div>';
      $('#eNew').onclick = pickJobForNew;
      $('#eBatch').onclick = () => setTab('batch');
      removeFloating();
      return;
    }
    const list = filteredPosters();
    let html = '';
    if (S.batchIds) {
      html += '<div class="banner"><b>' + S.batchIds.length + ' poster baru dari Buat Massal</b><div class="muted">Cek sekilas, ketuk poster untuk menyunting, lalu simpan sekaligus.</div>' +
        '<div class="row"><button class="btn ok sm" data-bsave>' + ic('down') + 'Simpan Semua</button><button class="btn pri sm" data-bshare>' + ic('share') + 'Bagikan Semua</button><button class="btn ghost sm" data-bclose>Tampilkan semua poster</button></div></div>';
    }
    html += '<div class="toolbar"><div class="search"><svg class="i"><use href="#i-search"/></svg><input class="t" id="q" placeholder="Cari posisi / area / klien" value="' + esc(S.q) + '"></div></div>';
    html += '<div class="chips scroll" style="margin-bottom:12px">' + [['all', 'Semua (' + S.posters.length + ')']].concat(D.CATS.map(c => [c.id, c.name])).map(c =>
      '<button class="chip ' + (S.cat === c[0] ? 'on' : '') + '" data-cat="' + c[0] + '">' + esc(c[1]) + '</button>').join('') + '</div>';
    if (list.length > 1 && !S.select && !S.batchIds) {
      html += '<div class="row" style="margin-bottom:12px"><span class="muted grow">' + list.length + ' poster' + (S.q || S.cat !== 'all' ? ' (sesuai filter)' : '') + '</span>' +
        '<button class="btn sm ok" data-allsave>' + ic('down') + 'Simpan semua</button><button class="btn sm pri" data-allshare>' + ic('share') + 'Bagikan semua</button></div>';
    }
    html += '<div class="grid">' + list.map(p => {
      const sel = S.select && S.select.has(p.id);
      return '<div class="pc ' + (sel ? 'sel' : '') + '" data-id="' + p.id + '"><div class="th"><img data-th="' + p.id + '" alt=""></div>' +
        (S.select ? '<div class="ck">' + ic('check') + '</div>' : '<button class="more" data-more="' + p.id + '">' + ic('more') + '</button>') +
        '<div class="meta"><b>' + esc(R.coreTitle(p.posisi) || '(tanpa posisi)') + '</b><span>' + esc(p.area || 'Area belum diisi') + (p.klien ? ' · ' + esc(p.klien) : '') + '</span></div></div>';
    }).join('') + '</div>';
    if (!list.length) html += '<p class="muted" style="text-align:center;margin-top:20px">Tidak ada poster yang cocok.</p>';
    el.innerHTML = html;
    const q = $('#q', el);
    q.oninput = () => { S.q = q.value; const pos = q.selectionStart; renderList(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    $$('[data-cat]', el).forEach(b => b.onclick = () => { S.cat = b.dataset.cat; renderList(); });
    $$('.pc', el).forEach(c => c.onclick = e => {
      if (e.target.closest('[data-more]')) return;
      const id = c.dataset.id;
      if (S.select) { S.select.has(id) ? S.select.delete(id) : S.select.add(id); renderList(); } else openEditor(id);
    });
    $$('[data-more]', el).forEach(b => b.onclick = () => posterMenu(b.dataset.more));
    const allSave = $('[data-allsave]', el), allShare = $('[data-allshare]', el);
    if (allSave) allSave.onclick = () => exportPosters(filteredPosters(), false);
    if (allShare) allShare.onclick = async () => {
      const l = filteredPosters();
      if (l.length > 10 && !await confirmBox('Bagikan semua', 'Bagikan ' + l.length + ' poster sekaligus (gambar saja, tanpa caption)?' + (AND ? ' Semua poster juga tersimpan di galeri.' : ''), 'Bagikan')) return;
      sharePosters(l);
    };
    if (S.batchIds) {
      $('[data-bsave]', el).onclick = () => exportPosters(S.posters.filter(p => S.batchIds.indexOf(p.id) >= 0), false);
      $('[data-bshare]', el).onclick = () => sharePosters(S.posters.filter(p => S.batchIds.indexOf(p.id) >= 0));
      $('[data-bclose]', el).onclick = () => { S.batchIds = null; renderList(); };
    }
    list.forEach(p => thumbFor(p).then(t => {
      const img = $('img[data-th="' + p.id + '"]');
      if (t && img) {
        img.src = t.url;
        if (t.info && t.info.overflow && !img.parentNode.parentNode.querySelector('.warnflag')) {
          const f = document.createElement('div'); f.className = 'warnflag'; f.textContent = 'Teks terlalu padat';
          img.parentNode.parentNode.appendChild(f);
        }
      }
    }));
    renderFloating();
  }
  function removeFloating() { $$('.fab,.selbar').forEach(x => x.remove()); }
  function renderFloating() {
    removeFloating();
    if (S.tab !== 'list') return;
    if (S.select) {
      const n = S.select.size;
      const bar = document.createElement('div');
      bar.className = 'selbar';
      bar.innerHTML = '<div class="in"><span>' + n + ' dipilih</span><button class="btn line sm" data-all>Semua</button>' +
        '<button class="btn ok" data-s ' + (n ? '' : 'disabled') + '>' + ic('down') + 'Simpan</button><button class="btn pri" data-sh ' + (n ? '' : 'disabled') + '>' + ic('share') + 'Bagikan</button>' +
        '<button class="btn danger" data-d ' + (n ? '' : 'disabled') + '>' + ic('trash') + '</button></div>';
      document.body.appendChild(bar);
      const chosen = () => S.posters.filter(p => S.select.has(p.id));
      $('[data-all]', bar).onclick = () => { const f = filteredPosters(); const all = f.every(p => S.select.has(p.id)); f.forEach(p => all ? S.select.delete(p.id) : S.select.add(p.id)); renderList(); };
      $('[data-s]', bar).onclick = () => exportPosters(chosen(), false);
      $('[data-sh]', bar).onclick = () => sharePosters(chosen());
      $('[data-d]', bar).onclick = async () => {
        if (await confirmBox('Hapus poster', 'Hapus ' + n + ' poster terpilih? Gambar yang sudah ' + (AND ? 'tersimpan di galeri' : 'diunduh') + ' tidak ikut terhapus.', 'Hapus', true)) {
          S.posters = S.posters.filter(p => !S.select.has(p.id)); savePosters(); S.select = new Set(); renderList();
        }
      };
    } else {
      const fab = document.createElement('button');
      fab.className = 'fab';
      fab.innerHTML = ic('plus') + 'Poster Baru';
      fab.onclick = pickJobForNew;
      document.body.appendChild(fab);
    }
  }
  async function posterMenu(id) {
    const p = S.posters.find(x => x.id === id);
    if (!p) return;
    const v = await choiceBox(R.coreTitle(p.posisi) || 'Poster', esc(p.area || ''), [
      { label: 'Sunting', icon: 'edit', value: 'edit' },
      { label: 'Duplikat ke area lain', icon: 'pin', value: 'areas', sub: 'Satu posisi, banyak area sekaligus' },
      { label: 'Duplikat', icon: 'dup', value: 'dup' },
      { label: AND ? 'Simpan ke galeri' : 'Unduh gambar', icon: 'down', value: 'save' },
      { label: 'Bagikan', icon: 'share', value: 'share' },
      { label: 'Salin caption WhatsApp', icon: 'copy', value: 'cap' },
      { label: 'Buat copywriting', icon: 'book', value: 'copy', sub: 'Teks loker siap tempel, tersimpan di database' },
      { label: 'Hapus', icon: 'trash', value: 'del' },
    ]);
    if (v === 'edit') openEditor(id);
    if (v === 'areas') dupToAreas(p);
    if (v === 'dup') { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.created = c.updated = Date.now(); S.posters.splice(S.posters.indexOf(p) + 1, 0, c); savePosters(); renderList(); toast('Poster diduplikat'); }
    if (v === 'save') exportPosters([p], false);
    if (v === 'share') sharePosters([p]);
    if (v === 'cap') copyText(caption(p));
    if (v === 'copy') window.TL_COPY.fromPoster(p);
    if (v === 'del' && await confirmBox('Hapus poster', 'Hapus poster ini?', 'Hapus', true)) { S.posters = S.posters.filter(x => x.id !== id); savePosters(); renderList(); }
  }

  // Pemilih posisi untuk poster baru
  function jobListHtml(filter, multi, chosen) {
    const q = norm(filter);
    const js = jobs().filter(j => !q || norm(j.posisi + ' ' + (j.alias || []).join(' ')).indexOf(q) >= 0);
    let h = '';
    D.CATS.forEach(c => {
      const g = js.filter(j => j.cat === c.id);
      if (!g.length) return;
      h += '<div class="grp">' + esc(c.name) + '</div>';
      g.forEach(j => {
        const on = multi && chosen && chosen.indexOf(j.id) >= 0;
        h += '<button class="jobitem ' + (on ? 'on' : '') + '" data-job="' + j.id + '"><img src="' + thumbSrc(j.photo) + '" alt="">' +
          '<div class="tx"><b>' + esc(j.posisi) + '</b><span>' + esc(j.q.slice(0, 3).map(x => R.fill(x, { area: 'Area', klien: '' })).join(' · ')) + '</span></div>' +
          (multi ? '<div class="ck">' + ic('check') + '</div>' : '') + '</button>';
      });
    });
    return h || '<p class="muted">Tidak ada posisi yang cocok. Ketik nama posisi lalu pilih "Pakai posisi baru".</p>';
  }
  function thumbSrc(photo) {
    if (photo && photo.indexOf('custom:') === 0) {
      const c = S.customPhotos.find(x => 'custom:' + x.id === photo);
      return c ? c.thumb : 'assets/thumbs/pabrik_pria.jpg';
    }
    return 'assets/thumbs/' + (photo || 'pabrik_pria') + '.jpg';
  }
  function pickJobForNew() {
    const m = modal('Poster baru — pilih posisi',
      '<div class="search" style="margin-bottom:6px"><svg class="i"><use href="#i-search"/></svg><input class="t" id="pjq" placeholder="Cari atau ketik posisi baru"></div>' +
      '<div id="pjnew"></div><div class="joblist" id="pjl">' + jobListHtml('') + '</div>', '');
    const inp = $('#pjq', m);
    const bind = () => $$('[data-job]', m).forEach(b => b.onclick = () => { m.close(); createFromJob(jobById(b.dataset.job)); });
    inp.oninput = () => {
      $('#pjl', m).innerHTML = jobListHtml(inp.value);
      $('#pjnew', m).innerHTML = inp.value.trim() ? '<button class="btn block" id="pjn" style="margin:6px 0">' + ic('plus') + 'Pakai posisi baru: ' + esc(inp.value.trim().toUpperCase()) + '</button>' : '';
      const nb = $('#pjn', m);
      if (nb) nb.onclick = () => { m.close(); createBlank(inp.value.trim().toUpperCase()); };
      bind();
    };
    bind();
  }
  function createFromJob(job) {
    const p = newPoster(job, { area: S.areas[0] || '' });
    S.posters.unshift(p); savePosters();
    openEditor(p.id);
  }
  function createBlank(title) {
    const m = matchJobs(title, 1)[0];
    const cat = m ? m.cat : guessCat(title);
    const p = newPoster(null, { posisi: title, cat, photo: m ? m.photo : CAT_PHOTO[cat], kualifikasi: m ? m.q.slice() : D.CAT_DEFAULT[cat].slice(), area: S.areas[0] || '' });
    S.posters.unshift(p); savePosters();
    openEditor(p.id);
    if (m) toast('Kualifikasi diisi dari pola ' + m.posisi + ' — silakan sesuaikan');
  }

  // Duplikat ke banyak area
  function dupToAreas(p) {
    const chosen = [];
    const draw = () => '<p class="muted" style="margin-top:0">Pilih area tujuan. Teks area di kualifikasi (misal "Penempatan Wings ' + esc(R.titleCase(p.area || 'Semarang')) + '") ikut diganti otomatis.</p>' +
      '<div class="chips" id="da">' + allAreas().filter(a => a !== p.area).map(a => '<button class="chip ' + (chosen.indexOf(a) >= 0 ? 'on' : '') + '" data-a="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
      '<div class="row" style="margin-top:10px"><input class="t grow" id="dan" placeholder="Area lain, pisahkan dengan koma"><button class="btn" id="dab">Tambah</button></div>';
    const m = modal('Duplikat ke area lain', draw(), '<button class="btn pri block" id="dago">Buat poster</button>');
    const bind = () => {
      $$('[data-a]', m).forEach(b => b.onclick = () => { const a = b.dataset.a; const i = chosen.indexOf(a); i >= 0 ? chosen.splice(i, 1) : chosen.push(a); b.classList.toggle('on'); upd(); });
      $('#dab', m).onclick = () => {
        $('#dan', m).value.split(/[,;\n]/).map(s => s.trim().toUpperCase()).filter(Boolean).forEach(a => { if (chosen.indexOf(a) < 0) chosen.push(a); rememberArea(a); });
        $('.bd', m).innerHTML = draw(); bind(); upd();
      };
    };
    const upd = () => { $('#dago', m).textContent = chosen.length ? 'Buat ' + chosen.length + ' poster' : 'Buat poster'; };
    bind();
    $('#dago', m).onclick = () => {
      if (!chosen.length) { toast('Pilih minimal satu area'); return; }
      const ids = [];
      chosen.forEach(a => {
        const c = JSON.parse(JSON.stringify(p));
        c.id = uid(); c.area = a; c.created = c.updated = Date.now();
        c.kualifikasi = c.kualifikasi.map(q => swapArea(q, p.area, a));
        c.posisi = swapArea(c.posisi, p.area, a);
        S.posters.splice(S.posters.indexOf(p) + 1, 0, c); ids.push(c.id);
      });
      savePosters(); m.close();
      closeEditor();
      S.batchIds = [p.id].concat(ids); S.q = ''; S.cat = 'all';
      setTab('list');
      toast(ids.length + ' poster dibuat');
    };
  }
  function swapArea(text, from, to) {
    if (!from) return text;
    const core = s => String(s).replace(/\s*\(.*?\)\s*/g, ' ').trim();
    const f = core(from), t = core(to);
    if (!f) return text;
    const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return String(text).replace(re, m => m === m.toUpperCase() ? t.toUpperCase() : R.titleCase(t));
  }

  // ------------------------------------------------------------ editor
  let ED = null; // { p, el, timer, qtab }
  function openEditor(id) {
    const p = S.posters.find(x => x.id === id);
    if (!p) return;
    removeFloating();
    const el = document.createElement('div');
    el.className = 'sheet';
    el.innerHTML = '<header class="appbar"><button class="ib" data-close>' + ic('back') + '</button><div class="ttl"><b>Sunting Poster</b><small>Tersimpan otomatis</small></div><div class="sp"></div>' +
      '<button class="ib" data-areas title="Duplikat ke area lain">' + ic('pin') + '</button><button class="ib" data-menu>' + ic('more') + '</button></header>' +
      '<div class="body"><div class="wrap"></div></div><canvas class="pvfloat" id="pvMini" width="324" height="512"></canvas>' +
      '<div class="foot"><div class="in"><button class="btn line" data-cap>' + ic('copy') + 'Caption</button><button class="btn ok" data-save>' + ic('down') + 'Simpan</button><button class="btn pri" data-share>' + ic('share') + 'Bagikan</button></div></div>';
    document.body.appendChild(el);
    ED = { p, el, timer: null, qtab: null };
    pushLayer(closeEditor);
    $('[data-close]', el).onclick = () => closeEditor();
    $('[data-save]', el).onclick = () => exportPosters([ED.p], false);
    $('[data-share]', el).onclick = () => sharePosters([ED.p]);
    $('[data-cap]', el).onclick = showCaption;
    $('[data-areas]', el).onclick = () => dupToAreas(ED.p);
    $('[data-menu]', el).onclick = editorMenu;
    buildEditor();
  }
  function closeEditor(fromPop) {
    if (!ED) return;
    dropLayer(closeEditor, fromPop === true);
    rememberArea(ED.p.area);
    ED.el.remove();
    ED = null;
    if (S.tab === 'list') renderList();
  }
  async function editorMenu() {
    const p = ED.p;
    const v = await choiceBox('Opsi poster', '', [
      { label: 'Buat copywriting', icon: 'copy', value: 'copy', sub: 'Teks loker dari poster ini, tersimpan di database' },
      { label: 'Simpan sebagai template pustaka', icon: 'book', value: 'lib', sub: 'Posisi + kualifikasi + foto bisa dipakai ulang' },
      { label: 'Duplikat', icon: 'dup', value: 'dup' },
      { label: 'Lihat ukuran penuh', icon: 'image', value: 'zoom' },
      { label: 'Hapus poster', icon: 'trash', value: 'del' },
    ]);
    if (v === 'lib') saveToLibrary(p);
    if (v === 'copy') window.TL_COPY.fromPoster(p);
    if (v === 'zoom') zoomPreview();
    if (v === 'dup') {
      const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.created = c.updated = Date.now();
      S.posters.splice(S.posters.indexOf(p) + 1, 0, c); savePosters(); closeEditor(); openEditor(c.id); toast('Duplikat dibuat — sekarang menyunting salinannya');
    }
    if (v === 'del' && await confirmBox('Hapus poster', 'Hapus poster ini?', 'Hapus', true)) {
      S.posters = S.posters.filter(x => x.id !== p.id); savePosters(); closeEditor();
    }
  }
  function touch() {
    ED.p.updated = Date.now();
    savePosters();
    clearTimeout(ED.timer);
    ED.timer = setTimeout(drawPreview, 160);
  }
  async function drawPreview() {
    if (!ED) return;
    const cv = $('#pv', ED.el);
    const info = await R.render(eff(ED.p), cv, { getCustomPhoto });
    const mini = ED && $('#pvMini', ED.el);
    if (mini) mini.getContext('2d').drawImage(cv, 0, 0, mini.width, mini.height);
    const st = $('#pvStat', ED.el);
    if (!st) return;
    const fs = info.listSize;
    st.innerHTML = '<div class="stat"><b>' + esc(fileName(ED.p)) + '</b>1296 × 2048 px · JPG</div>' +
      '<div class="stat"><b>Link: ' + esc(catName(ED.p.cat)) + '</b>' + esc(ED.p.showLink === false ? 'Tidak ditampilkan' : effLink(ED.p)) + '</div>' +
      (info.overflow ? '<div class="note warn">' + ic('alert') + '<span>Kualifikasi terlalu panjang. Kurangi baris atau persingkat kalimat.</span></div>'
        : '<div class="stat"><b>Ukuran teks kualifikasi ' + Math.round(fs / 52 * 100) + '%</b>' + (fs < 44 ? 'Mulai mengecil, idealnya maks 6 baris' : 'Pas dan mudah dibaca') + '</div>');
  }
  function zoomPreview() {
    const cv = $('#pv', ED.el);
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = '<img alt="">';
    $('img', z).src = cv.toDataURL('image/jpeg', 0.9);
    z.onclick = () => z.remove();
    document.body.appendChild(z);
  }
  function showCaption() {
    const t = caption(ED.p);
    const m = modal('Caption WhatsApp / Instagram', '<textarea class="t" rows="14" id="capt">' + esc(t) + '</textarea><p class="muted">Pilih "Gambar + caption" saat membagikan 1 poster agar caption ikut terkirim.</p>',
      '<button class="btn line" data-sh>' + ic('share') + 'Bagikan teks</button><button class="btn pri" data-cp>' + ic('copy') + 'Salin</button>');
    $('[data-cp]', m).onclick = () => { copyText($('#capt', m).value); m.close(); };
    $('[data-sh]', m).onclick = () => { shareText($('#capt', m).value); m.close(); };
  }

  function buildEditor() {
    const p = ED.p;
    const w = $('.wrap', ED.el);
    w.innerHTML =
      '<div class="preview"><canvas id="pv"></canvas><div class="side" id="pvStat"></div></div>' +
      // 1 posisi
      '<div class="card"><h3><span class="n">1</span>Posisi & kategori</h3>' +
      '<div style="position:relative"><input class="t" id="fPos" placeholder="Contoh: OPERATOR GUDANG" value="' + esc(p.posisi) + '" autocomplete="off"><div id="posSug"></div></div>' +
      '<div id="simJobs"></div>' +
      '<label class="f">Kategori pelamar (menentukan link)</label><div class="seg" id="fCat">' +
      D.CATS.map(c => '<button data-c="' + c.id + '" class="' + (p.cat === c.id ? 'on' : '') + '">' + esc(c.name) + '</button>').join('') + '</div>' +
      '<div class="muted" id="catHint" style="margin-top:6px"></div>' +
      '<label class="switch"><input type="checkbox" id="fShowLink" ' + (p.showLink !== false ? 'checked' : '') + '><span class="tg"></span><span class="lb">Tampilkan link pendaftaran<small id="linkNow"></small></span></label>' +
      '<details ' + (p.linkCustom ? 'open' : '') + '><summary class="muted">Pakai link khusus untuk poster ini</summary><input class="t" id="fLinkC" style="margin-top:6px" placeholder="Kosongkan = otomatis dari kategori" value="' + esc(p.linkCustom) + '"></details>' +
      '<label class="switch"><input type="checkbox" id="fUpper" ' + (p.upper !== false ? 'checked' : '') + '><span class="tg"></span><span class="lb">Judul huruf kapital</span></label></div>' +
      // 2 area
      '<div class="card"><h3><span class="n">2</span>Area & penempatan</h3>' +
      '<input class="t" id="fArea" placeholder="Contoh: SEMARANG (TERBOYO)" value="' + esc(p.area) + '">' +
      '<div class="chips scroll" id="areaChips" style="margin-top:8px"></div>' +
      '<label class="f">Klien / penempatan (opsional, mengisi {KLIEN})</label><input class="t" id="fKlien" placeholder="Contoh: Wings" value="' + esc(p.klien) + '">' +
      '<div class="chips scroll" id="klienChips" style="margin-top:8px">' + D.KLIEN.map(k => '<button class="chip" data-k="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div></div>' +
      // 3 kualifikasi
      '<div class="card"><h3><span class="n">3</span>Kualifikasi<span class="sp"></span><button class="btn sm" id="qAuto">' + ic('wand') + 'Isi otomatis</button></h3>' +
      '<div id="qList"></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn sm line grow" id="qAdd">' + ic('plus') + 'Tambah baris</button><button class="btn sm line grow" id="qBuild">' + ic('edit') + 'Pendidikan & usia cepat</button></div>' +
      '<div class="muted" style="margin:10px 0 6px">Rekomendasi — ketuk untuk menambah. <span style="white-space:nowrap">{Area} & {KLIEN} terisi otomatis.</span></div>' +
      '<div class="tabs" id="qTabs"></div><div class="chips" id="qSug"></div></div>' +
      // 4 foto
      '<div class="card"><h3><span class="n">4</span>Foto latar</h3><div class="photos" id="phList"></div><div id="phAdj"></div>' +
      '<input type="file" id="phFile" accept="image/*" hidden></div>' +
      // 5 kontak
      '<div class="card"><h3><span class="n">5</span>Kontak</h3>' +
      '<label class="f">Nomor WhatsApp</label><input class="t" id="fPh1" inputmode="tel" value="' + esc(p.phones[0] || '') + '">' +
      '<label class="f">Nomor kedua (opsional)</label><input class="t" id="fPh2" inputmode="tel" placeholder="Kosongkan bila tidak ada" value="' + esc(p.phones[1] || '') + '"></div>' +
      // 6 opsi
      '<div class="card"><h3><span class="n">6</span>Opsi tambahan</h3>' +
      '<label class="switch"><input type="checkbox" id="fWalk" ' + (p.walkinOn ? 'checked' : '') + '><span class="tg"></span><span class="lb">Walk in interview<small>Tambah jadwal hari, jam & lokasi (kotak kuning)</small></span></label>' +
      '<div id="walkBox"></div>' +
      '<label class="switch"><input type="checkbox" id="fMail" ' + (p.emailOn ? 'checked' : '') + '><span class="tg"></span><span class="lb">Kirim lamaran via email<small>Ditulis di bawah kotak Daftar Sekarang</small></span></label>' +
      '<div id="mailBox"></div></div>';

    drawPreview();
    $('#pv', w).onclick = zoomPreview;
    const body = $('.body', ED.el), pvBox = $('.preview', w), mini = $('#pvMini', ED.el);
    let ticking = false;
    body.onscroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        mini.classList.toggle('on', body.scrollTop > pvBox.offsetTop + pvBox.offsetHeight - 40);
      });
    };
    mini.onclick = zoomPreview;

    // posisi
    const fPos = $('#fPos', w);
    fPos.oninput = () => { p.posisi = fPos.value; touch(); showPosSug(); renderSimilar(); };
    fPos.onfocus = showPosSug;
    fPos.onblur = () => setTimeout(() => { const b = $('#posSug', w); if (b) b.innerHTML = ''; }, 200);
    renderSimilar();
    $$('#fCat button', w).forEach(b => b.onclick = () => {
      p.cat = b.dataset.c; $$('#fCat button', w).forEach(x => x.classList.toggle('on', x === b)); updLink(); touch(); renderQSug();
    });
    $('#fShowLink', w).onchange = e => { p.showLink = e.target.checked; updLink(); touch(); };
    $('#fLinkC', w).oninput = e => { p.linkCustom = e.target.value; updLink(); touch(); };
    $('#fUpper', w).onchange = e => { p.upper = e.target.checked; touch(); };
    updLink();

    // area
    const fArea = $('#fArea', w);
    fArea.oninput = () => { p.area = fArea.value.toUpperCase(); touch(); };
    fArea.onblur = () => { fArea.value = p.area; };
    renderAreaChips();
    $('#fKlien', w).oninput = e => { p.klien = e.target.value; touch(); };
    $$('[data-k]', w).forEach(b => b.onclick = () => { p.klien = p.klien === b.dataset.k ? '' : b.dataset.k; $('#fKlien', w).value = p.klien; touch(); });

    // kualifikasi
    renderQ(); renderQSug();
    $('#qAdd', w).onclick = () => { p.kualifikasi.push(''); touch(); renderQ(); const t = $$('#qList textarea', w).pop(); if (t) t.focus(); };
    $('#qAuto', w).onclick = autoFill;
    $('#qBuild', w).onclick = quickBuilder;

    // foto
    renderPhotos();
    $('#phFile', w).onchange = onPhotoFile;

    // kontak
    $('#fPh1', w).oninput = e => { p.phones[0] = e.target.value; p.phones = p.phones.slice(0, 2); touch(); };
    $('#fPh2', w).oninput = e => { p.phones[1] = e.target.value; touch(); };

    // walk-in & email
    $('#fWalk', w).onchange = e => { p.walkinOn = e.target.checked; if (p.walkinOn) p.template = 'walkin'; else p.template = 'loker'; renderWalk(); touch(); };
    $('#fMail', w).onchange = e => { p.emailOn = e.target.checked; renderMail(); touch(); };
    renderWalk(); renderMail();
  }

  function updLink() {
    const p = ED.p;
    const c = D.CATS.find(x => x.id === p.cat);
    $('#catHint', ED.el).textContent = c ? c.hint : '';
    $('#linkNow', ED.el).textContent = effLink(p);
  }
  function showPosSug() {
    const box = $('#posSug', ED.el);
    const v = ED.p.posisi.trim();
    if (!v) { box.innerHTML = ''; return; }
    const q = norm(v);
    const list = jobs().filter(j => norm(j.posisi).indexOf(q) >= 0 && norm(j.posisi) !== q).slice(0, 6);
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="sugbox">' + list.map(j => '<button data-j="' + j.id + '"><b>' + esc(j.posisi) + '</b><span class="badge ' + j.cat + '">' + esc(catName(j.cat)) + '</span></button>').join('') + '</div>';
    $$('[data-j]', box).forEach(b => b.onmousedown = e => { e.preventDefault(); applyJob(jobById(b.dataset.j), true); box.innerHTML = ''; });
  }
  function renderSimilar() {
    const box = $('#simJobs', ED.el);
    const p = ED.p;
    const m = matchJobs(p.posisi, 3).filter(j => j.id !== p.jobId);
    if (!p.posisi.trim() || !m.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="muted" style="margin:8px 0 6px">Pakai kualifikasi dari posisi mirip:</div><div class="chips">' +
      m.map(j => '<button class="chip sug" data-sj="' + j.id + '"><b>' + esc(j.posisi) + '</b>' + j.q.length + ' baris</button>').join('') + '</div>';
    $$('[data-sj]', box).forEach(b => b.onclick = () => applyJob(jobById(b.dataset.sj), false));
  }
  async function applyJob(j, setTitle) {
    if (!j) return;
    const p = ED.p;
    let mode = 'all';
    const hasQ = p.kualifikasi.filter(s => s.trim()).length;
    if (hasQ) {
      mode = await choiceBox('Terapkan ' + j.posisi, 'Kualifikasi sekarang sudah terisi ' + hasQ + ' baris.', [
        { label: 'Ganti kualifikasi', icon: 'wand', value: 'all', sub: 'Pakai ' + j.q.length + ' baris dari pustaka + kategori + foto' },
        { label: 'Tambahkan yang belum ada', icon: 'plus', value: 'merge' },
        { label: 'Hanya kategori & foto', icon: 'image', value: 'meta' },
      ]);
      if (!mode) return;
    }
    if (setTitle) p.posisi = j.posisi;
    p.cat = j.cat; p.photo = j.photo; p.jobId = j.id;
    if (mode === 'all') p.kualifikasi = j.q.slice();
    if (mode === 'merge') j.q.forEach(q => { if (!p.kualifikasi.some(x => norm(x) === norm(q))) p.kualifikasi.push(q); });
    touch(); buildEditor();
    toast('Diterapkan: ' + j.posisi);
  }
  function renderAreaChips() {
    const box = $('#areaChips', ED.el);
    box.innerHTML = allAreas().map(a => '<button class="chip ' + (ED.p.area === a ? 'on' : '') + '" data-ar="' + esc(a) + '">' + esc(a) + '</button>').join('');
    $$('[data-ar]', box).forEach(b => b.onclick = () => { ED.p.area = b.dataset.ar; $('#fArea', ED.el).value = ED.p.area; touch(); renderAreaChips(); });
  }

  function renderQ() {
    const p = ED.p;
    const box = $('#qList', ED.el);
    if (!p.kualifikasi.length) { box.innerHTML = '<p class="muted">Belum ada kualifikasi. Ketuk "Isi otomatis" atau pilih dari rekomendasi.</p>'; return; }
    box.innerHTML = p.kualifikasi.map((q, i) => {
      const fx = typoFix(q);
      return '<div class="qrow"><div class="no">' + (i + 1) + '</div><div class="grow"><textarea class="t" rows="1" data-qi="' + i + '">' + esc(q) + '</textarea>' +
        (fx !== q ? '<div class="fix">Kemungkinan salah ketik → ' + esc(fx) + '<button data-fx="' + i + '">Perbaiki</button></div>' : '') + '</div>' +
        '<div class="acts"><button class="iconbtn" data-qu="' + i + '" ' + (i ? '' : 'disabled') + '>' + ic('up') + '</button><button class="iconbtn" data-qd="' + i + '" ' + (i < p.kualifikasi.length - 1 ? '' : 'disabled') + '>' + ic('dn') + '</button></div>' +
        '<button class="iconbtn" data-qx="' + i + '" style="color:var(--danger)">' + ic('trash') + '</button></div>';
    }).join('');
    $$('textarea', box).forEach(t => {
      // Saat mengetik hanya menambah tinggi (mengatur ke 'auto' tiap ketikan membuat halaman meloncat)
      const grow = () => { if (t.scrollHeight > t.clientHeight + 1) t.style.height = t.scrollHeight + 'px'; };
      t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px';
      t.oninput = () => { p.kualifikasi[+t.dataset.qi] = t.value.replace(/\n/g, ' ').replace(/^\s*-\s*/, ''); grow(); touch(); };
      t.onblur = () => { renderQ(); renderQSug(); };
      t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const i = +t.dataset.qi; p.kualifikasi.splice(i + 1, 0, ''); touch(); renderQ(); const n = $('[data-qi="' + (i + 1) + '"]', box); if (n) n.focus(); } };
    });
    $$('[data-fx]', box).forEach(b => b.onmousedown = e => { e.preventDefault(); const i = +b.dataset.fx; p.kualifikasi[i] = typoFix(p.kualifikasi[i]); touch(); renderQ(); });
    $$('[data-qu]', box).forEach(b => b.onclick = () => { const i = +b.dataset.qu; [p.kualifikasi[i - 1], p.kualifikasi[i]] = [p.kualifikasi[i], p.kualifikasi[i - 1]]; touch(); renderQ(); });
    $$('[data-qd]', box).forEach(b => b.onclick = () => { const i = +b.dataset.qd; [p.kualifikasi[i + 1], p.kualifikasi[i]] = [p.kualifikasi[i], p.kualifikasi[i + 1]]; touch(); renderQ(); });
    $$('[data-qx]', box).forEach(b => b.onclick = () => { p.kualifikasi.splice(+b.dataset.qx, 1); touch(); renderQ(); renderQSug(); });
  }

  // Rekomendasi: skor = cocok dgn posisi mirip + relevansi kategori + seberapa sering dipakai
  function sugGroups() {
    const p = ED.p;
    const have = new Set(p.kualifikasi.map(norm));
    const sim = matchJobs(p.posisi, 3);
    const simQ = new Set();
    sim.forEach(j => j.q.forEach(q => simQ.add(q)));
    const score = s => (simQ.has(s) ? 10 : 0) + (D.CAT_HINT[p.cat] && D.CAT_HINT[p.cat].test(s) ? 3 : 0) + Math.min(S.usage[s] || 0, 12) * 0.7;
    const groups = [];
    const smart = Array.from(simQ).filter(s => !have.has(norm(s)));
    const used = Object.keys(S.usage).sort((a, b) => S.usage[b] - S.usage[a]).filter(s => !have.has(norm(s))).slice(0, 14);
    if (smart.length) groups.push(['Cocok untuk posisi ini', smart]);
    if (used.length) groups.push(['Sering dipakai', used]);
    Object.keys(D.SUGGEST).forEach(g => {
      const arr = D.SUGGEST[g].filter(s => !have.has(norm(s))).sort((a, b) => score(b) - score(a));
      if (arr.length) groups.push([g, arr]);
    });
    return groups;
  }
  function renderQSug() {
    if (!ED) return;
    const groups = sugGroups();
    if (!groups.length) { $('#qTabs', ED.el).innerHTML = ''; $('#qSug', ED.el).innerHTML = ''; return; }
    if (!ED.qtab || !groups.some(g => g[0] === ED.qtab)) ED.qtab = groups[0][0];
    $('#qTabs', ED.el).innerHTML = groups.map(g => '<button class="' + (g[0] === ED.qtab ? 'on' : '') + '" data-tb="' + esc(g[0]) + '">' + esc(g[0]) + '</button>').join('');
    $$('[data-tb]', ED.el).forEach(b => b.onclick = () => { ED.qtab = b.dataset.tb; renderQSug(); });
    const cur = groups.find(g => g[0] === ED.qtab)[1];
    const p = ED.p;
    $('#qSug', ED.el).innerHTML = cur.map((s, i) => '<button class="chip sug" data-sg="' + i + '"><b>+</b>' + esc(s) + '</button>').join('');
    $$('[data-sg]', ED.el).forEach(b => b.onclick = () => {
      const s = cur[+b.dataset.sg];
      const empty = p.kualifikasi.findIndex(x => !x.trim());
      if (empty >= 0) p.kualifikasi[empty] = s; else p.kualifikasi.push(s);
      touch(); renderQ(); renderQSug();
    });
  }
  async function autoFill() {
    const p = ED.p;
    const m = matchJobs(p.posisi, 1)[0];
    const base = m ? m.q.slice() : D.CAT_DEFAULT[p.cat].slice();
    if (p.kualifikasi.filter(s => s.trim()).length && !await confirmBox('Isi otomatis', 'Ganti kualifikasi sekarang dengan rekomendasi ' + (m ? 'dari pola <b>' + esc(m.posisi) + '</b>' : 'standar kategori <b>' + esc(catName(p.cat)) + '</b>') + '?', 'Ganti')) return;
    p.kualifikasi = base;
    if (m && !p.jobId) { p.photo = m.photo; p.cat = m.cat; }
    touch(); buildEditor();
  }
  function quickBuilder() {
    const p = ED.p;
    const m = modal('Pendidikan & usia cepat',
      '<label class="f">Pendidikan minimal</label><select class="t" id="qbE"><option value="">(tidak diubah)</option>' +
      ['SMP', 'SMA/SMK', 'SLTA', 'SMP/SMA/SMK', 'D3', 'D3/S1', 'S1'].map(x => '<option>' + x + '</option>').join('') + '</select>' +
      '<label class="f">Jurusan (opsional)</label><input class="t" id="qbJ" placeholder="Contoh: Akuntansi / Teknik Mesin">' +
      '<label class="f">Jenis kelamin</label><div class="seg" id="qbG">' + ['', 'Laki-laki', 'Perempuan', 'Laki-laki/Perempuan'].map((g, i) => '<button data-g="' + g + '" class="' + (i ? '' : 'on') + '">' + (g || 'Bebas') + '</button>').join('') + '</div>' +
      '<div class="row"><div class="grow"><label class="f">Usia min</label><input class="t" id="qbMin" inputmode="numeric" placeholder="18"></div><div class="grow"><label class="f">Usia maks</label><input class="t" id="qbMax" inputmode="numeric" placeholder="35"></div></div>' +
      '<div class="note" style="margin-top:12px" id="qbPrev"></div>',
      '<button class="btn pri block" id="qbOk">Terapkan ke kualifikasi</button>');
    let g = '';
    $$('#qbG button', m).forEach(b => b.onclick = () => { g = b.dataset.g; $$('#qbG button', m).forEach(x => x.classList.toggle('on', x === b)); prev(); });
    const lines = () => {
      const e = $('#qbE', m).value, jr = $('#qbJ', m).value.trim(), mn = $('#qbMin', m).value.trim(), mx = $('#qbMax', m).value.trim();
      let edu = '';
      if (e) edu = (/D3|S1/.test(e) ? 'Pendidikan Minimal ' : 'Pendidikan min ') + e + (jr ? ' ' + jr : '');
      let age = '';
      if (mn && mx) age = 'usia ' + mn + ' – ' + mx + ' tahun'; else if (mx) age = 'usia maksimal ' + mx + ' tahun'; else if (mn) age = 'usia minimal ' + mn + ' tahun';
      let ag = g ? g + (age ? ' ' + age : '') : (age ? age.charAt(0).toUpperCase() + age.slice(1) : '');
      return { edu, ag };
    };
    const prev = () => { const l = lines(); $('#qbPrev', m).innerHTML = (l.edu || l.ag) ? [l.edu, l.ag].filter(Boolean).map(x => '- ' + esc(x)).join('<br>') : 'Isi salah satu kolom di atas.'; };
    $$('input,select', m).forEach(x => x.oninput = prev);
    prev();
    $('#qbOk', m).onclick = () => {
      const l = lines();
      const isEdu = s => /^\s*(pendidikan|pend\b|slta|sma|smk|smp|d3|s1|lulusan|minimal (smp|sma|slta|d3|s1))/i.test(s);
      const isAge = s => /^\s*(laki|perempuan|wanita|pria)\b/i.test(s) && s.length < 60 || /\busia\b/i.test(s) || /^\s*maks(imal)?\.?\s*\d+\s*(tahun|th)/i.test(s);
      let q = p.kualifikasi.slice();
      if (l.edu) { const i = q.findIndex(isEdu); if (i >= 0) q[i] = l.edu; else q.unshift(l.edu); }
      if (l.ag) {
        const idx = q.map((s, i) => isAge(s) && !isEdu(s) ? i : -1).filter(i => i >= 0);
        const at = idx.length ? idx[0] : (l.edu ? 1 : 0);
        q = q.filter((s, i) => idx.indexOf(i) < 0);
        q.splice(Math.min(at, q.length), 0, l.ag);
      }
      p.kualifikasi = q; touch(); renderQ(); renderQSug(); m.close();
    };
  }

  function renderPhotos() {
    const p = ED.p;
    const rec = (matchJobs(p.posisi, 1)[0] || {}).photo;
    const items = D.PHOTOS.map(ph => ({ id: ph.id, name: ph.name, src: 'assets/thumbs/' + ph.id + '.jpg' }))
      .concat(S.customPhotos.map(c => ({ id: 'custom:' + c.id, name: c.name || 'Foto sendiri', src: c.thumb, custom: c.id })));
    $('#phList', ED.el).innerHTML = '<button class="ph upload" id="phUp">' + ic('image') + (AND ? 'Dari galeri' : 'Pilih foto') + '</button>' + items.map(it =>
      '<button class="ph ' + (p.photo === it.id ? 'on' : '') + '" data-ph="' + esc(it.id) + '">' + (it.id === rec ? '<span class="rec">Cocok</span>' : '') +
      '<img src="' + esc(it.src) + '" alt=""><span>' + esc(it.name) + '</span></button>').join('');
    $$('[data-ph]', ED.el).forEach(b => b.onclick = () => { p.photo = b.dataset.ph; touch(); renderPhotos(); });
    $('#phUp', ED.el).onclick = () => $('#phFile', ED.el).click();
    const adj = $('#phAdj', ED.el);
    if (p.photo && p.photo.indexOf('custom:') === 0) {
      const sl = (k, lab, min, max, step) => '<label class="slider"><span>' + lab + '</span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + (p[k] == null ? (k === 'photoZoom' ? 1 : 0) : p[k]) + '" data-sl="' + k + '"></label>';
      adj.innerHTML = '<div style="margin-top:8px">' + sl('photoZoom', 'Perbesar', 1, 3, 0.01) + sl('photoX', 'Geser kiri-kanan', -1, 1, 0.01) + sl('photoY', 'Geser atas-bawah', -1, 1, 0.01) +
        '<button class="btn sm danger" id="phDel" style="margin-top:6px">' + ic('trash') + 'Hapus foto ini dari daftar</button></div>';
      $$('[data-sl]', adj).forEach(r => r.oninput = () => { p[r.dataset.sl] = +r.value; touch(); });
      $('#phDel', adj).onclick = async () => {
        const id = p.photo.slice(7);
        const used = S.posters.filter(x => x.photo === p.photo).length;
        if (!await confirmBox('Hapus foto', 'Foto dipakai di ' + used + ' poster. Poster tersebut akan kembali ke foto bawaan.', 'Hapus', true)) return;
        S.customPhotos = S.customPhotos.filter(c => c.id !== id); store.set('tl_customphotos', S.customPhotos);
        S.posters.forEach(x => { if (x.photo === 'custom:' + id) x.photo = CAT_PHOTO[x.cat]; });
        savePosters(); PDB.del(id); touch(); renderPhotos();
      };
    } else adj.innerHTML = '<p class="muted" style="margin:6px 0 0">Foto sendiri sebaiknya potret (tegak) dengan orang di sisi kanan, seperti template asli.</p>';
  }
  function onPhotoFile(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const max = 1800, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/jpeg', 0.88);
        const t = document.createElement('canvas'); t.width = t.height = 200;
        const side = Math.min(img.width, img.height);
        t.getContext('2d').drawImage(img, (img.width - side) / 2, 0, side, side, 0, 0, 200, 200);
        const id = uid();
        await PDB.put(id, data);
        S.customPhotos.unshift({ id, name: (f.name || 'Foto').replace(/\.[^.]+$/, '').slice(0, 24), thumb: t.toDataURL('image/jpeg', 0.75) });
        store.set('tl_customphotos', S.customPhotos);
        ED.p.photo = 'custom:' + id; ED.p.photoZoom = 1; ED.p.photoX = 0; ED.p.photoY = 0;
        touch(); renderPhotos();
      };
      img.onerror = () => toast('Format foto tidak didukung');
      img.src = rd.result;
    };
    rd.readAsDataURL(f);
  }
  function renderWalk() {
    const p = ED.p, box = $('#walkBox', ED.el);
    if (!p.walkinOn) { box.innerHTML = ''; return; }
    p.walkin = p.walkin || {};
    box.innerHTML = '<div style="padding:0 0 8px 52px">' +
      '<label class="f">Tanggal</label><input class="t" type="date" id="wT" value="' + esc(p.walkin.tanggal || '') + '">' +
      '<label class="f">Waktu</label><input class="t" id="wW" placeholder="08.00 – 12.00 WIB" value="' + esc(p.walkin.waktu || '') + '">' +
      '<label class="f">Lokasi</label><textarea class="t" rows="2" id="wL" placeholder="Contoh: Kantor Kelurahan Terboyo Wetan">' + esc(p.walkin.lokasi || '') + '</textarea>' +
      '<label class="switch"><input type="checkbox" id="wF" ' + (p.template === 'walkin' ? 'checked' : '') + '><span class="tg"></span><span class="lb">Bingkai "Walk In Interview"<small>Mati = tetap "Lowongan Kerja"</small></span></label></div>';
    $('#wT', box).oninput = e => { p.walkin.tanggal = e.target.value; touch(); };
    $('#wW', box).oninput = e => { p.walkin.waktu = e.target.value; touch(); };
    $('#wL', box).oninput = e => { p.walkin.lokasi = e.target.value; touch(); };
    $('#wF', box).onchange = e => { p.template = e.target.checked ? 'walkin' : 'loker'; touch(); };
  }
  function renderMail() {
    const p = ED.p, box = $('#mailBox', ED.el);
    if (!p.emailOn) { box.innerHTML = ''; return; }
    box.innerHTML = '<div style="padding:0 0 8px 52px"><label class="f">Email</label><input class="t" id="mE" inputmode="email" value="' + esc(p.email || '') + '">' +
      '<label class="f">Format subjek</label><input class="t" id="mF" value="' + esc(p.emailFormat || '') + '"><div class="muted" style="margin-top:4px">{Posisi} diganti otomatis, contoh: ' + esc(R.fill(p.emailFormat || '', p)) + '</div></div>';
    $('#mE', box).oninput = e => { p.email = e.target.value.trim(); touch(); };
    $('#mF', box).oninput = e => { p.emailFormat = e.target.value; touch(); };
  }

  function saveToLibrary(p) {
    const existing = p.jobId && S.lib.find(j => j.id === p.jobId && !D.JOBS.some(b => b.id === j.id));
    const m = modal('Simpan ke pustaka',
      '<label class="f">Nama posisi di pustaka</label><input class="t" id="slN" value="' + esc(R.coreTitle(p.posisi).toUpperCase()) + '">' +
      '<p class="muted">Menyimpan kategori, foto latar, dan ' + p.kualifikasi.length + ' baris kualifikasi. Teks area yang sama dengan area poster diganti jadi {Area} supaya bisa dipakai di area lain.</p>',
      (existing ? '<button class="btn line" data-upd>Perbarui yang lama</button>' : '') + '<button class="btn pri" data-new>Simpan baru</button>');
    const build = id => {
      const name = $('#slN', m).value.trim().toUpperCase() || 'POSISI BARU';
      const q = p.kualifikasi.filter(s => s.trim()).map(s => p.area ? swapToPlaceholder(s, p.area) : s);
      return { id, posisi: name, cat: p.cat, photo: p.photo, q, alias: norm(name).split(' ') };
    };
    if (existing) $('[data-upd]', m).onclick = () => { const j = build(existing.id); S.lib = S.lib.map(x => x.id === j.id ? j : x); saveLib(); m.close(); toast('Pustaka diperbarui'); };
    $('[data-new]', m).onclick = () => { const j = build('u_' + uid()); S.lib.push(j); saveLib(); p.jobId = j.id; savePosters(); m.close(); toast('Tersimpan di pustaka: ' + j.posisi); };
  }
  function swapToPlaceholder(text, area) {
    const core = String(area).replace(/\s*\(.*?\)\s*/g, ' ').trim();
    if (!core) return text;
    const re = new RegExp(core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return String(text).replace(re, '{Area}');
  }

  // ------------------------------------------------------------ buat massal
  const B = { mode: 'grid', jobs: [], custom: [], areas: [], klien: '', walk: false, paste: '', jq: '' };
  function renderBatch() {
    $('#barAct').innerHTML = '';
    removeFloating();
    const el = $('#view-batch');
    let h = '<div class="seg" style="margin-bottom:12px"><button data-m="grid" class="' + (B.mode === 'grid' ? 'on' : '') + '">Posisi × Area</button><button data-m="paste" class="' + (B.mode === 'paste' ? 'on' : '') + '">Tempel daftar</button></div>';
    if (B.mode === 'grid') {
      h += '<div class="card"><h3><span class="n">1</span>Pilih posisi<span class="sp"></span><span class="badge">' + (B.jobs.length + B.custom.length) + ' dipilih</span></h3>' +
        '<div class="search"><svg class="i"><use href="#i-search"/></svg><input class="t" id="bjq" placeholder="Cari posisi" value="' + esc(B.jq) + '"></div>' +
        '<div class="row" style="margin-top:8px"><input class="t grow" id="bjc" placeholder="Posisi lain (tidak ada di pustaka)"><button class="btn" id="bjcAdd">Tambah</button></div>' +
        (B.custom.length ? '<div class="chips" style="margin-top:8px">' + B.custom.map((c, i) => '<button class="chip on" data-rc="' + i + '">' + esc(c) + ' ×</button>').join('') + '</div>' : '') +
        '<div class="joblist" id="bjl" style="max-height:360px;overflow-y:auto;margin-top:6px">' + jobListHtml(B.jq, true, B.jobs) + '</div></div>';
      h += '<div class="card"><h3><span class="n">2</span>Pilih area<span class="sp"></span><span class="badge">' + B.areas.length + ' dipilih</span></h3><div class="chips" id="bar">' +
        allAreas().concat(B.areas.filter(a => allAreas().indexOf(a) < 0)).map(a => '<button class="chip ' + (B.areas.indexOf(a) >= 0 ? 'on' : '') + '" data-ba="' + esc(a) + '">' + esc(a) + '</button>').join('') + '</div>' +
        '<div class="row" style="margin-top:10px"><input class="t grow" id="ban" placeholder="Area lain, pisahkan dengan koma"><button class="btn" id="banAdd">Tambah</button></div></div>';
      h += '<div class="card"><h3><span class="n">3</span>Pengaturan bersama</h3>' +
        '<label class="f">Klien / penempatan (opsional)</label><input class="t" id="bk" placeholder="Contoh: Wings" value="' + esc(B.klien) + '">' +
        '<div class="chips scroll" style="margin-top:8px">' + D.KLIEN.map(k => '<button class="chip ' + (B.klien === k ? 'on' : '') + '" data-bk="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div>' +
        '<label class="switch"><input type="checkbox" id="bw" ' + (B.walk ? 'checked' : '') + '><span class="tg"></span><span class="lb">Walk in interview<small>Jadwal bisa diisi per poster setelah dibuat</small></span></label></div>';
      const n = (B.jobs.length + B.custom.length) * B.areas.length;
      h += '<div class="sum">Akan dibuat <b>' + n + '</b> poster (' + (B.jobs.length + B.custom.length) + ' posisi × ' + B.areas.length + ' area)</div>' +
        '<button class="btn pri block" id="bGo" ' + (n ? '' : 'disabled') + '>' + ic('layers') + 'Buat ' + n + ' poster</button>';
    } else {
      const rows = parsePaste(B.paste);
      h += '<div class="card"><h3>Tempel daftar loker</h3><p class="muted" style="margin-top:0">Satu baris satu poster. Format: <b>POSISI - AREA</b> atau <b>POSISI | AREA | KLIEN</b>. Bisa langsung tempel dari chat WhatsApp.</p>' +
        '<textarea class="t" id="bp" rows="8" placeholder="DRIVER B1 - SEMARANG\nDRIVER B1 - BATANG\nHELPER DRIVER | TEGAL | Wings\nADMIN GUDANG - SEMARANG (TERBOYO)">' + esc(B.paste) + '</textarea>' +
        (rows.length ? '<table class="parse">' + rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.posisi) + '</b> · ' + esc(r.area || 'area kosong') + (r.klien ? ' · ' + esc(r.klien) : '') +
          '<br><span class="muted">' + (r.job ? 'Pola: ' + esc(r.job.posisi) : 'Posisi baru — kualifikasi standar ' + esc(catName(r.cat))) + '</span></td><td><span class="badge ' + r.cat + '">' + esc(catName(r.cat)) + '</span></td></tr>').join('') + '</table>' : '') +
        '</div><button class="btn pri block" id="bpGo" ' + (rows.length ? '' : 'disabled') + '>' + ic('layers') + 'Buat ' + rows.length + ' poster</button>';
    }
    el.innerHTML = h;
    $$('[data-m]', el).forEach(b => b.onclick = () => { B.mode = b.dataset.m; renderBatch(); });
    if (B.mode === 'grid') {
      const q = $('#bjq', el);
      q.oninput = () => { B.jq = q.value; $('#bjl', el).innerHTML = jobListHtml(B.jq, true, B.jobs); bindJobs(); };
      const bindJobs = () => $$('[data-job]', el).forEach(b => b.onclick = () => {
        const id = b.dataset.job, i = B.jobs.indexOf(id);
        i >= 0 ? B.jobs.splice(i, 1) : B.jobs.push(id);
        b.classList.toggle('on'); updSum();
      });
      bindJobs();
      $('#bjcAdd', el).onclick = () => { const v = $('#bjc', el).value.trim().toUpperCase(); if (v && B.custom.indexOf(v) < 0) B.custom.push(v); renderBatch(); };
      $$('[data-rc]', el).forEach(b => b.onclick = () => { B.custom.splice(+b.dataset.rc, 1); renderBatch(); });
      $$('[data-ba]', el).forEach(b => b.onclick = () => { const a = b.dataset.ba, i = B.areas.indexOf(a); i >= 0 ? B.areas.splice(i, 1) : B.areas.push(a); b.classList.toggle('on'); updSum(); });
      $('#banAdd', el).onclick = () => { $('#ban', el).value.split(/[,;\n]/).map(s => s.trim().toUpperCase()).filter(Boolean).forEach(a => { if (B.areas.indexOf(a) < 0) B.areas.push(a); rememberArea(a); }); renderBatch(); };
      $('#bk', el).oninput = e => { B.klien = e.target.value; };
      $$('[data-bk]', el).forEach(b => b.onclick = () => { B.klien = B.klien === b.dataset.bk ? '' : b.dataset.bk; renderBatch(); });
      $('#bw', el).onchange = e => { B.walk = e.target.checked; };
      $('#bGo', el).onclick = runBatchGrid;
      const updSum = () => {
        const n = (B.jobs.length + B.custom.length) * B.areas.length;
        $('.sum', el).innerHTML = 'Akan dibuat <b>' + n + '</b> poster (' + (B.jobs.length + B.custom.length) + ' posisi × ' + B.areas.length + ' area)';
        const g = $('#bGo', el); g.disabled = !n; g.innerHTML = ic('layers') + 'Buat ' + n + ' poster';
        const bs = $$('.card h3 .badge', el); if (bs[0]) bs[0].textContent = (B.jobs.length + B.custom.length) + ' dipilih'; if (bs[1]) bs[1].textContent = B.areas.length + ' dipilih';
      };
    } else {
      const ta = $('#bp', el);
      let t;
      ta.oninput = () => { B.paste = ta.value; clearTimeout(t); t = setTimeout(() => { const pos = ta.selectionStart; renderBatch(); const n = $('#bp'); n.focus(); n.setSelectionRange(pos, pos); }, 500); };
      const go = $('#bpGo', el);
      if (go) go.onclick = runBatchPaste;
    }
  }
  function parsePaste(txt) {
    return String(txt || '').split(/\n/).map(l => l.replace(/^\s*[-*•\d.)]+\s+/, '').trim()).filter(Boolean).map(l => {
      let parts;
      if (l.indexOf('|') >= 0) parts = l.split('|');
      else if (/\s[-–—]\s/.test(l)) parts = l.split(/\s[-–—]\s/);
      else if (/\s+area\s*:?\s*/i.test(l)) parts = l.split(/\s+area\s*:?\s*/i);
      else parts = [l];
      parts = parts.map(s => s.trim());
      const posisi = (parts[0] || '').toUpperCase(), area = (parts[1] || '').toUpperCase(), klien = parts[2] || '';
      const job = matchJobs(posisi, 1)[0] || null;
      return { posisi, area, klien, job, cat: job ? job.cat : guessCat(posisi) };
    }).filter(r => r.posisi);
  }
  function finishBatch(created) {
    created.reverse().forEach(p => S.posters.unshift(p));
    savePosters();
    created.forEach(p => rememberArea(p.area));
    S.batchIds = created.map(p => p.id);
    S.q = ''; S.cat = 'all';
    setTab('list');
    toast(created.length + ' poster dibuat');
  }
  function runBatchGrid() {
    const created = [];
    const list = B.jobs.map(id => ({ job: jobById(id), title: null })).concat(B.custom.map(t => ({ job: matchJobs(t, 1)[0] || null, title: t })));
    list.forEach(it => B.areas.forEach(a => {
      let p;
      if (it.title) {
        const cat = it.job ? it.job.cat : guessCat(it.title);
        p = newPoster(null, { posisi: it.title, cat, photo: it.job ? it.job.photo : CAT_PHOTO[cat], kualifikasi: (it.job ? it.job.q : D.CAT_DEFAULT[cat]).slice() });
      } else p = newPoster(it.job);
      p.area = a; p.klien = B.klien;
      if (B.walk) { p.walkinOn = true; p.template = 'walkin'; }
      created.push(p);
    }));
    finishBatch(created);
  }
  function runBatchPaste() {
    const created = parsePaste(B.paste).map(r => {
      const p = r.job && norm(r.job.posisi) === norm(r.posisi) ? newPoster(r.job)
        : newPoster(null, { posisi: r.posisi, cat: r.cat, photo: r.job ? r.job.photo : CAT_PHOTO[r.cat], kualifikasi: (r.job ? r.job.q : D.CAT_DEFAULT[r.cat]).slice(), jobId: r.job ? r.job.id : null });
      p.area = r.area; p.klien = r.klien;
      return p;
    });
    finishBatch(created);
  }

  // ------------------------------------------------------------ pustaka
  let libQ = '';
  function renderLib() {
    removeFloating();
    $('#barAct').innerHTML = '<button class="ib" id="libNew">' + ic('plus') + 'Posisi</button>';
    $('#libNew').onclick = () => editJob(null);
    const el = $('#view-lib');
    const q = norm(libQ);
    const js = jobs().filter(j => !q || norm(j.posisi + ' ' + j.q.join(' ')).indexOf(q) >= 0);
    let h = '<div class="note" style="margin-bottom:12px">' + ic('book') + '<span>Pustaka berisi ' + jobs().length + ' posisi yang dipelajari dari poster-poster lama Shelter. Sunting sesuai kebutuhan — poster baru akan memakai versi terbaru.</span></div>' +
      '<div class="search" style="margin-bottom:10px"><svg class="i"><use href="#i-search"/></svg><input class="t" id="lq" placeholder="Cari posisi atau kualifikasi" value="' + esc(libQ) + '"></div>';
    D.CATS.forEach(c => {
      const g = js.filter(j => j.cat === c.id);
      if (!g.length) return;
      h += '<div class="joblist"><div class="grp">' + esc(c.name) + ' · ' + esc(S.set.links[c.id].replace('https://', '')) + '</div>' +
        g.map(j => '<button class="jobitem" data-lj="' + j.id + '"><img src="' + thumbSrc(j.photo) + '" alt=""><div class="tx"><b>' + esc(j.posisi) +
          (j.builtin === false ? ' <span class="badge">Buatan sendiri</span>' : j.edited ? ' <span class="badge">Disunting</span>' : '') + '</b><div class="libq">' + esc(j.q.map(x => '- ' + x).join('\n')) + '</div></div></button>').join('') + '</div>';
    });
    el.innerHTML = h;
    const lq = $('#lq', el);
    lq.oninput = () => { libQ = lq.value; const pos = lq.selectionStart; renderLib(); const n = $('#lq'); n.focus(); n.setSelectionRange(pos, pos); };
    $$('[data-lj]', el).forEach(b => b.onclick = () => editJob(jobById(b.dataset.lj)));
  }
  function editJob(j) {
    const isNew = !j;
    j = j || { id: 'u_' + uid(), posisi: '', cat: 'labour', photo: 'pabrik_pria', q: [], alias: [], builtin: false };
    let photo = j.photo;
    const m = modal(isNew ? 'Posisi baru' : 'Sunting ' + j.posisi,
      '<label class="f">Nama posisi</label><input class="t" id="ejN" value="' + esc(j.posisi) + '">' +
      '<label class="f">Kategori</label><div class="seg" id="ejC">' + D.CATS.map(c => '<button data-c="' + c.id + '" class="' + (j.cat === c.id ? 'on' : '') + '">' + esc(c.name) + '</button>').join('') + '</div>' +
      '<label class="f">Kualifikasi (satu baris satu poin)</label><textarea class="t" id="ejQ" rows="7">' + esc(j.q.join('\n')) + '</textarea>' +
      '<div class="muted">Bisa pakai {Area}, {KLIEN}, {Posisi}.</div>' +
      '<label class="f">Foto latar</label><div class="photos" id="ejP">' + D.PHOTOS.map(ph => '<button class="ph ' + (photo === ph.id ? 'on' : '') + '" data-p="' + ph.id + '"><img src="assets/thumbs/' + ph.id + '.jpg" alt=""><span>' + esc(ph.name) + '</span></button>').join('') + '</div>' +
      '<label class="f">Kata kunci pencarian (pisahkan koma)</label><input class="t" id="ejA" value="' + esc((j.alias || []).join(', ')) + '">',
      (!isNew ? (j.builtin === false ? '<button class="btn danger" data-del>Hapus</button>' : j.edited ? '<button class="btn line" data-reset>Kembalikan bawaan</button>' : '<button class="btn line" data-hide>Sembunyikan</button>') : '') +
      '<button class="btn line" data-use>Buat poster</button><button class="btn pri" data-ok>Simpan</button>');
    let cat = j.cat;
    $$('#ejC button', m).forEach(b => b.onclick = () => { cat = b.dataset.c; $$('#ejC button', m).forEach(x => x.classList.toggle('on', x === b)); });
    $$('#ejP [data-p]', m).forEach(b => b.onclick = () => { photo = b.dataset.p; $$('#ejP .ph', m).forEach(x => x.classList.toggle('on', x === b)); });
    const collect = () => ({
      id: j.id, posisi: $('#ejN', m).value.trim().toUpperCase() || 'POSISI BARU', cat, photo,
      q: $('#ejQ', m).value.split('\n').map(s => s.replace(/^\s*-\s*/, '').trim()).filter(Boolean),
      alias: $('#ejA', m).value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
    });
    $('[data-ok]', m).onclick = () => { const v = collect(); S.lib = S.lib.filter(x => x.id !== v.id).concat([v]); saveLib(); m.close(); renderLib(); toast('Pustaka tersimpan'); };
    $('[data-use]', m).onclick = () => { const v = collect(); m.close(); const p = newPoster(Object.assign({}, v), { area: S.areas[0] || '' }); S.posters.unshift(p); savePosters(); setTab('list'); openEditor(p.id); };
    const del = $('[data-del]', m);
    if (del) del.onclick = async () => { if (await confirmBox('Hapus posisi', 'Hapus ' + esc(j.posisi) + ' dari pustaka?', 'Hapus', true)) { S.lib = S.lib.filter(x => x.id !== j.id); saveLib(); m.close(); renderLib(); } };
    const rs = $('[data-reset]', m);
    if (rs) rs.onclick = () => { S.lib = S.lib.filter(x => x.id !== j.id); saveLib(); m.close(); renderLib(); toast('Dikembalikan ke bawaan'); };
    const hd = $('[data-hide]', m);
    if (hd) hd.onclick = () => { S.lib = S.lib.filter(x => x.id !== j.id).concat([{ id: j.id, hidden: true }]); saveLib(); m.close(); renderLib(); toast('Disembunyikan'); };
  }

  // ------------------------------------------------------------ pasang sebagai aplikasi (website)
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (S.tab === 'set') renderSet(); });
  window.addEventListener('appinstalled', () => { installEvt = null; toast('Flyer Maker terpasang di layar utama'); if (S.tab === 'set') renderSet(); });
  function installCardHtml() {
    if (AND) return '';
    const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    let body;
    if (standalone) body = '<div class="note ok">' + ic('check') + '<span>Sudah berjalan sebagai aplikasi terpasang.</span></div>';
    else if (installEvt) body = '<p class="muted" style="margin-top:0">Pasang Flyer Maker di layar utama supaya bisa dibuka seperti aplikasi, tetap jalan tanpa internet.</p>' +
      '<button class="btn pri" id="sInstall">' + ic('down') + 'Pasang sekarang</button>';
    else body = '<p class="muted" style="margin:0">Di HP Android (Chrome): ketuk menu titik tiga › <b>Tambahkan ke layar utama</b> / <b>Instal aplikasi</b>. ' +
      'Di iPhone (Safari): ketuk tombol Bagikan › <b>Tambahkan ke Layar Utama</b>. Di laptop (Chrome/Edge): ikon pasang di ujung kanan kolom alamat.</p>';
    return '<div class="card"><h3>Pasang sebagai aplikasi</h3>' + body + '</div>';
  }

  // ------------------------------------------------------------ pengaturan
  function renderSet() {
    removeFloating();
    $('#barAct').innerHTML = '';
    const el = $('#view-set');
    const st = S.set;
    const hidden = S.lib.filter(x => x.hidden).length;
    el.innerHTML =
      '<div class="card"><h3>Kontak bawaan poster baru</h3>' +
      '<label class="f">Nomor WhatsApp</label><input class="t" id="sP1" value="' + esc(st.phone) + '">' +
      '<label class="f">Nomor kedua (opsional)</label><input class="t" id="sP2" value="' + esc(st.phone2) + '">' +
      '<label class="f">Email lamaran</label><input class="t" id="sE" value="' + esc(st.email) + '"></div>' +
      '<div class="card"><h3>Link pendaftaran per kategori</h3>' +
      D.CATS.map(c => '<label class="f">' + esc(c.name) + '</label><input class="t" data-link="' + c.id + '" value="' + esc(st.links[c.id]) + '">').join('') +
      '<button class="btn sm line" id="sLR" style="margin-top:10px">Kembalikan link bawaan</button></div>' +
      '<div class="card"><h3>Hasil gambar</h3><label class="f">Kualitas JPG</label><div class="seg" id="sQ">' +
      [[0.96, 'Maksimal'], [0.92, 'Tinggi'], [0.85, 'Hemat']].map(q => '<button data-q="' + q[0] + '" class="' + (+st.quality === q[0] ? 'on' : '') + '">' + q[1] + '</button>').join('') + '</div>' +
      '<p class="muted">Ukuran 1296 × 2048 px (resolusi asli template). ' + (AND ? 'Disimpan ke Galeri › Pictures › Loker Shelter.' : 'Diunduh ke folder Download; banyak poster sekaligus jadi 1 file ZIP.') + '</p>' +
      '<label class="f">Saat membagikan 1 poster</label><div class="seg" id="sSC">' +
      [['ask', 'Tanya dulu'], ['none', 'Gambar saja'], ['with', 'Dengan caption']].map(o => '<button data-sc="' + o[0] + '" class="' + ((st.shareCaption || 'ask') === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>' +
      '<p class="muted">Membagikan beberapa poster sekaligus selalu tanpa caption, supaya semua gambar terkirim rapi di WhatsApp maupun aplikasi lain.</p>' +
      '<label class="switch"><input type="checkbox" id="sU" ' + (st.upper !== false ? 'checked' : '') + '><span class="tg"></span><span class="lb">Judul huruf kapital untuk poster baru</span></label></div>' +
      '<div class="card"><h3>Data</h3><p class="muted" style="margin-top:0">' + S.posters.length + ' poster · ' + S.lib.filter(x => !x.hidden).length + ' posisi buatan/suntingan · ' + S.customPhotos.length + ' foto sendiri' + (hidden ? ' · ' + hidden + ' posisi disembunyikan' : '') + '</p>' +
      '<div class="row" style="flex-wrap:wrap"><button class="btn sm" id="sBk">' + ic('down') + 'Cadangkan data</button><button class="btn sm" id="sRs">' + ic('save') + 'Pulihkan cadangan</button>' +
      (hidden ? '<button class="btn sm line" id="sUh">Tampilkan posisi tersembunyi</button>' : '') +
      '<button class="btn sm danger" id="sDel">' + ic('trash') + 'Hapus semua poster</button></div><input type="file" id="sFile" accept="application/json,.json" hidden></div>' +
      window.TL_COPY.settingsHtml() +
      installCardHtml() +
      '<div class="card"><h3>Tentang</h3><p class="muted" style="margin:0">Flyer Maker Shelter v' + VERSION + (AND ? ' (aplikasi Android)' : ' (website)') + '. Bingkai, foto, dan tata letak diambil dari template PPT "edited 12052026templateupdatev2". ' +
      'Poster & pengaturan tersimpan di ' + (AND ? 'HP ini' : 'browser ini') + ' saja, tidak dikirim ke server. Pindah perangkat lewat Cadangkan / Pulihkan.</p></div>';
    window.TL_COPY.bindSettings(el);
    const ib = $('#sInstall', el);
    if (ib) ib.onclick = async () => {
      if (!installEvt) return;
      installEvt.prompt();
      try { await installEvt.userChoice; } catch (e) { }
      installEvt = null; renderSet();
    };
    const bindIn = (sel, key) => { $(sel, el).oninput = e => { st[key] = e.target.value.trim(); saveSet(); }; };
    bindIn('#sP1', 'phone'); bindIn('#sP2', 'phone2'); bindIn('#sE', 'email');
    $$('[data-link]', el).forEach(i => i.oninput = () => { st.links[i.dataset.link] = i.value.trim(); saveSet(); thumbCache.clear(); });
    $('#sLR', el).onclick = () => { st.links = Object.assign({}, D.LINKS); saveSet(); thumbCache.clear(); renderSet(); toast('Link dikembalikan'); };
    $$('[data-q]', el).forEach(b => b.onclick = () => { st.quality = +b.dataset.q; saveSet(); renderSet(); });
    $('#sU', el).onchange = e => { st.upper = e.target.checked; saveSet(); };
    $$('[data-sc]', el).forEach(b => b.onclick = () => { st.shareCaption = b.dataset.sc; saveSet(); renderSet(); });
    $('#sBk', el).onclick = backup;
    $('#sRs', el).onclick = () => $('#sFile', el).click();
    $('#sFile', el).onchange = restore;
    const uh = $('#sUh', el);
    if (uh) uh.onclick = () => { S.lib = S.lib.filter(x => !x.hidden); saveLib(); renderSet(); };
    $('#sDel', el).onclick = async () => {
      if (await confirmBox('Hapus semua poster', 'Semua ' + S.posters.length + ' poster di aplikasi akan dihapus. Pustaka & pengaturan tetap aman.', 'Hapus semua', true)) {
        S.posters = []; savePosters(); S.batchIds = null; renderSet(); toast('Semua poster dihapus');
      }
    };
  }
  async function backup() {
    const photos = {};
    for (const c of S.customPhotos) photos[c.id] = await PDB.get(c.id);
    const data = { app: 'template-loker-shelter', version: VERSION, at: new Date().toISOString(), posters: S.posters, settings: S.set, library: S.lib, usage: S.usage, areas: S.areas, customPhotos: S.customPhotos, photos };
    const txt = JSON.stringify(data);
    const now = new Date();
    const ymd = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    const name = 'cadangan-loker-shelter-' + ymd + '.json';
    if (AND && AND.saveText) { const ok = AND.saveText(txt, name); toast(ok ? 'Cadangan disimpan di folder Download' : 'Gagal menyimpan cadangan'); }
    else downloadDataUrl(URL.createObjectURL(new Blob([txt], { type: 'application/json' })), name);
  }
  function restore(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = async () => {
      try {
        const d = JSON.parse(rd.result);
        if (d.app !== 'template-loker-shelter') throw new Error('bukan cadangan');
        if (!await confirmBox('Pulihkan cadangan', 'Gabungkan ' + (d.posters || []).length + ' poster dan pustaka dari cadangan ' + esc((d.at || '').slice(0, 10)) + '?', 'Pulihkan')) return;
        const ids = new Set(S.posters.map(p => p.id));
        (d.posters || []).forEach(p => { if (!ids.has(p.id)) S.posters.push(p); });
        const lids = new Set(S.lib.map(x => x.id));
        (d.library || []).forEach(x => { if (!lids.has(x.id)) S.lib.push(x); });
        Object.keys(d.usage || {}).forEach(k => { S.usage[k] = Math.max(S.usage[k] || 0, d.usage[k]); });
        for (const c of (d.customPhotos || [])) {
          if (!S.customPhotos.some(x => x.id === c.id) && d.photos && d.photos[c.id]) { await PDB.put(c.id, d.photos[c.id]); S.customPhotos.push(c); }
        }
        if (d.settings) S.set = Object.assign({}, S.set, d.settings);
        savePosters(); saveLib(); saveSet(); store.set('tl_usage', S.usage); store.set('tl_customphotos', S.customPhotos);
        toast('Cadangan dipulihkan'); renderSet();
      } catch (err) { toast('File cadangan tidak valid'); }
    };
    rd.readAsText(f);
  }

  // ------------------------------------------------------------ mulai
  // Akses bersama untuk modul copywriting (copy.js)
  window.TL_APP = { $, $$, esc, ic, uid, norm, toast, modal, confirmBox, choiceBox, copyText, shareText, store, S, saveSet,
    jobs, jobById, matchJobs, guessCat, catName, allAreas, rememberArea, swapArea, removeFloating, setTab, AND };

  R.ensureFonts().then(() => setTab('list'));

  // Website: service worker (offline + bisa dipasang). Tidak dipakai di APK (aset sudah di dalam APK).
  if (!AND && 'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
  }
})();
