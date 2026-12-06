/* Cobrança pelo Google Play (somente na versão da Play Store).
   Usa o plugin cordova-plugin-purchase (Google Play Billing Library).
   Produto de assinatura: "painel_pregoes", com planos base "mensal", "trimestral", "semestral"
   e "anual" (os IDs dos planos base no Play Console precisam ser exatamente esses).
   A compra só libera acesso depois que o servidor (Edge Function "play") confere o token na API do Google.
   © 2026 Max Lânio Martins Marinho */
(function () {
  const PRODUTO = 'painel_pregoes';
  let pronto = null, pend = null, verificarFn = null, idFn = null;

  const C = () => window.CdvPurchase;
  const tokenDe = tx => (tx && tx.nativePurchase && tx.nativePurchase.purchaseToken) || (tx && tx.purchaseId) || '';

  /** Inicia a loja. getId(): ID da conta do app; verificar(token): confere no servidor (Promise). */
  function iniciar(getId, verificar) {
    idFn = getId; verificarFn = verificar;
    if (pronto) return pronto;
    pronto = new Promise(res => {
      const go = async () => {
        const P = C();
        if (!P) { res(false); return; }
        const { store, ProductType, Platform, LogLevel } = P;
        store.verbosity = LogLevel.WARNING;
        // Envia ao Google o ID interno da conta (UUID, sem dado pessoal). O servidor compara com o usuário logado.
        store.obfuscator = (u) => u;
        store.applicationUsername = () => (idFn && idFn()) || undefined;
        store.register([{ id: PRODUTO, type: ProductType.PAID_SUBSCRIPTION, platform: Platform.GOOGLE_PLAY }]);
        store.when().approved(async tx => {
          try {
            await verificarFn(tokenDe(tx));
            await tx.finish();
            if (pend) { pend.ok(true); pend = null; }
          } catch (e) {
            if (pend) { pend.no(e); pend = null; }
          }
        });
        try { await store.initialize([Platform.GOOGLE_PLAY]); res(true); }
        catch (e) { console.warn('Google Play', e); res(false); }
      };
      // deviceready do Cordova é "persistente": dispara também para quem se inscreve depois.
      if (window.cordova) document.addEventListener('deviceready', go, { once: true });
      else res(false);
    });
    return pronto;
  }

  function oferta(plano) {
    const P = C(); if (!P) return null;
    const p = P.store.get(PRODUTO, P.Platform.GOOGLE_PLAY);
    return p ? p.getOffer(PRODUTO + '@' + plano) : null;
  }
  /** Preço do plano formatado pelo Google (ex.: "R$ 49,00"), ou '' se o plano não existir no Play Console. */
  function preco(plano) {
    const o = oferta(plano);
    const ph = o && o.pricingPhases && o.pricingPhases.find(f => f.priceMicros > 0) || (o && o.pricingPhases && o.pricingPhases[0]);
    return ph ? ph.price : '';
  }
  /** Abre a compra do Google Play. Resolve depois que o servidor confirma; rejeita se cancelar ou falhar. */
  function comprar(plano) {
    const P = C(), o = oferta(plano);
    if (!P || !o) return Promise.reject(new Error('Plano indisponível no Google Play no momento.'));
    return new Promise((ok, no) => {
      const t = setTimeout(() => { if (pend) { pend = null; no(new Error('A confirmação está demorando. Toque em "Já paguei — verificar".')); } }, 180000);
      const fim = (f, v) => { clearTimeout(t); f(v); };
      pend = { ok: v => fim(ok, v), no: e => fim(no, e) };
      P.store.order(o).then(err => {
        if (!err || !pend) return;
        const p = pend; pend = null;
        p.no(new Error(err.code === P.ErrorCode.PAYMENT_CANCELLED ? 'Compra cancelada.' : (err.message || 'Não foi possível concluir a compra.')));
      });
    });
  }
  /** Tokens das assinaturas do Google Play conhecidas neste aparelho. */
  async function tokens() {
    const P = C(); if (!P) return [];
    try { await P.store.restorePurchases(); } catch (e) {}
    const l = [];
    (P.store.localReceipts || []).forEach(r => (r.transactions || []).forEach(tx => {
      if (tx.platform === P.Platform.GOOGLE_PLAY) { const k = tokenDe(tx); if (k && !l.includes(k)) l.push(k); }
    }));
    return l;
  }
  /** Abre "Assinaturas" da Play Store (trocar de plano, cancelar, atualizar pagamento). */
  function gerenciar() { const P = C(); if (P) return P.store.manageSubscriptions(P.Platform.GOOGLE_PLAY); }

  window.PLAY = { iniciar, preco, comprar, tokens, gerenciar, disponivel: () => ['mensal', 'trimestral', 'semestral', 'anual'].some(p => !!oferta(p)) };
})();
