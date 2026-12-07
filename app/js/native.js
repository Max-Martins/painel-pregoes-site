/* Camada nativa (Capacitor) com alternativa para navegador.
   © 2026 Max Lânio Martins Marinho */
(function () {
  const C = window.Capacitor;
  const isNative = !!(C && C.isNativePlatform && C.isNativePlatform());
  const cache = {};
  const plug = name => {
    if (!isNative) return null;
    if (!cache[name]) cache[name] = (window.capacitorExports || C).registerPlugin(name);
    return cache[name];
  };

  const toB64 = async data => {
    let blob = data instanceof Blob ? data : new Blob([data]);
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  };

  const MIME = {
    pdf: 'application/pdf', csv: 'text/csv', html: 'text/html', json: 'application/json',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };

  /** Salva um arquivo e abre a folha de compartilhamento (Drive, WhatsApp, e-mail, Arquivos…). */
  async function saveShare(filename, data, title) {
    if (isNative) {
      const FS = plug('Filesystem'), Share = plug('Share');
      const r = await FS.writeFile({ path: filename, data: await toB64(data), directory: 'CACHE', recursive: true });
      try {
        await Share.share({ title: title || filename, dialogTitle: 'Salvar ou enviar ' + filename, files: [r.uri] });
        return 'shared';
      } catch (e) {
        if (/cancel/i.test(String(e && (e.message || e)))) return 'cancelled';
        throw e;
      }
    }
    const ext = filename.split('.').pop();
    const blob = data instanceof Blob ? data : new Blob([data], { type: MIME[ext] || 'application/octet-stream' });
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone/i.test(navigator.userAgent)) {
        await navigator.share({ files: [file], title: title || filename });
        return 'shared';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return 'downloaded';
  }

  async function shareText(title, text, url) {
    if (isNative) { await plug('Share').share({ title, text, url, dialogTitle: 'Compartilhar processo' }); return true; }
    if (navigator.share) { try { await navigator.share({ title, text, url }); return true; } catch (e) { return false; } }
    await copy(text + (url ? '\n' + url : ''));
    return 'copied';
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    const t = document.createElement('textarea');
    t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    t.remove(); return ok;
  }

  async function openUrl(url) {
    if (!url || url === '—') return;
    if (isNative) { try { await plug('Browser').open({ url, toolbarColor: '#04192b' }); return; } catch (e) {} }
    window.open(url, '_blank', 'noopener');
  }

  /* ---------- lembretes (notificações locais) ---------- */
  const notif = {
    available: isNative,
    async ensurePermission() {
      if (!isNative) return false;
      const LN = plug('LocalNotifications');
      let p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      return p.display === 'granted';
    },
    async exactGranted() {
      if (!isNative) return false;
      try { return (await plug('LocalNotifications').checkExactNotificationSetting()).exact_alarm === 'granted'; } catch (e) { return false; }
    },
    async openExactSettings() {
      if (!isNative) return;
      try { await plug('LocalNotifications').changeExactNotificationSetting(); } catch (e) {}
    },
    async channel() {
      try {
        await plug('LocalNotifications').createChannel({
          id: 'prazos', name: 'Prazos de pregões', description: 'Avisos antes do encerramento das propostas',
          importance: 4, visibility: 1, vibration: true, lights: true, lightColor: '#3CC4EE'
        });
      } catch (e) {}
    },
    async replaceAll(list) {
      if (!isNative) return 0;
      const LN = plug('LocalNotifications');
      const pend = await LN.getPending();
      if (pend.notifications && pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (!list.length) return 0;
      await this.channel();
      for (let i = 0; i < list.length; i += 50) await LN.schedule({ notifications: list.slice(i, i + 50) });
      return list.length;
    },
    async test() {
      if (!isNative) return false;
      await this.channel();
      await plug('LocalNotifications').schedule({ notifications: [{
        id: 999999, title: 'Painel de Pregões', body: 'Lembretes ativos. Você será avisado antes dos encerramentos.',
        channelId: 'prazos', smallIcon: 'ic_stat_pregoes', iconColor: '#3CC4EE', isExactNotification: false,
        schedule: { at: new Date(Date.now() + 3000) }
      }] });
      return true;
    },
    onTap(fn) {
      if (!isNative) return;
      plug('LocalNotifications').addListener('localNotificationActionPerformed', ev => {
        const k = ev && ev.notification && ev.notification.extra && ev.notification.extra.k;
        if (k) fn(k);
      });
    }
  };

  function onBack(fn) {
    if (!isNative) return;
    plug('App').addListener('backButton', () => { if (!fn()) plug('App').minimizeApp(); });
  }
  function onResume(fn) {
    if (!isNative) { document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); }); return; }
    plug('App').addListener('resume', fn);
  }

  /** GET que devolve JSON. No Android usa o HTTP nativo (sai pela internet do aparelho, sem CORS). */
  async function getJson(url, ms) {
    ms = ms || 25000;
    if (isNative) {
      const r = await plug('CapacitorHttp').request({ method: 'GET', url, headers: { Accept: 'application/json' }, connectTimeout: ms, readTimeout: ms });
      if (r.status < 200 || r.status >= 300) throw new Error('HTTP ' + r.status);
      return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    }
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try {
      const r = await fetch(url, { signal: ac.signal, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  window.NATIVE = { isNative, saveShare, shareText, copy, openUrl, notif, onBack, onResume, getJson };
})();
