/* Mesin render poster: foto -> bingkai Shelter -> teks.
 * Koordinat diambil dari template PPT (slide 5040313 x 7964488 EMU) diskalakan ke 1296 x 2048 px.
 */
window.TL_RENDER = (function () {
  const CW = 1296, CH = 2048, PHOTO_H = 1100;
  const FONT = 'Arimo, Arial, "Helvetica Neue", sans-serif';
  const imgCache = {};
  let fontsReady = null;

  function font(size, bold) { return (bold ? '700 ' : '400 ') + size + 'px ' + FONT; }

  function loadImg(src) {
    if (!imgCache[src]) {
      imgCache[src] = new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => { delete imgCache[src]; rej(new Error('Gagal memuat ' + src)); };
        i.src = src;
      });
    }
    return imgCache[src];
  }

  function ensureFonts() {
    if (!fontsReady) {
      fontsReady = Promise.all([
        document.fonts.load('700 40px Arimo'), document.fonts.load('400 40px Arimo'),
      ]).catch(() => null);
    }
    return fontsReady;
  }

  function titleCase(s) {
    return String(s || '').toLowerCase().replace(/(^|[\s(\/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  }

  // Posisi tanpa awalan "WALK IN INTERVIEW –" dan tanpa keterangan dalam kurung
  function coreTitle(s) {
    return String(s || '').replace(/^\s*walk\s*in\s*(interview)?\s*[-–—:]?\s*/i, '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
  }

  // Ganti placeholder & rapikan spasi
  function fill(text, p) {
    const area = String(p.area || '').trim();
    const areaShort = area.replace(/\s*\(.*\)\s*/g, ' ').trim();
    const pos = coreTitle(p.posisi);
    return String(text || '')
      .replace(/\{AREA\}/g, area)
      .replace(/\{Area\}/g, titleCase(areaShort))
      .replace(/\{KLIEN\}/gi, String(p.klien || '').trim())
      .replace(/\{POSISI\}/g, pos.toUpperCase())
      .replace(/\{Posisi\}/g, titleCase(pos))
      .replace(/\s{2,}/g, ' ').trim();
  }

  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) { cur = t; } else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    // kata tunggal yang terlalu panjang: biarkan, akan dikecilkan oleh pemanggil
    return lines.length ? lines : [''];
  }

  function shadowOn(ctx) {
    ctx.shadowColor = 'rgba(0, 12, 70, 0.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 2;
  }
  function shadowOff(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

  async function drawPhoto(ctx, p, getCustomPhoto) {
    let img = null, custom = false;
    if (p.photo && p.photo.indexOf('custom:') === 0 && getCustomPhoto) {
      const url = await getCustomPhoto(p.photo.slice(7));
      if (url) { img = await loadImg(url); custom = true; }
    }
    if (!img) img = await loadImg('assets/photos/' + (p.photo && p.photo.indexOf('custom:') !== 0 ? p.photo : 'driver_pria') + '.jpg');
    if (!custom) { ctx.drawImage(img, 0, 0, CW, PHOTO_H); return; }
    const z = Math.max(1, +p.photoZoom || 1);
    const ox = Math.max(-1, Math.min(1, +p.photoX || 0));
    const oy = Math.max(-1, Math.min(1, +p.photoY || 0));
    const s = Math.max(CW / img.width, PHOTO_H / img.height) * z;
    const dw = img.width * s, dh = img.height * s;
    const x = (CW - dw) / 2 + ox * (dw - CW) / 2;
    const y = (PHOTO_H - dh) / 2 + oy * (dh - PHOTO_H) / 2;
    ctx.drawImage(img, x, y, dw, dh);
  }

  // Judul posisi di kotak ungu (x 116-846, y 565-699)
  function layoutTitle(ctx, text) {
    const maxW = 670, maxH = 118;
    for (let s = 78; s >= 46; s -= 2) {
      ctx.font = font(s, true);
      if (ctx.measureText(text).width <= maxW) return { lines: [text], size: s };
    }
    for (let n = 2; n <= 3; n++) {
      for (let s = Math.floor(maxH / (n * 1.08)); s >= 24; s -= 1) {
        ctx.font = font(s, true);
        const lines = wrap(ctx, text, maxW);
        if (lines.length <= n && lines.every(l => ctx.measureText(l).width <= maxW)) return { lines, size: s };
      }
    }
    ctx.font = font(24, true);
    return { lines: wrap(ctx, text, maxW), size: 24 };
  }

  function drawFitted(ctx, text, x, y, maxW, size, minSize, bold) {
    let s = size;
    ctx.font = font(s, bold);
    while (s > minSize && ctx.measureText(text).width > maxW) { s -= 1; ctx.font = font(s, bold); }
    ctx.fillText(text, x, y);
    return s;
  }

  function layoutList(ctx, items, maxW, availH, startSize, minSize) {
    for (let s = startSize; s >= minSize; s -= 1) {
      ctx.font = font(s, false);
      const dashW = ctx.measureText('- ').width;
      const lh = Math.round(s * 1.18);
      const rows = [];
      items.forEach(it => {
        wrap(ctx, it, maxW - dashW).forEach((l, i) => rows.push({ dash: i === 0, text: l }));
      });
      const h = rows.length * lh;
      const tooWide = rows.some(r => ctx.measureText(r.text).width > maxW - dashW + 1);
      if (h <= availH && !tooWide) return { rows, size: s, lh, dashW, height: h, overflow: false };
      if (s === minSize) return { rows, size: s, lh, dashW, height: h, overflow: true };
    }
  }

  function formatTanggal(iso) {
    if (!iso) return '';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()];
    const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][d.getMonth()];
    return hari + ', ' + (+m[3]) + ' ' + bln + ' ' + m[1];
  }

  function walkinRows(p) {
    const w = p.walkin || {};
    const rows = [];
    if (w.tanggal) rows.push(['Hari/Tgl', formatTanggal(w.tanggal)]);
    if (w.waktu) rows.push(['Waktu', w.waktu]);
    if (w.lokasi) rows.push(['Lokasi', w.lokasi]);
    return rows;
  }

  function layoutWalkin(ctx, rows, maxW) {
    for (let s = 40; s >= 26; s -= 1) {
      ctx.font = font(s, true);
      const labW = Math.max(...rows.map(r => ctx.measureText(r[0] + ' :').width)) + 14;
      ctx.font = font(s, false);
      const lines = [];
      rows.forEach(r => wrap(ctx, r[1], maxW - labW - 48).forEach((l, i) => lines.push({ lab: i === 0 ? r[0] : '', text: l })));
      const lh = Math.round(s * 1.25);
      const h = lines.length * lh + 36;
      if (lines.length <= 5 || s === 26) return { lines, size: s, lh, labW, height: h };
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /**
   * Gambar poster ke canvas. Mengembalikan info tata letak (overflow, ukuran font).
   * opts.getCustomPhoto(id) -> Promise<dataURL>
   */
  async function render(p, canvas, opts) {
    opts = opts || {};
    await ensureFonts();
    canvas.width = CW; canvas.height = CH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CW, CH);
    await drawPhoto(ctx, p, opts.getCustomPhoto);
    const frame = await loadImg('assets/frames/' + (p.template === 'walkin' ? 'walkin' : 'loker') + '.png');
    ctx.drawImage(frame, 0, 0, CW, CH);

    const info = { overflow: false };
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';

    // --- Judul
    const title = fill(p.upper === false ? p.posisi : String(p.posisi || '').toUpperCase(), p) || 'POSISI';
    const t = layoutTitle(ctx, title);
    ctx.font = font(t.size, true);
    const tlh = t.size * 1.08;
    let ty = 630 - (t.lines.length * tlh) / 2 + tlh / 2;
    shadowOn(ctx);
    t.lines.forEach(l => { ctx.fillText(l, 152, ty); ty += tlh; });
    info.titleSize = t.size;

    // --- Area
    const areaVal = fill(p.area, p) || '-';
    ctx.font = font(49, true);
    const lab = 'Area : ';
    let as = 49;
    while (as > 30) { ctx.font = font(as, true); if (ctx.measureText(lab + areaVal).width <= 1110) break; as -= 1; }
    ctx.fillText(lab + areaVal, 90, 733);

    // --- KUALIFIKASI (garis bawah)
    ctx.font = font(49, true);
    ctx.fillText('KUALIFIKASI', 90, 801);
    const kw = ctx.measureText('KUALIFIKASI').width;
    ctx.fillRect(90, 801 + 25, kw, 4);

    // --- Blok walk-in (opsional)
    // Blok jadwal menutupi paragraf deskripsi perusahaan (y ~1296-1512) agar daftar tetap besar
    const wrows = p.walkinOn ? walkinRows(p) : [];
    const wl = wrows.length ? layoutWalkin(ctx, wrows, 1110) : null;
    const WALK_BOTTOM = 1512;
    const listTop = 872;
    const bottomLimit = wl ? Math.min(1290, WALK_BOTTOM - Math.max(wl.height, 1512 - 1296) - 16) : 1298;

    // --- Daftar kualifikasi
    const items = (p.kualifikasi || []).map(q => fill(q, p)).filter(Boolean);
    const L = layoutList(ctx, items.length ? items : [' '], 1100, bottomLimit - listTop, 52, 30);
    ctx.font = font(L.size, false);
    let y = listTop + L.lh / 2;
    L.rows.forEach(r => {
      if (r.dash) ctx.fillText('-', 100, y);
      ctx.fillText(r.text, 100 + L.dashW, y);
      y += L.lh;
    });
    info.listSize = L.size;
    info.overflow = L.overflow;

    if (wl) {
      const h = Math.max(wl.height, WALK_BOTTOM - 1296);
      const top = WALK_BOTTOM - h;
      shadowOff(ctx);
      ctx.fillStyle = '#FFD43B';
      roundRect(ctx, 86, top, 1124, h, 22); ctx.fill();
      ctx.fillStyle = '#13206B';
      let wy = top + (h - wl.lines.length * wl.lh) / 2 + wl.lh / 2;
      wl.lines.forEach(l => {
        if (l.lab) { ctx.font = font(wl.size, true); ctx.fillText(l.lab, 112, wy); ctx.fillText(':', 112 + wl.labW - 14, wy); }
        ctx.font = font(wl.size, false);
        ctx.fillText(l.text, 112 + wl.labW + 6, wy);
        wy += wl.lh;
      });
    }

    // --- Kotak kontak (putih, x 138-851, y 1593-1786)
    shadowOff(ctx);
    ctx.textAlign = 'center';
    const cx = 494, boxW = 680;
    const phones = (p.phones || []).map(s => String(s || '').trim()).filter(Boolean);
    const link = p.showLink === false ? '' : String(p.link || '').trim();
    ctx.fillStyle = '#000';
    if (link) {
      if (phones.length >= 2) {
        drawFitted(ctx, phones[0], cx, 1628, boxW, 50, 30, true);
        drawFitted(ctx, phones[1], cx, 1682, boxW, 50, 30, true);
        ctx.fillStyle = '#0070C0';
        drawFitted(ctx, link, cx, 1742, boxW, 40, 24, true);
      } else {
        drawFitted(ctx, phones[0] || '', cx, 1650, boxW, 60, 34, true);
        ctx.fillStyle = '#0070C0';
        drawFitted(ctx, link, cx, 1726, boxW, 44, 24, true);
      }
    } else if (phones.length >= 2) {
      drawFitted(ctx, phones[0], cx, 1655, boxW, 58, 32, true);
      drawFitted(ctx, phones[1], cx, 1725, boxW, 58, 32, true);
    } else {
      drawFitted(ctx, phones[0] || '', cx, 1690, boxW, 66, 34, true);
    }

    // --- Kirim lamaran via email (opsional, di bawah kotak)
    if (p.emailOn && p.email) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff';
      shadowOn(ctx);
      const fmt = fill(p.emailFormat || 'Nama_{Posisi}_Domisili', p);
      drawFitted(ctx, 'Kirim Lamaran : ' + p.email, 90, 1838, 1110, 38, 24, true);
      drawFitted(ctx, 'Format : ' + fmt, 90, 1890, 1110, 36, 22, true);
      shadowOff(ctx);
    }
    ctx.textAlign = 'left';
    return info;
  }

  return { render, fill, titleCase, coreTitle, formatTanggal, loadImg, ensureFonts, W: CW, H: CH };
})();
