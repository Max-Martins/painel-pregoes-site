/* Painel de Pregões — Produtos dos editais × NOSSA PLANILHA
   © 2026 Max Lânio Martins Marinho. Uso licenciado aos assinantes.

   • Itens: API pública do PNCP (/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/itens),
     consultada pelo aparelho e guardada em cache (IndexedDB) por processo.
   • NOSSA PLANILHA: arquivos .xlsx/.xls/.csv com código, descrição e valor dos nossos produtos.
     As colunas são reconhecidas pelo cabeçalho e podem ser ajustadas antes de importar.
   • Cruzamento: semelhança de texto ponderada pela raridade de cada termo (IDF), com
     medidas (5 ml, 100 testes, 26x76 mm…) tratadas como termos únicos. */
(function () {
  'use strict';
  const N = window.NATIVE, X = window.EXPORT;

  /* ---------------- armazenamento (IndexedDB, com reserva em memória) ---------------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise(ok => {
    try {
      const rq = indexedDB.open('pp-produtos', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
      rq.onsuccess = () => ok(rq.result); rq.onerror = () => ok(null);
    } catch (e) { ok(null); }
  }));
  const MEM = {};
  async function idbGet(k) {
    const d = await db(); if (!d) return MEM[k];
    return new Promise(ok => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined); });
  }
  async function idbSet(k, v) {
    const d = await db(); if (!d) { MEM[k] = v; return; }
    return new Promise(ok => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => ok(); });
  }
  async function idbDel(k) {
    const d = await db(); if (!d) { delete MEM[k]; return; }
    return new Promise(ok => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => ok(); t.onerror = () => ok(); });
  }

  /* ---------------- texto ---------------- */
  const norm = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const STOP = new Set('a o as os de da do das dos e em no na nos nas para por com sem ou um uma ao aos que se sua seu tipo ref referencia conforme cada mais menos ate apos sob sobre entre contendo deve devera ser sendo pelo pela pelos pelas item itens produto produtos material materiais aquisicao fornecimento registro precos preco futura eventual especificacao especificacoes descricao anexo termo edital lote quantidade marca modelo unidade valor total estimado demais similar similares equivalente aprox aproximadamente minimo maximo cor medida medidas'.split(' '));
  const UN = '(ml|l|lt|litros?|mg|mcg|g|gr|kg|mm|cm|m|um|ul|µl|μl|nm|un|und|unid|unidades?|testes?|tst|det|determinacoes|reacoes|rx|pcs?|pecas?|cx|caixas?|frascos?|fr|tubos?|ampolas?|amp|kit|kits|rolos?|pares?|folhas?|laminas?|x)';
  const RX_MED = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${UN}\\b`, 'g');
  function tokens(s) {
    let t = norm(s).replace(/(\d)\s*[x×]\s*(\d)/g, '$1x$2');
    t = t.replace(RX_MED, (m, n, u) => ' ' + n.replace(',', '.').replace(/\.0+$/, '') + u.replace(/s$/, '').replace(/^(lt|litro)$/, 'l').replace(/^(und|unid|unidade)$/, 'un').replace(/^(teste|tst|det|determinacoe|reacoe|rx)$/, 'teste').replace(/^[µμ]l$/, 'ul') + ' ');
    const out = [];
    for (let w of t.split(/[^a-z0-9.x]+/)) {
      w = w.replace(/^\.+|\.+$/g, '');
      if (!w || STOP.has(w)) continue;
      if (w.length < 2 && !/\d/.test(w)) continue;
      if (!/\d/.test(w) && w.length > 4) w = w.replace(/(oes|aes)$/, 'ao').replace(/(is)$/, 'l').replace(/s$/, '');
      out.push(w);
    }
    return [...new Set(out)];
  }

  /* ---------------- NOSSA PLANILHA ---------------- */
  let PL = null, IDX = null;           // { fontes:[{id,nome,em,n}], P:[{c,d,v,u,m,f}] }
  async function planilha() { if (!PL) { PL = (await idbGet('planilha')) || { fontes: [], P: [] }; IDX = null; } return PL; }
  async function salvarPlanilha() { await idbSet('planilha', PL); IDX = null; }

  const PADROES = {
    c: /^(c[oó]d|codigo|ref\b|refer|sku|part ?number|pn\b|cat[aá]logo|n[ºo°]? ?do produto)/i,
    d: /(descri|produto|nome|material|^item$|especifica)/i,
    v: /(valor|pre[cç]o|vlr|r\$|unit)/i,
    u: /^(un\b|und|unid|unidade|emb|apresenta)/i,
    m: /(marca|fabric)/i
  };
  function detectarCabecalho(rows) {
    let best = { i: -1, n: 0, map: {} };
    for (let i = 0; i < Math.min(rows.length, 25); i++) {
      const r = rows[i] || [], map = {};
      r.forEach((h, j) => {
        const s = String(h ?? '').trim(); if (!s || s.length > 60) return;
        for (const k of ['c', 'm', 'u', 'd', 'v']) {
          if (map[k] != null || !PADROES[k].test(s)) continue;
          if (k === 'v' && /total|custo m[eé]dio/i.test(s) && r.some(x => /unit/i.test(String(x ?? '')))) continue;
          if (k === 'd' && /c[oó]d/i.test(s)) continue;
          map[k] = j; break;
        }
      });
      const n = Object.keys(map).length;
      if (n > best.n || (n === best.n && map.d != null && best.map.d == null)) best = { i, n, map };
    }
    return best.n >= 2 ? best : { i: 0, n: 0, map: {} };
  }
  const numBR = v => {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let s = String(v ?? '').replace(/[R$\s]/g, ''); if (!s) return 0;
    if (/,\d{1,4}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, '');
    const n = parseFloat(s); return isFinite(n) ? n : 0;
  };

  /** Lê o arquivo e devolve as abas com cabeçalho detectado, para a tela de conferência. */
  async function lerArquivo(file) {
    const wb = await X.readXlsx(file), XL = window.XLSX;
    const abas = wb.SheetNames.map(nome => {
      const rows = XL.utils.sheet_to_json(wb.Sheets[nome], { header: 1, raw: true, defval: '' });
      const h = detectarCabecalho(rows);
      return { nome, rows, hi: h.i, map: h.map, cols: (rows[h.i] || []).map((x, j) => String(x ?? '').trim() || `Coluna ${j + 1}`) };
    }).filter(a => a.rows.length > 1);
    abas.sort((a, b) => (b.map.d != null) - (a.map.d != null) || Object.keys(b.map).length - Object.keys(a.map).length || b.rows.length - a.rows.length);
    return { nome: file.name, abas };
  }
  function linhasDe(aba, map) {
    const out = [];
    for (let i = aba.hi + 1; i < aba.rows.length; i++) {
      const r = aba.rows[i] || [], d = String(r[map.d] ?? '').replace(/\s+/g, ' ').trim();
      if (!d || d.length < 3) continue;
      out.push({ c: map.c != null ? String(r[map.c] ?? '').trim() : '', d, v: map.v != null ? numBR(r[map.v]) : 0, u: map.u != null ? String(r[map.u] ?? '').trim() : '', m: map.m != null ? String(r[map.m] ?? '').trim() : '' });
    }
    return out;
  }
  /** Inclui (ou substitui, se tiver o mesmo nome) um arquivo na NOSSA PLANILHA. */
  async function importar(nome, linhas) {
    await planilha();
    const ant = PL.fontes.find(f => f.nome === nome), id = ant ? ant.id : 'f' + Date.now().toString(36);
    if (ant) PL.P = PL.P.filter(p => p.f !== id);
    PL.fontes = PL.fontes.filter(f => f.id !== id).concat({ id, nome, em: new Date().toISOString(), n: linhas.length });
    PL.P = PL.P.concat(linhas.map(l => ({ ...l, f: id })));
    await salvarPlanilha();
    return { substituiu: !!ant, n: linhas.length };
  }
  async function removerFonte(id) { await planilha(); PL.fontes = PL.fontes.filter(f => f.id !== id); PL.P = PL.P.filter(p => p.f !== id); await salvarPlanilha(); }

  /* ---------------- índice e cruzamento ---------------- */
  function indice() {
    if (IDX) return IDX;
    const P = (PL && PL.P) || [], df = new Map, toks = P.map(p => tokens(p.d + ' ' + p.c));
    toks.forEach(ts => ts.forEach(t => df.set(t, (df.get(t) || 0) + 1)));
    const Nn = P.length || 1, idf = t => Math.log(1 + Nn / (df.get(t) || 0.5));
    const post = new Map, peso = toks.map(ts => { let s = 0; ts.forEach(t => { s += idf(t) ** 2; }); return s || 1; });
    toks.forEach((ts, i) => ts.forEach(t => { if ((df.get(t) || 0) <= Math.max(400, Nn * 0.25)) (post.get(t) || post.set(t, []).get(t)).push(i); }));
    const codigos = new Map; P.forEach((p, i) => { const c = norm(p.c).replace(/[^a-z0-9]/g, ''); if (c.length >= 4) codigos.set(c, i); });
    IDX = { P, toks, idf, post, peso, codigos };
    return IDX;
  }
  /** Melhores produtos da planilha para um texto de item. Devolve [{i, s}] (s de 0 a 1). */
  function candidatos(texto, n = 5) {
    const I = indice(); if (!I.P.length) return [];
    const ts = tokens(texto); if (!ts.length) return [];
    const nt = norm(texto).replace(/[^a-z0-9]/g, ' ');
    const sc = new Map;
    let pi = 0; ts.forEach(t => { pi += I.idf(t) ** 2; });
    ts.forEach(t => { const w = I.idf(t) ** 2; (I.post.get(t) || []).forEach(i => sc.set(i, (sc.get(i) || 0) + w)); });
    const res = [];
    sc.forEach((sh, i) => {
      const cobre = sh / I.peso[i], cos = sh / Math.sqrt(I.peso[i] * pi);
      res.push({ i, s: Math.min(1, 0.62 * cobre + 0.38 * Math.min(1, cos * 1.6)) });
    });
    // código do nosso produto citado no texto do item → correspondência certa
    I.codigos.forEach((i, c) => { if (nt.replace(/\s+/g, '').includes(c) && c.length >= 5) { const r = res.find(x => x.i === i); if (r) r.s = 1; else res.push({ i, s: 1 }); } });
    return res.sort((a, b) => b.s - a.s).slice(0, n);
  }
  const nivel = s => s >= 0.55 ? 'alta' : s >= 0.36 ? 'media' : '';

  /* ---------------- itens dos processos (PNCP) ---------------- */
  const RX_CTL = /^(\d{14})-\d+-(\d+)\/(\d{4})$/;
  let IT = null;
  async function cacheItens() { if (!IT) IT = (await idbGet('itens')) || {}; return IT; }
  let svT = null; const salvarItens = () => { clearTimeout(svT); svT = setTimeout(() => idbSet('itens', IT), 400); };
  function mapItem(x) {
    return {
      n: x.numeroItem, d: String(x.descricao || '').replace(/\s+/g, ' ').trim(), q: Number(x.quantidade) || 0, u: x.unidadeMedida || '',
      v: Number(x.valorUnitarioEstimado) || 0, t: Number(x.valorTotal) || 0, sig: !!x.orcamentoSigiloso,
      ms: x.materialOuServico || '', st: x.situacaoCompraItemNome || '', me: x.tipoBeneficioNome || '', info: String(x.informacaoComplementar || '').trim()
    };
  }
  async function buscarItensPNCP(ctl) {
    const m = RX_CTL.exec(String(ctl || '').trim()); if (!m) throw new Error('sem nº de controle PNCP');
    const [, cnpj, seq, ano] = m, out = [];
    for (let p = 1; p <= 40; p++) {
      const u = `https://pncp.gov.br/api/pncp/v1/orgaos/${cnpj}/compras/${ano}/${+seq}/itens?pagina=${p}&tamanhoPagina=500`;
      let j = null;
      for (let t = 1; ; t++) { try { j = await N.getJson(u, 25000); break; } catch (e) { if (/HTTP 404/.test(String(e)) || t >= 3) throw e; await new Promise(r => setTimeout(r, 700 * t)); } }
      const a = Array.isArray(j) ? j : (j && j.data) || [];
      a.forEach(x => out.push(mapItem(x)));
      if (a.length < 500) break;
    }
    return out.sort((a, b) => a.n - b.n);
  }
  /** Itens de um processo (do cache, se tiver menos de 24 h). */
  async function itensDe(ctl, forcar) {
    await cacheItens();
    const c = IT[ctl];
    if (c && !forcar && Date.now() - Date.parse(c.em) < 24 * 36e5) return c.it;
    const it = await buscarItensPNCP(ctl);
    IT[ctl] = { em: new Date().toISOString(), it }; salvarItens();
    return it;
  }
  function itensCache(ctl) { return IT && IT[ctl] ? IT[ctl].it : null; }
  /** Carrega os itens de vários processos (4 por vez). onProg(feitos, total, erros). */
  async function carregarVarios(ctls, onProg) {
    await cacheItens();
    const fila = ctls.filter(c => RX_CTL.test(c) && !(IT[c] && Date.now() - Date.parse(IT[c].em) < 24 * 36e5));
    let i = 0, feitos = 0, erros = 0;
    const trab = async () => { while (i < fila.length) { const c = fila[i++]; try { await itensDe(c, true); } catch (e) { erros++; if (/404/.test(String(e))) { IT[c] = { em: new Date().toISOString(), it: [] }; salvarItens(); } } feitos++; if (onProg) onProg(feitos, fila.length, erros); } };
    await Promise.all(Array.from({ length: Math.min(4, fila.length) }, trab));
    return { total: fila.length, erros };
  }
  async function limparItens(validos) { await cacheItens(); const v = new Set(validos); Object.keys(IT).forEach(k => { if (!v.has(k)) delete IT[k]; }); salvarItens(); }

  /* ---------------- escolhas manuais ---------------- */
  let ESC = null;  // { 'ctl#n': idxDoProduto | -1 (nenhum) } — guardado por código+descrição para sobreviver a reimportações
  async function escolhas() { if (!ESC) ESC = (await idbGet('escolhas')) || {}; return ESC; }
  const chaveP = p => norm(p.c) + '|' + norm(p.d).slice(0, 80);
  async function escolher(k, idx) {
    await escolhas();
    if (idx == null) delete ESC[k]; else ESC[k] = idx < 0 ? '-' : chaveP(PL.P[idx]);
    await idbSet('escolhas', ESC);
  }
  /** Correspondência final de um item: manual > automática. */
  function correspondencia(k, texto) {
    const e = ESC && ESC[k];
    if (e === '-') return { manual: true, nenhum: true };
    if (e) { const i = PL.P.findIndex(p => chaveP(p) === e); if (i >= 0) return { i, s: 1, manual: true, p: PL.P[i], nv: 'manual' }; }
    const c = candidatos(texto, 1)[0];
    if (!c || !nivel(c.s)) return { s: c ? c.s : 0 };
    return { i: c.i, s: c.s, p: PL.P[c.i], nv: nivel(c.s) };
  }

  window.PROD = {
    planilha, lerArquivo, linhasDe, importar, removerFonte, candidatos, nivel, correspondencia, escolhas, escolher,
    itensDe, itensCache, carregarVarios, cacheItens, limparItens, temCtl: c => RX_CTL.test(String(c || '').trim()),
    async apagarTudo() { PL = { fontes: [], P: [] }; IDX = null; ESC = {}; IT = {}; await idbDel('planilha'); await idbDel('escolhas'); await idbDel('itens'); },
    _tokens: tokens
  };
})();
