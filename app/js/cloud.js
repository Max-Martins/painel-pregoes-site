/* Painel de Pregões — login e sincronização em nuvem (Supabase)
   © 2026 Max Lânio Martins Marinho. Uso licenciado aos assinantes.

   Como funciona
   - Login por e-mail e senha. Sem autocadastro: o administrador convida pelo painel do Supabase.
   - Situação, resultado e observações são da equipe (tabela marcacoes); favoritos são de cada usuário.
   - Toda alteração é gravada na hora e chega aos outros aparelhos em tempo real (Supabase Realtime).
   - Sem internet, o app continua funcionando com a última cópia; as alterações ficam numa fila
     (pp-pend) e são enviadas quando a conexão volta. */
(function () {
  'use strict';
  const CF = window.PP_CONFIG || {};
  const enabled = !!(CF.supabaseUrl && CF.supabaseAnonKey && window.supabase && window.supabase.createClient);

  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PEND = 'pp-pend', PERF = 'pp-perfil', LAST = 'pp-sync-em';

  let sb = null, user = null, perfil = ls.get(PERF, null), H = {}, ch = null, subFirst = true;
  let pend = ls.get(PEND, null) || { m: {}, f: {} };
  let state = 'off', erro = '', lastSync = ls.get(LAST, null), loading = null, lastLoad = 0;

  const savePend = () => ls.set(PEND, pend);
  const nPend = () => Object.keys(pend.m).length + Object.keys(pend.f).length;
  const setState = (s, e) => { state = s; erro = e || ''; if (H.onStatus) H.onStatus(); };
  const stamp = () => { lastSync = new Date().toISOString(); ls.set(LAST, lastSync); };

  function msgErro(e) {
    const m = String((e && (e.message || e.error_description || e)) || '');
    if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/email not confirmed/i.test(m)) return 'E-mail ainda não confirmado. Use “Primeiro acesso”.';
    if (/token has expired|otp.*(expired|invalid)|invalid.*token/i.test(m)) return 'Código inválido ou vencido. Peça um novo.';
    if (/password should be|weak|at least/i.test(m)) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (/same.*password|different from the old/i.test(m)) return 'A nova senha deve ser diferente da atual.';
    if (/rate limit|too many|security purposes/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos.';
    if (/signups not allowed|user not found/i.test(m)) return 'Este e-mail não tem acesso. Peça um convite ao administrador.';
    if (/failed to fetch|network|load failed|timeout|fetch/i.test(m)) return 'Sem conexão com a internet.';
    if (/somente administradores/i.test(m)) return 'Somente administradores podem fazer isso.';
    if (/chave inválida|já utilizada/i.test(m)) return 'Chave inválida, cancelada ou já utilizada.';
    if (/alteração não permitida/i.test(m)) return 'Alteração não permitida.';
    return m || 'Erro desconhecido.';
  }

  /* ---------------------------------------------------------------- sessão */
  async function init(hooks) {
    H = hooks || {};
    if (!enabled) return null;
    sb = window.supabase.createClient(CF.supabaseUrl, CF.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'pp-auth' },
      realtime: { params: { eventsPerSecond: 20 } }
    });
    // Não chamar o Supabase de dentro deste callback (evita travamento do cliente).
    sb.auth.onAuthStateChange((ev, s) => {
      if (ev === 'SIGNED_OUT') { user = null; return; }
      if (s && s.user) user = s.user;
    });
    try { const { data } = await sb.auth.getSession(); user = (data && data.session && data.session.user) || null; }
    catch (e) { user = null; }
    window.addEventListener('online', () => { if (user) { flushSoon(); load(true); } });
    if (user) setTimeout(() => { iniciarPlay().catch(() => {}); }, 1500);
    window.addEventListener('offline', () => { if (user) setState('offline'); });
    return user;
  }

  async function signIn(email, senha) {
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
    if (error) throw error;
    user = data.user;
    return user;
  }

  /** Código de 6 dígitos para "esqueci a senha" (o modelo de e-mail precisa conter {{ .Token }}). */
  async function sendCode(email) {
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) throw error;
  }

  /** Valida o código do convite (type 'invite') ou da recuperação (type 'recovery') e define a senha. */
  async function verifyCode(email, token, type, senha) {
    const { data, error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type });
    if (error) throw error;
    user = data.user;
    const r = await sb.auth.updateUser({ password: senha });
    if (r.error) throw r.error;
    return user;
  }

  async function changePassword(senha) {
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) throw error;
  }

  async function signOut() {
    try { if (ch) await sb.removeChannel(ch); } catch (e) {}
    ch = null;
    try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
    user = null; perfil = null; pend = { m: {}, f: {} };
    [PEND, PERF, LAST].forEach(ls.del);
    setState('off');
  }

  /* ---------------------------------------------------------------- leitura */
  async function all(table, cols, filtro) {
    const out = [];
    for (let i = 0; ; i += 1000) {
      let q = sb.from(table).select(cols).order('k').range(i, i + 999);
      if (filtro) q = filtro(q);
      const { data, error } = await q;
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) break;
    }
    return out;
  }

  async function lerPerfil() {
    const { data, error } = await sb.from('perfis').select('id,email,nome,papel,ativo,espaco,valido_ate').eq('id', user.id).maybeSingle();
    if (error) throw error;
    perfil = data; ls.set(PERF, perfil);
    return perfil;
  }

  /** Carrega tudo da nuvem e entrega ao app. force=false ignora chamadas repetidas em menos de 15 s. */
  function load(force) {
    if (!user) return Promise.resolve();
    if (loading) return loading;
    if (!force && Date.now() - lastLoad < 15000) return Promise.resolve();
    loading = (async () => {
      setState('sync');
      try {
        const p = await lerPerfil();
        if (!p || !p.ativo) { setState('erro', 'Seu acesso está desativado. Fale com o administrador.'); if (H.onBlocked) H.onBlocked(); return; }
        if (vencido()) { setState('vencido', 'Assinatura vencida.'); if (H.onExpired) H.onExpired(p); return; }
        await flush();
        const [P, M, F, C] = await Promise.all([
          all('processos', 'k,dados'),
          all('marcacoes', 'k,st,vn,obs'),
          all('favoritos', 'k', q => q.eq('user_id', user.id)),
          sb.from('captacao').select('periodo,gerado,origem,arquivos').eq('id', 1).maybeSingle().then(r => { if (r.error) throw r.error; return r.data; })
        ]);
        lerEmpresa().then(e => { if (H.onEmpresa) H.onEmpresa(e); }).catch(() => {});

        // Primeiro login neste aparelho: leva para a nuvem as marcações que só existiam aqui.
        const migKey = 'pp-migrado-' + user.id;
        if (!ls.get(migKey, 0) && H.getLocal) {
          const L = H.getLocal(), mk = new Set(M.map(m => m.k)), fk = new Set(F.map(f => f.k));
          let n = 0;
          for (const [k, e] of Object.entries(L.ED || {})) if (!mk.has(k) && e && (e.st || e.vn || (e.obs || '').trim())) { pend.m[k] = { st: e.st || '', vn: e.vn || '', obs: e.obs || '' }; n++; }
          for (const k of Object.keys(L.FAV || {})) if (!fk.has(k)) { pend.f[k] = true; n++; }
          ls.set(migKey, 1); savePend();
          if (n && H.onToast) H.onToast(`${n} marcações deste aparelho enviadas para a nuvem`);
        }

        const ED = {}, FAV = {};
        M.forEach(m => { if (m.st || m.vn || m.obs) ED[m.k] = { st: m.st, vn: m.vn, obs: m.obs }; });
        F.forEach(f => { FAV[f.k] = 1; });
        for (const [k, e] of Object.entries(pend.m)) { if (e.st || e.vn || e.obs) ED[k] = e; else delete ED[k]; }
        for (const [k, on] of Object.entries(pend.f)) { if (on) FAV[k] = 1; else delete FAV[k]; }

        const D = P.length ? P.map(r => r.dados) : null;
        const meta = D ? { periodo: (C && C.periodo) || '', gerado: (C && C.gerado) || '', origem: 'nuvem', fonte: (C && C.origem) || '', arquivos: (C && C.arquivos) || '' } : null;
        H.onFull({ D, meta, ED, FAV });

        // Nuvem ainda vazia e usuário admin: publica a lista atual do app como ponto de partida.
        if (!D && isAdmin() && H.getLocal) {
          const L = H.getLocal();
          if (L.D && L.D.length) {
            const gs = [...new Set(L.D.map(r => r.g))];
            await pushImport(L.D, gs, { periodo: L.meta.periodo, gerado: L.meta.gerado, origem: 'app (lista inicial)' });
            if (H.onToast) H.onToast(`${L.D.length} processos publicados na nuvem`);
          }
        }
        if (nPend()) await flush();
        lastLoad = Date.now(); stamp();
        if (!ch) subscribe();
        setState(nPend() ? 'pend' : 'ok');
      } catch (e) {
        setState(navigator.onLine === false ? 'offline' : 'erro', msgErro(e));
      } finally { loading = null; }
    })();
    return loading;
  }

  /* ---------------------------------------------------------------- tempo real */
  function subscribe() {
    subFirst = true;
    ch = sb.channel('painel-pregoes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'marcacoes' }, p => {
        const k = (p.new && p.new.k) || (p.old && p.old.k); if (!k || k in pend.m) return;
        const esp = (p.new && p.new.espaco) || (p.old && p.old.espaco);
        if (perfil && esp && esp !== perfil.espaco) return;
        const r = p.eventType === 'DELETE' ? null : p.new;
        H.onMarc(k, r && (r.st || r.vn || r.obs) ? { st: r.st, vn: r.vn, obs: r.obs } : null, r && r.atualizado_por !== user.id);
        stamp();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'favoritos' }, p => {
        const r = p.eventType === 'DELETE' ? p.old : p.new;
        if (!r || !r.k || r.user_id !== user.id || r.k in pend.f) return;
        H.onFav(r.k, p.eventType !== 'DELETE'); stamp();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'processos' }, p => {
        const k = (p.new && p.new.k) || (p.old && p.old.k); if (!k) return;
        H.onProc(k, p.eventType === 'DELETE' ? null : p.new.dados); stamp();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'captacao' }, p => {
        const c = p.new || {}; H.onMeta({ periodo: c.periodo || '', gerado: c.gerado || '', origem: 'nuvem', fonte: c.origem || '', arquivos: c.arquivos || '' });
      })
      .subscribe(st => {
        if (st === 'SUBSCRIBED') {
          // Ao reconectar, recarrega tudo para pegar o que mudou enquanto estava desconectado.
          if (!subFirst) load(true); subFirst = false;
          if (state !== 'sync') setState(nPend() ? 'pend' : 'ok');
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') setState(navigator.onLine === false ? 'offline' : 'erro', 'Conexão em tempo real interrompida; tentando de novo…');
      });
  }

  /* ---------------------------------------------------------------- gravação (fila) */
  let flT = null, flushing = null;
  function flushSoon() { clearTimeout(flT); flT = setTimeout(() => flush().then(() => setState(nPend() ? 'pend' : 'ok')).catch(e => setState(navigator.onLine === false ? 'offline' : 'pend', msgErro(e))), 250); }

  async function flush() {
    if (!user) return;
    if (flushing) { await flushing.catch(() => {}); if (!nPend()) return; }
    flushing = (async () => {
      const m = { ...pend.m }, f = { ...pend.f };
      const up = [], del = [], fin = [], fout = [];
      for (const [k, e] of Object.entries(m)) (e.st || e.vn || e.obs ? up : del).push(k);
      for (const [k, on] of Object.entries(f)) (on ? fin : fout).push(k);
      if ((up.length || del.length) && !(perfil && perfil.espaco)) await lerPerfil();
      const esp = perfil && perfil.espaco;
      if (up.length) { const { error } = await sb.from('marcacoes').upsert(up.map(k => ({ espaco: esp, k, st: m[k].st, vn: m[k].vn, obs: m[k].obs })), { onConflict: 'espaco,k' }); if (error) throw error; }
      if (del.length) { const { error } = await sb.from('marcacoes').delete().eq('espaco', esp).in('k', del); if (error) throw error; }
      if (fin.length) { const { error } = await sb.from('favoritos').upsert(fin.map(k => ({ user_id: user.id, k })), { onConflict: 'user_id,k', ignoreDuplicates: true }); if (error) throw error; }
      if (fout.length) { const { error } = await sb.from('favoritos').delete().eq('user_id', user.id).in('k', fout); if (error) throw error; }
      // remove da fila só o que não mudou durante o envio
      for (const k of Object.keys(m)) if (JSON.stringify(pend.m[k]) === JSON.stringify(m[k])) delete pend.m[k];
      for (const k of Object.keys(f)) if (pend.f[k] === f[k]) delete pend.f[k];
      savePend(); stamp();
    })();
    try { await flushing; } finally { flushing = null; }
  }

  function pushMarc(k, e) {
    if (!user) return;
    pend.m[k] = { st: (e && e.st) || '', vn: (e && e.vn) || '', obs: (e && e.obs) || '' };
    savePend(); setState('pend'); flushSoon();
  }
  function pushFav(k, on) {
    if (!user) return;
    pend.f[k] = !!on; savePend(); setState('pend'); flushSoon();
  }
  async function pushImport(rows, grupos, info) {
    const { data, error } = await sb.rpc('substituir_processos', { grupos, linhas: rows, info: info || {} });
    if (error) throw new Error(msgErro(error));
    stamp();
    return data;
  }

  /* ---------------------------------------------------------------- licenças e assinatura */
  function vencido() { return !!(perfil && perfil.valido_ate && new Date(perfil.valido_ate) <= new Date()); }
  function diasRestantes() { return perfil && perfil.valido_ate ? Math.ceil((new Date(perfil.valido_ate) - new Date()) / 864e5) : null; }
  const FN = (nome) => CF.supabaseUrl.replace(/\/$/, '') + '/functions/v1/' + (nome || 'licencas');
  async function chamarFuncao(corpo, token, nome) {
    let r, j = {};
    try {
      r = await fetch(FN(nome), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CF.supabaseAnonKey, Authorization: 'Bearer ' + (token || CF.supabaseAnonKey) }, body: JSON.stringify(corpo) });
      j = await r.json().catch(() => ({}));
    } catch (e) { throw new Error('Sem conexão com a internet.'); }
    if (!r.ok || !j.ok) throw new Error(j.erro || j.message || 'O servidor não respondeu como esperado (HTTP ' + r.status + ').');
    return j;
  }

  /** Cria a conta de um cliente com a chave de registro (Edge Function "licencas") e já entra. */
  async function ativarComChave(d) {
    await chamarFuncao({ acao: 'ativar', chave: d.chave, nome: d.nome, email: d.email, senha: d.senha });
    return signIn(d.email, d.senha);
  }

  /** Altera o nome do próprio usuário (saudação "Olá, …"). */
  async function salvarNome(nome) {
    const { error } = await sb.from('perfis').update({ nome }).eq('id', user.id);
    if (error) throw new Error(msgErro(error));
    if (perfil) { perfil.nome = nome; ls.set(PERF, perfil); }
  }

  /** Renova a assinatura do usuário logado com uma nova chave. */
  async function renovar(chave) {
    const { data, error } = await sb.rpc('resgatar_licenca', { p_chave: chave });
    if (error) throw new Error(msgErro(error));
    if (perfil) { perfil.valido_ate = data; ls.set(PERF, perfil); }
    return data;
  }

  /* ---------------------------------------------------------------- pagamento (Mercado Pago) */
  async function tokenAtual() { const { data: { session } } = await sb.auth.getSession(); return session && session.access_token; }
  let planosCache = null;
  /** Canal de distribuição: 'play' (Play Store, cobrança do Google) ou 'direto' (APK/site, Mercado Pago). */
  const canal = () => window.PP_CANAL === 'play' ? 'play' : 'direto';
  const ehPlay = () => canal() === 'play' && !!window.PLAY;
  async function verificarPlay(token) {
    const j = await chamarFuncao({ acao: 'verificar', token }, await tokenAtual(), 'play');
    if (perfil && j.valido_ate !== undefined) { perfil.valido_ate = j.valido_ate; ls.set(PERF, perfil); }
    return j;
  }
  const iniciarPlay = () => ehPlay() ? window.PLAY.iniciar(() => user && user.id, verificarPlay) : Promise.resolve(false);
  const STP = { SUBSCRIPTION_STATE_ACTIVE: 'authorized', SUBSCRIPTION_STATE_IN_GRACE_PERIOD: 'authorized', SUBSCRIPTION_STATE_CANCELED: 'cancelled',
    SUBSCRIPTION_STATE_ON_HOLD: 'paused', SUBSCRIPTION_STATE_PAUSED: 'paused', SUBSCRIPTION_STATE_PENDING: 'pending', SUBSCRIPTION_STATE_EXPIRED: 'expired' };
  const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // Canal direto: 'pix' = Pix direto na conta do recebedor (QR Code + confirmação manual), 'cartao' = assinatura no Mercado Pago
  let modoPag = 'pix';
  const DICA_PIX = 'Pix direto, sem intermediário: o app gera o QR Code e o código "copia e cola" com o valor do plano. Depois de pagar, toque em "Já paguei"; o acesso é liberado assim que o pagamento for conferido. Não renova sozinho.';
  const DICA_CARTAO = 'Assinatura no cartão de crédito pelo Mercado Pago, renovada automaticamente e liberada na hora. Cancele quando quiser em Mais › Assinatura.';

  /* ---------- Pix (BR Code estático, padrão EMV/Banco Central) ---------- */
  const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(txt) {
    let c = 0xFFFF;
    for (const byte of new TextEncoder().encode(txt)) {
      c ^= byte << 8;
      for (let i = 0; i < 8; i++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  const limpo = (t, max) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, max);
  /** Monta o "Pix copia e cola" (BR Code) com chave, valor e identificador do pedido. */
  function brCode({ chave, nome, cidade, valor, txid }) {
    const corpo = tlv('00', '01')
      + tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', String(chave).trim()))
      + tlv('52', '0000') + tlv('53', '986') + tlv('54', Number(valor).toFixed(2)) + tlv('58', 'BR')
      + tlv('59', limpo(nome, 25) || 'RECEBEDOR') + tlv('60', limpo(cidade, 15) || 'BRASIL')
      + tlv('62', tlv('05', String(txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'))
      + '6304';
    return corpo + crc16(corpo);
  }
  function qrSvg(txt) {
    if (typeof window.qrcode !== 'function') return '';
    const q = window.qrcode(0, 'M'); q.addData(txt); q.make();
    return q.createSvgTag({ cellSize: 6, margin: 3, scalable: true });
  }
  /** Janela do Pix: QR Code, copia e cola e o aviso "Já paguei". Resolve quando é fechada. */
  function janelaPix(d) {
    return new Promise(resolve => {
      const codigo = brCode(d);
      const box = document.createElement('div');
      box.className = 'pixm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Pagamento por Pix');
      box.innerHTML = `<div class="pixm-sh" data-pix="fechar"></div><div class="pixm-pn">
        <div class="pixm-t"><b>Pagar com Pix</b><button type="button" class="ib" data-pix="fechar" aria-label="Fechar">✕</button></div>
        <p class="pixm-v">${esc(brl(d.valor))}<small>${esc(d.plano || '')}${d.meses ? ` · ${d.meses === 1 ? '1 mês' : d.meses + ' meses'} de acesso` : ''}</small></p>
        <div class="pixm-qr">${qrSvg(codigo) || '<p>QR Code indisponível — use o código abaixo.</p>'}</div>
        <p class="pixm-h">Abra o app do seu banco › <b>Pix</b> › <b>Ler QR Code</b> ou <b>Pix Copia e Cola</b>. Confira o recebedor: <b>${esc(d.nome)}</b> (PicPay).</p>
        <label class="lf"><span>Pix copia e cola</span><textarea readonly rows="3" class="pixm-c" spellcheck="false">${esc(codigo)}</textarea></label>
        <button type="button" class="btn full" data-pix="copiar">Copiar código Pix</button>
        <button type="button" class="btn pri full" data-pix="paguei">Já paguei</button>
        <p class="msg pixm-m" role="status"></p>
        <p class="pixm-h">Pedido ${esc(d.txid)} · o acesso é liberado após a conferência do pagamento.</p></div>`;
      const msg = box.querySelector('.pixm-m');
      const fechar = informado => { box.remove(); document.removeEventListener('keydown', esc_); resolve({ ok: true, pix: true, informado }); };
      let informado = false;
      const esc_ = e => { if (e.key === 'Escape') fechar(informado); };
      document.addEventListener('keydown', esc_);
      box.addEventListener('click', async ev => {
        const b = ev.target.closest('[data-pix]'); if (!b) return;
        const a = b.dataset.pix;
        if (a === 'fechar') return fechar(informado);
        if (a === 'copiar') {
          let ok = false;
          try { ok = window.NATIVE && window.NATIVE.copy ? await window.NATIVE.copy(codigo) : (await navigator.clipboard.writeText(codigo), true); } catch (e) {}
          if (!ok) { const t = box.querySelector('.pixm-c'); t.focus(); t.select(); }
          msg.textContent = ok ? 'Código copiado. Cole no app do seu banco em "Pix Copia e Cola".' : 'Selecione o código acima e copie.';
          return;
        }
        if (a === 'paguei') {
          b.disabled = true; msg.textContent = 'Registrando…';
          try {
            const { error } = await sb.rpc('pix_informar', { p_id: d.id }); if (error) throw new Error(msgErro(error));
            informado = true;
            b.textContent = 'Pagamento informado ✓';
            msg.textContent = 'Recebemos seu aviso. Assim que o pagamento for conferido, seu acesso é liberado — depois toque em "Já paguei — verificar".';
          } catch (e) { msg.textContent = e.message || 'Não foi possível registrar. Tente de novo.'; b.disabled = false; }
        }
      });
      document.body.appendChild(box);
      const bt = box.querySelector('[data-pix="copiar"]'); if (bt) bt.focus();
    });
  }
  async function pagarPix(plano) {
    const { data, error } = await sb.rpc('pix_criar', { p_plano: plano });
    if (error) throw new Error(msgErro(error));
    return janelaPix(data);
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-modo]'); if (!b) return;
    modoPag = b.dataset.modo === 'cartao' ? 'cartao' : 'pix';
    const box = b.closest('.pl-box'); if (!box) return;
    box.querySelectorAll('[data-modo]').forEach(x => x.classList.toggle('on', x === b));
    const h = box.querySelector('.pl-dica'); if (h) h.textContent = modoPag === 'pix' ? DICA_PIX : DICA_CARTAO;
  });
  const pag = {
    canal,
    async planos(force) {
      if (planosCache && !force) return planosCache;
      const info = await chamarFuncao({ acao: 'planos' }, null, 'pagamentos');
      info.canal = canal();
      if (ehPlay()) {
        const ok = await iniciarPlay();
        info.planos = (info.planos || []).map(p => ({ ...p, precoLoja: ok ? window.PLAY.preco(p.id) : '' })).filter(p => p.precoLoja);
        info.pagamento_ativo = ok && info.planos.length > 0;
      }
      planosCache = info;
      return planosCache;
    },
    /** Cria conta com teste grátis e já entra. */
    async teste(d) {
      await chamarFuncao({ acao: 'teste', nome: d.nome, email: d.email, senha: d.senha }, null, 'pagamentos');
      return signIn(d.email, d.senha);
    },
    /** Forma de pagamento escolhida no canal direto ('pix' ou 'cartao'). */
    modo: () => ehPlay() ? 'play' : modoPag,
    /** Pix: mostra QR Code/copia e cola. Cartão: abre a assinatura no Mercado Pago. Play: cobrança do Google. */
    async assinar(plano) {
      if (ehPlay()) { await iniciarPlay(); await window.PLAY.comprar(plano); return { ok: true, play: true }; }
      if (modoPag === 'pix') return pagarPix(plano);
      const j = await chamarFuncao({ acao: 'assinar', plano }, await tokenAtual(), 'pagamentos');
      if (window.NATIVE && window.NATIVE.openUrl) await window.NATIVE.openUrl(j.link); else window.open(j.link, '_blank', 'noopener');
      return j;
    },
    /** Consulta o Mercado Pago e aplica pagamentos aprovados; atualiza a validade local. */
    async verificar() {
      if (ehPlay()) {
        await iniciarPlay();
        let creditados = 0, ult = null;
        for (const t of await window.PLAY.tokens()) { try { ult = await verificarPlay(t); if (ult.validade) creditados++; } catch (e) { console.warn(e); } }
        const st = await chamarFuncao({ acao: 'status' }, await tokenAtual(), 'play');
        const a = (st.assinaturas || [])[0];
        return { ok: true, creditados, valido_ate: perfil ? perfil.valido_ate : (ult && ult.valido_ate),
          assinatura: a ? { plano: a.plano, status: STP[a.status] || a.status, proximo_pagamento: a.renova ? a.expira_em : null } : null };
      }
      const j = await chamarFuncao({ acao: 'verificar' }, await tokenAtual(), 'pagamentos');
      if (perfil) { perfil.valido_ate = j.valido_ate; ls.set(PERF, perfil); }
      return j;
    },
    async cancelar() {
      if (ehPlay()) { await iniciarPlay(); await window.PLAY.gerenciar(); return { ok: true, play: true }; }
      return chamarFuncao({ acao: 'cancelar' }, await tokenAtual(), 'pagamentos');
    },
    /** Exclui a conta e os dados (exigência da Play Store). */
    async excluirConta(confirmacao) {
      const j = await chamarFuncao({ acao: 'excluir_conta', confirmacao }, await tokenAtual(), 'pagamentos');
      try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
      user = null; perfil = null;
      try { [PEND, PERF, LAST, 'pp-auth'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
      return j;
    }
  };
  /** Cartões dos planos (HTML) — usados na tela de bloqueio e em Mais › Assinatura. */
  function planosHTML(info) {
    if (!info || !info.planos || !info.planos.length) return '<p class="lg-h">Planos indisponíveis no momento.</p>';
    const direto = info.canal !== 'play' && info.pagamento_ativo;
    return `<div class="pl-box">${direto ? `<div class="seg pl-modo" role="group" aria-label="Forma de pagamento"><button type="button" data-modo="pix" class="${modoPag === 'pix' ? 'on' : ''}">Pix</button><button type="button" data-modo="cartao" class="${modoPag === 'cartao' ? 'on' : ''}">Cartão · renova sozinho</button></div>` : ''}<div class="pl-l">${info.planos.map(p => `<button type="button" class="pl" data-plano="${esc(p.id)}"${info.pagamento_ativo ? '' : ' disabled'}>
      <span class="pl-n">${esc(p.nome)}</span><span class="pl-v">${esc(p.precoLoja || brl(p.valor))}<small>${p.meses === 1 ? '/mês' : p.meses === 12 ? '/ano' : ` a cada ${p.meses} meses`}</small></span>
      ${p.destaque ? `<span class="pl-d">${esc(p.destaque)}</span>` : ''}</button>`).join('')}</div>
      <p class="lg-h">${!info.pagamento_ativo ? (info.canal === 'play' ? 'Assinatura indisponível no momento. Tente novamente mais tarde.' : 'Pagamento on-line em configuração. Por enquanto, use uma chave de registro.')
        : info.canal === 'play' ? 'Cobrança recorrente pelo Google Play, renovada automaticamente. Cancele quando quiser em Play Store › Pagamentos e assinaturas.'
        : ''}</p>${direto ? `<p class="lg-h pl-dica">${modoPag === 'pix' ? DICA_PIX : DICA_CARTAO}</p>` : ''}</div>`;
  }

  /* administração (somente admin; o banco confere de novo) */
  const adm = {
    async gerar(qtd, dias, cliente) { const { data, error } = await sb.rpc('gerar_licencas', { qtd, dias, cliente }); if (error) throw new Error(msgErro(error)); return data || []; },
    async chaves() { const { data, error } = await sb.from('licencas').select('chave,dias,cliente,criada_em,usada_por,usada_em,cancelada,reservada_em').order('criada_em', { ascending: false }).limit(300); if (error) throw new Error(msgErro(error)); return data; },
    async cancelar(chave) { const { error } = await sb.from('licencas').update({ cancelada: true }).eq('chave', chave).is('usada_por', null); if (error) throw new Error(msgErro(error)); },
    async usuarios() { const { data, error } = await sb.from('perfis').select('id,email,nome,papel,ativo,espaco,valido_ate,criado_em').order('criado_em'); if (error) throw new Error(msgErro(error)); return data; },
    async alterar(id, patch) { const { error } = await sb.from('perfis').update(patch).eq('id', id); if (error) throw new Error(msgErro(error)); },
    async pixPedidos() { const { data, error } = await sb.from('pix_pedidos').select('id,user_id,plano,meses,valor,txid,status,criado_em,informado_em,decidido_em').order('criado_em', { ascending: false }).limit(80); if (error) throw new Error(msgErro(error)); return data || []; },
    async pixDecidir(id, aprovar) { const { data, error } = await sb.rpc('pix_decidir', { p_id: id, p_aprovar: !!aprovar }); if (error) throw new Error(msgErro(error)); return data; },
    async redefinirSenha(user_id, senha) { const { data: { session } } = await sb.auth.getSession(); await chamarFuncao({ acao: 'redefinir_senha', user_id, senha }, session && session.access_token); }
  };

  /** Tela de bloqueio quando o acesso vence: escolher um plano (Mercado Pago) ou usar uma chave. */
  function showRenew(onDone) {
    const el = document.getElementById('login');
    const ate = perfil && perfil.valido_ate ? new Date(perfil.valido_ate).toLocaleDateString('pt-BR') : '';
    let comChave = false;
    const liberar = (v, txt) => {
      el.classList.add('hide'); el.innerHTML = ''; document.body.classList.remove('locked');
      if (H.onToast) H.onToast(txt + ' até ' + new Date(v).toLocaleDateString('pt-BR'));
      onDone && onDone();
    };
    const tela = async () => {
      el.innerHTML = `<div class="lg-box"><div class="logo lg-logo">${LOGO}</div><b class="lg-k">PREGÕES</b><h1>Seu acesso venceu</h1>
        <p class="og">${ate ? `Seu período terminou em ${esc(ate)}. ` : ''}Escolha um plano para continuar. Suas marcações estão guardadas.</p>
        <div id="lgPl"><p class="lg-h">Carregando planos…</p></div>
        <button class="btn full" type="button" data-lg="verificar">Já paguei — verificar</button>
        ${comChave ? `<form id="lgF" novalidate style="margin-top:14px"><label class="lf"><span>Chave de registro</span><input id="lgK" type="text" autocomplete="off" autocapitalize="characters" placeholder="PP-XXXX-XXXX-XXXX" required></label>
        <button class="btn pri full" type="submit" id="lgB">Renovar com chave</button></form>` : ''}
        <p class="msg lg-m" id="lgM" role="status"></p>
        <div class="lg-l">${comChave || canal() === 'play' ? '' : '<button type="button" data-lg="chave">Tenho uma chave de registro</button>'}${CF.contato ? `<p class="lg-h">Dúvidas: ${esc(CF.contato)}</p>` : ''}<button type="button" data-lg="sair">Sair da conta</button></div>
        <div class="sig">${esc((user && user.email) || '')}</div></div>`;
      try { document.getElementById('lgPl').innerHTML = planosHTML(await pag.planos()); }
      catch (e) { document.getElementById('lgPl').innerHTML = `<p class="lg-h">${esc(e.message || 'Sem conexão.')}</p>`; }
    };
    el.onclick = async ev => {
      const msg = document.getElementById('lgM');
      const pl = ev.target.closest('[data-plano]');
      if (pl) {
        const modo = pag.modo();
        pl.disabled = true; msg.textContent = modo === 'play' ? 'Abrindo o Google Play…' : modo === 'pix' ? 'Gerando o Pix…' : 'Abrindo o Mercado Pago…';
        try {
          const r = await pag.assinar(pl.dataset.plano);
          if (ehPlay() && perfil && perfil.valido_ate && new Date(perfil.valido_ate) > new Date()) return liberar(perfil.valido_ate, 'Assinatura confirmada. Acesso liberado');
          msg.textContent = r && r.pix ? (r.informado ? 'Pagamento informado. Assim que for conferido, toque em "Já paguei — verificar" para entrar.' : '')
            : 'Conclua o pagamento no Mercado Pago e volte aqui. A liberação é automática; se demorar, toque em "Já paguei — verificar".';
        }
        catch (e) { msg.textContent = e.message || msgErro(e); }
        pl.disabled = false; return;
      }
      const b = ev.target.closest('[data-lg]'); if (!b) return;
      if (b.dataset.lg === 'sair') { await signOut(); el.classList.add('hide'); el.innerHTML = ''; if (H.onSignedOut) H.onSignedOut(); return; }
      if (b.dataset.lg === 'chave') { comChave = true; tela(); return; }
      if (b.dataset.lg === 'verificar') {
        b.disabled = true; msg.textContent = ehPlay() ? 'Consultando o Google Play…' : 'Consultando pagamentos…';
        try {
          const j = await pag.verificar();
          if (j.valido_ate && new Date(j.valido_ate) > new Date()) return liberar(j.valido_ate, 'Pagamento confirmado. Acesso liberado');
          msg.textContent = j.assinatura && j.assinatura.status === 'pending' ? 'O pagamento ainda não foi aprovado. Pix e cartão costumam levar poucos minutos.' : 'Pagamento ainda não confirmado. Se pagou por Pix, aguarde a conferência e tente de novo em alguns minutos.';
        } catch (e) { msg.textContent = e.message || msgErro(e); }
        b.disabled = false;
      }
    };
    el.onsubmit = async ev => {
      ev.preventDefault();
      const msg = document.getElementById('lgM'), btn = document.getElementById('lgB'), k = document.getElementById('lgK').value.trim();
      if (!k) { msg.textContent = 'Informe a chave.'; return; }
      btn.disabled = true; msg.textContent = 'Aguarde…';
      try { liberar(await renovar(k), 'Assinatura renovada'); }
      catch (e) { msg.textContent = e.message || msgErro(e); btn.disabled = false; }
    };
    document.body.classList.add('locked');
    el.classList.remove('hide');
    tela();
  }

  /* ---------------------------------------------------------------- tela de login */
  const LOGO = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg>';
  function showLogin(onDone, aviso) {
    const el = document.getElementById('login');
    let modo = 'entrar', email = ls.get('pp-ultimo-email', '');
    const campo = (id, rot, tipo, ac, extra = '') => `<label class="lf"><span>${rot}</span><input id="${id}" type="${tipo}" autocomplete="${ac}" ${extra}></label>`;
    const tela = () => {
      const T = {
        entrar: ['Entrar', 'Use o e-mail e a senha da sua conta.', campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required') + campo('lgP', 'Senha', 'password', 'current-password', 'required'), 'Entrar',
          '<button type="button" data-lg="teste" class="lg-pri">Criar conta — 7 dias grátis</button>' + (canal() === 'play' ? '' : '<button type="button" data-lg="chave">Tenho uma chave de registro</button>') + (CF.recuperacaoPorEmail ? '<button type="button" data-lg="convite">Primeiro acesso (recebi um convite)</button><button type="button" data-lg="esqueci">Esqueci minha senha</button>' : `<p class="lg-h">Esqueceu a senha? Fale com o administrador${CF.contato ? ': ' + esc(CF.contato) : ''}.</p>`)],
        chave: ['Ativar com chave', 'Digite a chave de registro que você recebeu e crie seu acesso.', campo('lgK', 'Chave de registro', 'text', 'off', 'autocapitalize="characters" placeholder="PP-XXXX-XXXX-XXXX" required') + campo('lgN', 'Seu nome', 'text', 'name', 'required') + campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required') + campo('lgP', 'Crie uma senha (mín. 8 caracteres)', 'password', 'new-password', 'minlength="8" required') + campo('lgP2', 'Repita a senha', 'password', 'new-password', 'minlength="8" required'), 'Ativar e entrar',
          `${CF.contato && canal() !== 'play' ? `<p class="lg-h">Para comprar uma chave: ${esc(CF.contato)}</p>` : ''}<button type="button" data-lg="entrar">Já tenho conta — entrar</button>`],
        teste: ['Teste grátis', 'Crie sua conta e use o Painel de Pregões completo por 7 dias, sem cartão. Depois, escolha um plano mensal, trimestral, semestral ou anual.', campo('lgN', 'Seu nome', 'text', 'name', 'required') + campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required') + campo('lgP', 'Crie uma senha (mín. 8 caracteres)', 'password', 'new-password', 'minlength="8" required') + campo('lgP2', 'Repita a senha', 'password', 'new-password', 'minlength="8" required'), 'Criar conta e entrar',
          '<button type="button" data-lg="entrar">Já tenho conta — entrar</button>'],
        convite: ['Primeiro acesso', 'Digite o código de 6 dígitos do e-mail de convite e crie sua senha.', campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required') + campo('lgC', 'Código do e-mail', 'text', 'one-time-code', 'inputmode="numeric" maxlength="10" required') + campo('lgP', 'Nova senha (mín. 8 caracteres)', 'password', 'new-password', 'minlength="8" required') + campo('lgP2', 'Repita a senha', 'password', 'new-password', 'minlength="8" required'), 'Criar senha e entrar',
          '<button type="button" data-lg="entrar">Voltar</button>'],
        esqueci: ['Esqueci minha senha', 'Enviaremos um código de 6 dígitos para o seu e-mail.', campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required'), 'Enviar código',
          '<button type="button" data-lg="codigo">Já tenho o código</button><button type="button" data-lg="entrar">Voltar</button>'],
        codigo: ['Nova senha', 'Digite o código recebido por e-mail e a nova senha.', campo('lgE', 'E-mail', 'email', 'username', 'inputmode="email" required') + campo('lgC', 'Código do e-mail', 'text', 'one-time-code', 'inputmode="numeric" maxlength="10" required') + campo('lgP', 'Nova senha (mín. 8 caracteres)', 'password', 'new-password', 'minlength="8" required') + campo('lgP2', 'Repita a senha', 'password', 'new-password', 'minlength="8" required'), 'Salvar senha e entrar',
          '<button type="button" data-lg="entrar">Voltar</button>']
      }[modo];
      el.innerHTML = `<div class="lg-box"><div class="logo lg-logo">${LOGO}</div><b class="lg-k">PREGÕES</b><h1>${T[0]}</h1><p class="og">${T[1]}</p>
        <form id="lgF" novalidate>${T[2]}<button class="btn pri full" type="submit" id="lgB">${T[3]}</button></form>
        <p class="msg lg-m" id="lgM" role="status">${aviso ? esc(aviso) : ''}</p><div class="lg-l">${T[4]}</div>
        <div class="sig">© 2026 Max Lânio Martins Marinho · <b>Max Marinho</b><br>Acesso para assinantes</div></div>`;
      aviso = '';
      const e = document.getElementById('lgE'); if (e) e.value = email;
      setTimeout(() => { const f = el.querySelector(email ? 'input:not(#lgE)' : 'input'); if (f) f.focus(); }, 60);
    };
    el.onclick = ev => { const b = ev.target.closest('[data-lg]'); if (!b) return; const e = document.getElementById('lgE'); if (e) email = e.value; modo = b.dataset.lg; tela(); };
    el.onsubmit = async ev => {
      ev.preventDefault();
      const v = id => (document.getElementById(id) || {}).value || '', msg = document.getElementById('lgM'), btn = document.getElementById('lgB');
      email = v('lgE').trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { msg.textContent = 'Informe um e-mail válido.'; return; }
      if (modo === 'chave' || modo === 'teste') {
        if (modo === 'chave' && !v('lgK').trim()) { msg.textContent = 'Informe a chave de registro.'; return; }
        if (!v('lgN').trim()) { msg.textContent = 'Informe seu nome.'; return; }
        if (v('lgP').length < 8) { msg.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
        if (v('lgP') !== v('lgP2')) { msg.textContent = 'As senhas não são iguais.'; return; }
      }
      if ((modo === 'convite' || modo === 'codigo')) {
        if (!v('lgC').trim()) { msg.textContent = 'Informe o código recebido por e-mail.'; return; }
        if (v('lgP').length < 8) { msg.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
        if (v('lgP') !== v('lgP2')) { msg.textContent = 'As senhas não são iguais.'; return; }
      }
      if (modo === 'entrar' && !v('lgP')) { msg.textContent = 'Informe a senha.'; return; }
      btn.disabled = true; msg.textContent = 'Aguarde…';
      try {
        if (modo === 'entrar') await signIn(email, v('lgP'));
        else if (modo === 'teste') await pag.teste({ nome: v('lgN').trim(), email, senha: v('lgP') });
        else if (modo === 'chave') await ativarComChave({ chave: v('lgK'), nome: v('lgN').trim(), email, senha: v('lgP') });
        else if (modo === 'convite') await verifyCode(email, v('lgC'), 'invite', v('lgP'));
        else if (modo === 'codigo') await verifyCode(email, v('lgC'), 'recovery', v('lgP'));
        else if (modo === 'esqueci') { await sendCode(email); modo = 'codigo'; aviso = 'Se o e-mail tiver acesso, o código chegará em instantes (confira o spam).'; tela(); return; }
        ls.set('pp-ultimo-email', email);
        el.classList.add('hide'); el.innerHTML = '';
        document.body.classList.remove('locked');
        onDone && onDone(user);
      } catch (e) { msg.textContent = msgErro(e); btn.disabled = false; }
    };
    document.body.classList.add('locked');
    el.classList.remove('hide');
    tela();
  }

  /* ---------------------------------------------------------------- utilidades para o app */
  function isAdmin() { return !!(perfil && perfil.ativo && perfil.papel === 'admin'); }
  function nome() {
    const n = (perfil && perfil.nome) || (user && user.email && user.email.split('@')[0]) || '';
    return n;
  }
  function statusTxt() {
    const h = lastSync ? new Date(lastSync).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
    const p = nPend();
    if (state === 'sync') return 'Sincronizando…';
    if (state === 'offline') return `Sem internet${p ? ` · ${p} alteraç${p === 1 ? 'ão' : 'ões'} aguardando envio` : ''}${h ? ` · última sincronização ${h}` : ''}`;
    if (state === 'vencido') return 'Assinatura vencida';
    if (state === 'erro') return `${erro || 'Falha na sincronização'}${p ? ` · ${p} aguardando envio` : ''}`;
    if (p) return `${p} alteraç${p === 1 ? 'ão' : 'ões'} aguardando envio`;
    return h ? `Sincronizado em tempo real · ${h}` : 'Conectado';
  }

  /* ---------------------------------------------------------------- empresa e palavras-chave (v1.7) */
  const EMP_COLS = 'cnpj,razao,fantasia,uf,municipio,situacao,cnae,cnae_desc,cnaes,palavras,periodo_de,periodo_ate,atualizado_em';
  async function lerEmpresa() {
    if (!user) return null;
    const { data, error } = await sb.from('empresas').select(EMP_COLS).eq('user_id', user.id).maybeSingle();
    if (error) throw new Error(msgErro(error));
    return data;
  }
  const empresa = {
    ler: lerEmpresa,
    /** Grava o perfil da empresa e as palavras-chave (sincroniza entre os aparelhos do usuário). */
    async salvar(patch) {
      const linha = { user_id: user.id, ...patch, atualizado_em: new Date().toISOString() };
      const { data, error } = await sb.from('empresas').upsert(linha, { onConflict: 'user_id' }).select(EMP_COLS).single();
      if (error) throw new Error(msgErro(error));
      return data;
    },
    /** Consulta o CNPJ nos dados abertos da Receita Federal (razão social, situação, CNAE). */
    async cnpj(cnpj) { return chamarFuncao({ acao: 'cnpj', cnpj }, await tokenAtual(), 'oportunidades'); }
  };

  window.CLOUD = {
    enabled, init, load, showLogin, signOut, changePassword, pushMarc, pushFav, pushImport,
    isAdmin, nome, statusTxt, salvarNome, ativarComChave, renovar, showRenew, vencido, diasRestantes, adm, pag, planosHTML, empresa,
    get perfil() { return perfil; },
    get user() { return user; }, get email() { return user && user.email; }, get state() { return state; },
    resume() { if (user) { flushSoon(); load(false); } }
  };
})();
