/* Painel de Pregões — pesquisa de oportunidades por palavras-chave (PNCP)
   © 2026 Max Lânio Martins Marinho. Uso licenciado aos assinantes.

   Usa a busca oficial do PNCP (a mesma do portal pncp.gov.br) e traz só os editais com
   recebimento de propostas aberto. A consulta sai do próprio aparelho, pela internet do usuário.
   Não há limite de palavras-chave: a profundidade por palavra se ajusta à quantidade
   (até 10 palavras → até 500 editais cada; até 40 → 200; acima → 100). */
(function () {
  'use strict';
  const N = window.NATIVE;
  const BASE = 'https://pncp.gov.br/api/search/?';
  const SIGLA = {
    'Pregão - Eletrônico': 'PE', 'Pregão - Presencial': 'PP', 'Dispensa': 'DL', 'Dispensa de Licitação': 'DL',
    'Concorrência - Eletrônica': 'CE', 'Concorrência - Presencial': 'CP', 'Inexigibilidade': 'IN', 'Credenciamento': 'CR',
    'Leilão - Eletrônico': 'LE', 'Leilão - Presencial': 'LP', 'Diálogo Competitivo': 'DC', 'Concurso': 'CC',
    'Manifestação de Interesse': 'MI', 'Pré-qualificação': 'PQ'
  };
  const sigla = m => SIGLA[m] || String(m).split(/[\s-]+/).filter(Boolean).map(p => p[0]).join('').toUpperCase().slice(0, 3) || 'PR';
  const iso16 = s => { const v = String(s || ''); return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? v.slice(0, 16) : ''; };
  const dorme = ms => new Promise(r => setTimeout(r, ms));

  function numero(it, mod) {
    const nr = String(it.numero || it.numero_sequencial || '').trim();
    return `${sigla(mod)} ${nr}${nr.includes('/') || !it.ano ? '' : '-' + it.ano}`.trim();
  }

  function linha(it) {
    const mod = it.modalidade_licitacao_nome || '—';
    const path = String(it.item_url || '').replace(/^\/compras\//, '');
    return {
      g: it.uf || '', n: numero(it, mod),
      ab: iso16(it.data_inicio_vigencia), df: iso16(it.data_fim_vigencia), ld: it.link_sistema_origem || '—',
      lp: path ? 'https://pncp.gov.br/app/editais/' + path : '', md: it.modo_disputa_nome || '', me: '',
      mu: it.municipio_nome || '', pa: '', pt: it.usuario_nome || '', st: '', tm: '', uf: it.uf || '',
      un: it.unidade_nome || '', vn: '', ctl: it.numero_controle_pncp || '', dir: '', mod,
      obj: String(it.description || it.title || '').replace(/\s+/g, ' ').trim(), obs: '', org: it.orgao_nome || '',
      rel: '', sit: it.situacao_nome || '', srp: it.srp === true ? 'Sim' : it.srp === false ? 'Não' : '',
      val: Number(it.valor_total_estimado || it.valor_global || 0) || 0, fonte: 'palavras-chave'
    };
  }

  async function pagina(q, p) {
    const url = BASE + new URLSearchParams({ q, tipos_documento: 'edital', ordenacao: '-data', pagina: String(p), tam_pagina: '100', status: 'recebendo_proposta' });
    for (let n = 1; ; n++) {
      try { return await N.getJson(url, 25000); }
      catch (e) { if (n >= 3) throw e; await dorme(800 * n); }
    }
  }

  async function umaPalavra(q, paginas, agora) {
    const out = [];
    for (let p = 1; p <= paginas; p++) {
      const j = await pagina(q, p), items = (j && j.items) || [];
      for (const it of items) {
        if (it.cancelado) continue;
        const r = linha(it);
        if (!r.ctl || !r.df || new Date(r.df + ':00-03:00') <= agora) continue;
        out.push(r);
      }
      if (items.length < 100 || p * 100 >= ((j && j.total) || 0)) break;
    }
    return out;
  }

  /** Pesquisa todas as palavras. onProg(feitas, total). Devolve { R, por, erros, em }. */
  async function pesquisar(palavras, onProg) {
    const lista = [...new Map((palavras || []).map(p => String(p).trim()).filter(Boolean).map(p => [p.toLowerCase(), p])).values()];
    const agora = new Date(), paginas = lista.length <= 10 ? 5 : lista.length <= 40 ? 2 : 1;
    const mapa = new Map(), por = {}, erros = [];
    let i = 0, feitas = 0;
    const trab = async () => {
      while (i < lista.length) {
        const q = lista[i++];
        try {
          const rs = await umaPalavra(q, paginas, agora);
          por[q] = rs.length;
          rs.forEach(r => { const o = mapa.get(r.ctl) || { r, p: [] }; if (!o.p.includes(q)) o.p.push(q); mapa.set(r.ctl, o); });
        } catch (e) { erros.push(q); }
        feitas++; if (onProg) onProg(feitas, lista.length);
      }
    };
    await Promise.all(Array.from({ length: Math.min(3, lista.length) }, trab));
    const R = [...mapa.values()].map(({ r, p }) => { r.tm = p.join(', '); return r; });
    return { R, por, erros, em: new Date().toISOString(), kw: lista };
  }

  window.OPORT = { pesquisar };
})();
