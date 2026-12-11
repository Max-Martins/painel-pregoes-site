/* Painel de Pregões — app Android
   © 2026 Max Lânio Martins Marinho. Todos os direitos reservados.
   Uso licenciado aos assinantes, conforme os Termos de Licença de Uso. */
(function () {
'use strict';
const PLAYC = window.PP_CANAL === 'play';
const APP = { nome: 'Painel de Pregões', v: '1.8.1', build: '2026.12.11', ed: 'Android', titular: 'Max Lânio Martins Marinho', termosV: '1.6', termosData: '07/12/2026' };
const N = window.NATIVE, X = window.EXPORT, C = window.CLOUD, PR = window.PROD;
const NUVEM = !!(C && C.enabled);

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const brl = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const cmp = v => v >= 1e9 ? 'R$ ' + (v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' bi' : v >= 1e6 ? 'R$ ' + (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : v >= 1e3 ? 'R$ ' + (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil' : brl(v);
const dd = s => s ? new Date(s.length === 10 ? s + 'T12:00' : s) : null;
const fd = s => s ? dd(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '—';
const ft = s => s ? s.slice(11, 16) : '';
const fdt = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) + ' ' + s.slice(11, 16) : '';
const WK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const store = {
  get(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('op'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('op'), 2800); };
const SVG = (p, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  back: '<path d="m15 6-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', chev: '<path d="m9 6 6 6-6 6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  org: '<path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6"/>', pt: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  par: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  imp: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3"/>', exp: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
  cpy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
  bak: '<path d="M4 7h16v13H4zM9 3h6v4H9zM12 11v5m-2.5-2.5L12 16l2.5-2.5"/>', rst: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', link: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  shield: '<path d="M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
  cloud: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>', key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  out: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'
};

/* ---------- regras de negócio ---------- */
const STS = ['A analisar', 'Em análise', 'Participar', 'Proposta enviada', 'Aguardando sessão', 'Em disputa', 'Habilitação', 'Recurso', 'Homologado', 'Não participar', 'Suspenso', 'Revogado/Anulado'];
const stc = s => !s ? '' : ['Participar', 'Proposta enviada', 'Aguardando sessão', 'Em disputa', 'Habilitação'].includes(s) ? 's1' : s === 'Homologado' ? 's2' : ['Não participar', 'Revogado/Anulado'].includes(s) ? 's3' : ['Recurso', 'Suspenso'].includes(s) ? 's4' : '';
const SKIP = ['Não participar', 'Revogado/Anulado', 'Suspenso'];
/* todas as 27 UFs do Brasil — SP primeiro, depois em ordem alfabética */
const UFN = { SP: 'São Paulo', AC: 'Acre', AL: 'Alagoas', AM: 'Amazonas', AP: 'Amapá', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MG: 'Minas Gerais', MS: 'Mato Grosso do Sul', MT: 'Mato Grosso', PA: 'Pará', PB: 'Paraíba', PE: 'Pernambuco', PI: 'Piauí', PR: 'Paraná', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RO: 'Rondônia', RR: 'Roraima', RS: 'Rio Grande do Sul', SC: 'Santa Catarina', SE: 'Sergipe', TO: 'Tocantins' };
const UFS = Object.keys(UFN);
const META0 = { periodo: '30/11/2026 a 30/12/2026', gerado: '26/11/2026 14:21', origem: 'embutido' };

let saved = store.get('pp-data', null);
/* BASE = lista da captação (nuvem/planilha); D = o que o app mostra (BASE + oportunidades das palavras-chave) */
let BASE = saved && Array.isArray(saved.D) ? saved.D : (window.PREGOES_DATA || []);
let D = BASE;
let EMP = store.get('pp-emp', null), OP = store.get('pp-oport', null);
let meta = saved && saved.meta ? saved.meta : { ...META0 };
let ED = store.get('pp-ed', null) || store.get('pregoes-ed-local', {}) || {};
let FAV = store.get('pp-fav', {});
let CFG = Object.assign({ on: false, hrs: [24, 2], sts: ['Em análise', 'Participar', 'Proposta enviada', 'Aguardando sessão', 'Em disputa'], fav: true, exact: false, kwEquipe: false }, store.get('pp-cfg', {}));
const S = { view: 'painel', grp: (g => UFN[g] ? g : '')(store.get('pp-grp', '')), Q: { q: '', uf: '', mod: '', st: '', fav: false, past: false, sort: 'df', de: '', ate: '' }, det: null, dirty: false,
  P: { q: '', f: 'todos', k: null, lim: 60 }, pProg: '' };

const key = r => r.ctl || r.n + '|' + r.org;
const ed = r => Object.assign({ st: r.st || '', vn: r.vn || '', obs: r.obs || '' }, ED[key(r)] || {});
const isFav = r => !!FAV[key(r)];
const marc = r => { const e = ed(r); return e.st || e.vn || (e.obs || '').trim(); };
const saveEd = () => store.set('pp-ed', ED);
const now = () => new Date();
const startToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const past = r => r.df && dd(r.df) < now();
const msLeft = r => dd(r.df) - now();
const cdTxt = ms => {
  if (ms <= 0) return 'Encerrado';
  const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60;
  return d ? `${d}d ${h}h ${String(mm).padStart(2, '0')}min` : h ? `${h}h ${String(mm).padStart(2, '0')}min` : `${mm} min`;
};
const cdCls = ms => ms <= 0 ? 'p' : ms < 36e5 ? 'r' : ms < 864e5 ? 'w' : '';
const scope = () => D.filter(r => !S.grp || r.uf === S.grp);
const count = (a, f) => { const m = new Map; a.forEach(r => { const k = f(r) || '—'; m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
const bars = (rows, fmt = x => x) => { const mx = Math.max(...rows.map(r => r[1]), 1); return `<div class="rows">${rows.map(([k, v]) => `<div class="row"><span title="${esc(k)}">${esc(k)}</span><div class="br"><i style="width:${(v / mx * 100).toFixed(1)}%"></i></div><b>${esc(fmt(v))}</b></div>`).join('')}</div>`; };
const pill = r => { const e = ed(r); return (e.st ? `<span class="pill ${stc(e.st)}">${esc(e.st)}</span>` : '') + (e.vn ? `<span class="pill ${e.vn === 'Vencido' ? 'v' : 'nv'}">${esc(e.vn)}</span>` : ''); };
const seg = () => {
  const n = {}; D.forEach(r => { n[r.uf] = (n[r.uf] || 0) + 1; });
  return `<div class="seg ufs" role="tablist" aria-label="Filtrar por UF"><button data-grp="" class="${S.grp ? '' : 'on'}">Todas<i>${D.length}</i></button>${UFS.map(u => `<button data-grp="${u}" title="${UFN[u]}" class="${S.grp === u ? 'on' : ''}${n[u] ? '' : ' z'}">${u}${n[u] ? `<i>${n[u]}</i>` : ''}</button>`).join('')}</div>`;
};
const sig = () => `<div class="sig">© 2026 ${esc(APP.titular)} · <b>Max Marinho</b><br>${esc(APP.nome)} ${esc(APP.ed)} v${APP.v}</div>`;
const top = (t, sub, backTo) => `<div class="top">${backTo ? `<button class="back" data-go="${backTo}" aria-label="Voltar">${SVG(IC.back)}</button>` : ''}<h1>${t}${sub ? `<span class="sub">${sub}</span>` : ''}</h1></div>`;

const primeiroNome = () => { const n = NUVEM && C.user ? C.nome() : ''; const p = String(n || '').trim().split(/[\s._-]+/)[0] || ''; return p ? p.charAt(0).toUpperCase() + p.slice(1) : ''; };
const iniciais = () => { if (!(NUVEM && C.user && C.nome())) return '•'; const p = String(C.nome()).trim().split(/[\s._-]+/).filter(Boolean); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };

/* ---------- palavras-chave para pesquisa de oportunidades (v1.7) ---------- */
const kwList = () => (EMP && Array.isArray(EMP.palavras) ? EMP.palavras : []);
const kwKey = l => l.map(p => p.toLowerCase()).sort().join('|');
/** Monta a lista exibida: sem palavras-chave, a captação inteira; com palavras-chave, os processos da
    captação que contêm alguma delas (ou todos, se "incluir a captação da equipe" estiver ligado)
    somados aos editais encontrados no PNCP para essas palavras. */
/* período: datas no formato AAAA-MM-DD; vazio = sem limite */
const naPer = (r, de, ate) => { const d = (r.df || '').slice(0, 10); return (!de || d >= de) && (!ate || d <= ate); };
const perEmp = () => ({ de: (EMP && EMP.periodo_de) || '', ate: (EMP && EMP.periodo_ate) || '' });
const fdc = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const perTxt = (de, ate) => de && ate ? `${fdc(de)} a ${fdc(ate)}` : de ? `a partir de ${fdc(de)}` : ate ? `até ${fdc(ate)}` : '';
function compor() {
  compor0();
  const { de, ate } = perEmp();
  if (de || ate) D = D.filter(r => naPer(r, de, ate));
}
function compor0() {
  const kw = kwList();
  if (!kw.length) { D = BASE; return; }
  const nk = kw.map(k => norm(k.replace(/"/g, ''))), ks = new Set(kw.map(p => p.toLowerCase())), m = new Map();
  BASE.forEach(r => { if (CFG.kwEquipe || nk.some(k => norm(r.obj + ' ' + r.org + ' ' + r.tm).includes(k))) m.set(key(r), r); });
  ((OP && OP.R) || []).forEach(r => { if (!m.has(key(r)) && !past(r) && String(r.tm || '').split(', ').some(p => ks.has(p.toLowerCase()))) m.set(key(r), r); });
  D = [...m.values()];
}
const opVelho = () => { const kw = kwList(); return kw.length && (!OP || !OP.em || kwKey(OP.kw || []) !== kwKey(kw) || Date.now() - Date.parse(OP.em) > 6 * 36e5); };
let OPrun = null;
function opProgTxt() {
  if (S.opProg) return `Pesquisando no PNCP… ${S.opProg} palavras`;
  if (!OP || !OP.em) return kwList().length ? 'Ainda não pesquisado.' : '';
  const n = D.filter(r => r.fonte === 'palavras-chave').length;
  return `Última pesquisa: ${new Date(OP.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · ${n} oportunidade${n === 1 ? '' : 's'} em aberto${OP.erros && OP.erros.length ? ` · ${OP.erros.length} palavra${OP.erros.length === 1 ? '' : 's'} sem resposta do PNCP` : ''}`;
}
function atualizaProg() { const e = $('#opProg'); if (e) e.textContent = opProgTxt(); const b = $('#kwBusca'); if (b) b.disabled = !!S.opProg; }
async function pesquisarOport(silencioso) {
  const kw = kwList();
  if (!kw.length) { OP = null; store.del('pp-oport'); compor(); refresh(); return; }
  if (OPrun) return OPrun;
  if (navigator.onLine === false) { if (!silencioso) toast('Sem conexão com a internet'); return; }
  OPrun = (async () => {
    S.opProg = `0/${kw.length}`; atualizaProg();
    try {
      const r = await window.OPORT.pesquisar(kw, (a, b) => { S.opProg = `${a}/${b}`; atualizaProg(); });
      if (r.kw.length && r.erros.length === r.kw.length) throw new Error('o PNCP não respondeu. Tente de novo em instantes.');
      if (r.erros.length && OP && OP.R) { // mantém o resultado anterior das palavras que falharam
        const f = new Set(r.erros.map(x => x.toLowerCase())), tem = new Set(r.R.map(x => x.ctl));
        OP.R.filter(x => !tem.has(x.ctl) && String(x.tm || '').split(', ').some(p => f.has(p.toLowerCase()))).forEach(x => r.R.push(x));
      }
      OP = r;
      if (!store.set('pp-oport', OP)) store.set('pp-oport', { ...OP, R: OP.R.slice(0, 2500) });
      compor(); scheduleSoon();
      const n = D.filter(x => x.fonte === 'palavras-chave').length;
      toast(`${n} oportunidade${n === 1 ? '' : 's'} em aberto para suas palavras-chave`);
    } catch (e) { if (!silencioso) toast('Não foi possível pesquisar agora: ' + (e.message || e)); }
    finally { S.opProg = ''; OPrun = null; atualizaProg(); refresh(); }
  })();
  return OPrun;
}
let kwT = null;
function kwDefinir(lista) {
  const m = new Map(); lista.map(p => String(p).replace(/\s+/g, ' ').trim().slice(0, 120)).filter(Boolean).forEach(p => { if (!m.has(p.toLowerCase())) m.set(p.toLowerCase(), p); });
  EMP = { ...(EMP || {}), palavras: [...m.values()] }; store.set('pp-emp', EMP);
  compor(); render(true);
  clearTimeout(kwT);
  kwT = setTimeout(async () => {
    try { if (NUVEM && C.user) { const e = await C.empresa.salvar({ palavras: EMP.palavras }); EMP = { ...EMP, ...e }; store.set('pp-emp', EMP); } }
    catch (e) { toast('Palavras guardadas neste aparelho; não foi possível enviar à nuvem: ' + (e.message || e)); }
    pesquisarOport();
  }, 1200);
}
compor();
const fmtCnpj = v => { const d = String(v || '').replace(/\D/g, '').slice(0, 14); return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2'); };

/* próximo encerramento */
function nextOne() {
  const fut = D.filter(r => r.df && !SKIP.includes(ed(r).st) && dd(r.df) > now()).sort((a, b) => a.df.localeCompare(b.df));
  return { r: fut[0], fut };
}
function heroHTML() {
  const { r, fut } = nextOne();
  if (!r) return `<button class="hero" data-go="agenda"><small>Próximo encerramento</small><span class="cd">—</span><p>Nenhum encerramento futuro na lista. Importe uma planilha atualizada em Mais › Importar.</p></button>`;
  const ms = msLeft(r), t0 = startToday(), day = o => { const a = new Date(t0); a.setDate(a.getDate() + o); const b = new Date(a); b.setDate(b.getDate() + 1); return fut.filter(x => { const y = dd(x.df); return y >= a && y < b; }).length; };
  const h0 = day(0), h1 = day(1), n7 = fut.filter(x => msLeft(x) < 6048e5).length, same = fut.filter(x => x.df === r.df).length;
  const ct = [h0 ? `Hoje: ${h0}` : '', h1 ? `Amanhã: ${h1}` : '', same > 1 ? `${same} no mesmo horário` : '', `${n7} em 7 dias`].filter(Boolean).join(' · ');
  return `<button class="hero" data-k="${esc(key(r))}"><small>Próximo encerramento</small><span class="cd ${cdCls(ms)}" id="heroCd">${cdTxt(ms)}</span><p>${fd(r.df)} às ${ft(r.df)} · ${esc(r.n)} · ${esc(r.org)} (${esc(r.uf)})</p><em>${esc(ct)}</em></button>`;
}

/* ---------- telas ---------- */
function vPainel() {
  const a = scope(), fut = a.filter(r => !past(r)), tot = a.reduce((s, r) => s + (r.val || 0), 0), org = new Set(a.map(r => r.org)).size;
  const sem = a.filter(r => { const m = msLeft(r); return m > 0 && m <= 7 * 864e5; }).length, semst = a.filter(r => !ed(r).st).length, part = a.filter(r => stc(ed(r).st) === 's1').length, favs = a.filter(isFav).length;
  // dias: do primeiro ao último encerramento (máx. 62)
  const ds = a.map(r => r.df.slice(0, 10)).sort(), t0 = startToday();
  let days = [];
  if (ds.length) { const s0 = dd(ds[0]), s1 = dd(ds[ds.length - 1]); for (let d = new Date(s0); d <= s1 && days.length < 62; d.setDate(d.getDate() + 1)) days.push(new Date(d)); }
  const byDay = days.map(d => { const k = ymd(d); return a.filter(r => r.df.slice(0, 10) === k).length; });
  const mx = Math.max(...byDay, 1), pk = byDay.indexOf(mx);
  const topv = [...a].sort((x, y) => y.val - x.val).slice(0, 6);
  return `<div class="top"><div class="brand"><div class="logo">${SVG(IC.shield, 20)}</div><div><b>PREGÕES</b><h1>${primeiroNome() ? `Olá, ${esc(primeiroNome())}` : 'Olá'}</h1></div></div><div class="av">${esc(iniciais())}</div></div>
  ${seg()}${heroHTML()}
  <div class="kp">
   <div><small>Oportunidades</small><b>${a.length}</b><em>${fut.length} em aberto</em></div>
   <div><small>Valor estimado</small><b>${cmp(tot)}</b><em>soma bruta</em></div>
   <div class="urg"><small>Encerram em 7 dias</small><b>${sem}</b><em>a partir de agora</em></div>
   <div><small>Sem situação</small><b>${semst}</b><em>${part} em participação</em></div>
   <div><small>Órgãos</small><b>${org}</b><em>compradores</em></div>
   <div><small>Favoritos</small><b>${favs}</b><em>marcados com ★</em></div>
  </div>
  <div class="card"><h2>Encerramentos por dia<small>${days.length ? `pico ${days[pk].toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} · ${mx}` : ''}</small></h2>
   <div class="days">${byDay.map((n, i) => { const d = days[i]; return `<button data-day="${ymd(d)}" class="${ymd(d) === ymd(t0) ? 'today' : ''}" aria-label="${d.toLocaleDateString('pt-BR')}: ${n}"><em>${n || ''}</em><i class="${n ? '' : 'z'}" style="height:${(n / mx * 78).toFixed(1)}%"></i><span class="${d.getDay() === 1 ? 'wk' : ''}">${d.getDate()}</span></button>`; }).join('') || '<div class="empty">Sem dados</div>'}</div></div>
  <div class="card"><h2>Por UF</h2>${bars(count(a, r => r.uf))}</div>
  <div class="card"><h2>Por modalidade</h2>${bars(count(a, r => r.mod).slice(0, 6))}</div>
  <div class="card"><h2>Maiores valores<small>confira se é do segmento</small></h2><div class="list">${topv.map(r => `<button class="oc" data-k="${esc(key(r))}" style="width:100%;text-align:left"><h3>${esc(r.org)}</h3><p>${fd(r.df)} · ${esc(r.uf)} · ${esc(r.obj.slice(0, 70))}${r.obj.length > 70 ? '…' : ''}</p><b>${cmp(r.val)}</b></button>`).join('')}</div></div>
  ${sig()}`;
}

function filt() {
  const Q = S.Q, q = norm(Q.q);
  const r = scope().filter(r => (Q.past || !past(r)) && naPer(r, Q.de, Q.ate) && (!Q.uf || r.uf === Q.uf) && (!Q.mod || r.mod === Q.mod) && (!Q.fav || isFav(r)) &&
    (!Q.st || (Q.st === '—' ? !ed(r).st : ed(r).st === Q.st)) &&
    (!q || norm(r.n + ' ' + r.org + ' ' + r.obj + ' ' + r.mu + ' ' + r.tm + ' ' + r.pa + ' ' + ed(r).obs).includes(q)));
  return Q.sort === 'val' ? r.sort((a, b) => b.val - a.val) : Q.sort === 'org' ? r.sort((a, b) => a.org.localeCompare(b.org)) : r.sort((a, b) => a.df.localeCompare(b.df));
}
function card(r) {
  const d = dd(r.df), ms = msLeft(r), u = ms > 0 && ms < 3 * 864e5;
  return `<button class="pc" data-k="${esc(key(r))}"><div class="dtb${u ? ' u' : ''}${ms <= 0 ? ' p' : ''}"><small>${WK[d.getDay()]}</small><b>${String(d.getDate()).padStart(2, '0')}</b><small>${MES[d.getMonth()]}</small><time>${ft(r.df)}</time></div>
  <div><div class="h">${isFav(r) ? `<span class="fav">★</span>` : ''}<span>${esc(r.n)}</span><span>·</span><span>${esc(r.uf)}</span><span>·</span><span>${esc(r.mod.replace('Pregão - ', 'Pregão '))}</span></div>
  <div class="o">${esc(r.org)}</div><div class="ob">${esc(r.obj)}</div>
  <div class="ft">${pill(r)}<span class="v">${r.val ? cmp(r.val) : '—'}</span></div></div></button>`;
}
function chipsHTML() {
  const a = scope(), Q = S.Q;
  const sel = (id, label, opts, val) => `<label class="chip${val ? ' on' : ''}">${esc(val ? (opts.find(o => o[0] === val) || [0, val])[1] : label)} ▾<select id="${id}" aria-label="${label}"><option value="">${label}: todas</option>${opts.map(([v, t]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const ufs = [...new Set(a.map(r => r.uf))].sort().map(u => [u, u]), mods = [...new Set(a.map(r => r.mod))].sort().map(m => [m, m]);
  const sts = [['—', 'Sem situação'], ...STS.map(s => [s, s])];
  const sorts = [['df', 'Encerramento'], ['val', 'Maior valor'], ['org', 'Órgão A–Z']];
  const any = Q.uf || Q.mod || Q.st || Q.fav || Q.past || Q.q || Q.de || Q.ate;
  const pt = Q.de || Q.ate ? (Q.de && Q.ate ? `${fdc(Q.de).slice(0, 5)} a ${fdc(Q.ate).slice(0, 5)}` : perTxt(Q.de, Q.ate)) : 'Período';
  return `<button class="chip${Q.fav ? ' on' : ''}" data-act="fav">★ Favoritos</button>
   <button class="chip${Q.de || Q.ate ? ' on' : ''}" data-act="per" aria-label="Filtrar por período de encerramento">${SVG(IC.cal, 15)} ${esc(pt)} ▾</button>
   ${S.grp ? '' : sel('fuf', 'UF', ufs, Q.uf)}${sel('fmod', 'Modalidade', mods, Q.mod)}${sel('fst', 'Situação', sts, Q.st)}
   <label class="chip on">⇅ ${esc(sorts.find(s => s[0] === Q.sort)[1])}<select id="fsort" aria-label="Ordenar">${sorts.map(([v, t]) => `<option value="${v}"${v === Q.sort ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
   <button class="chip${Q.past ? ' on' : ''}" data-act="past">Encerrados</button>
   ${any ? '<button class="chip" data-act="clear">Limpar</button>' : ''}`;
}
function vProcessos() {
  const t = S.grp ? UFN[S.grp] : 'Processos';
  return `${top(t, 'toque num processo para ver detalhes e marcar a situação')}${seg()}
  <div class="srch">${SVG(IC.search, 18)}<input id="q" type="search" placeholder="Órgão, objeto, município, nº…" value="${esc(S.Q.q)}" autocomplete="off" enterkeyhint="search">${S.Q.q ? `<button data-act="qx" aria-label="Limpar busca">${SVG(IC.x, 18)}</button>` : ''}</div>
  <div class="chips" id="chips">${chipsHTML()}</div><div class="cnt" id="cnt"></div><div class="list" id="plist"></div>${sig()}`;
}
function renderList() {
  const f = filt(), tot = scope().length, el = $('#plist');
  if (!el) return;
  $('#cnt').textContent = `${f.length} de ${tot} processos${S.Q.past ? '' : ' em aberto'}${S.Q.de || S.Q.ate ? ' · encerramento ' + perTxt(S.Q.de, S.Q.ate) : ''}`;
  el.innerHTML = f.map(card).join('') || '<div class="empty">Nenhum processo com esses filtros.</div>';
  $('#chips').innerHTML = chipsHTML();
}

function vAgenda() {
  const all = [...scope()].sort((a, b) => a.df.localeCompare(b.df)), t0 = ymd(startToday());
  let a = all.filter(r => r.df.slice(0, 10) >= t0); const showPast = !a.length; if (showPast) a = all;
  const m = new Map; a.forEach(r => { const k = r.df.slice(0, 10); (m.get(k) || m.set(k, []).get(k)).push(r); });
  return `${top('Agenda', 'data e hora final para envio da proposta')}${seg()}
  <div class="strip">${[...m].map(([k, rs]) => { const d = dd(k); return `<button data-jump="${k}" class="${k === t0 ? 'today' : ''}"><small>${WK[d.getDay()]}</small><b>${d.getDate()}</b><i>${rs.length}</i></button>`; }).join('')}</div>
  ${showPast && a.length ? '<p class="cnt">Todos os encerramentos desta lista já passaram.</p>' : ''}
  <div class="ag">${[...m].map(([k, rs]) => { const d = dd(k); return `<section id="d${k}"><div class="dh"><h3>${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}</h3><small>${WK[d.getDay()]}${k === t0 ? ' · hoje' : ''} · ${rs.length} processo${rs.length > 1 ? 's' : ''}</small></div><ul>${rs.map(r => `<li data-k="${esc(key(r))}"><time>${ft(r.df)}</time><div><b>${isFav(r) ? '★ ' : ''}${esc(r.org)}</b> <span class="og" style="color:var(--dim);font-size:12px">· ${esc(r.uf)} · ${esc(r.n)}</span><p>${esc(r.obj)}</p>${pill(r)}</div></li>`).join('')}</ul></section>`; }).join('') || '<div class="empty">Nenhum processo.</div>'}</div>${sig()}`;
}

function vMais() {
  const it = (act, ic, t, s) => `<button data-act="${act}"><span class="mi">${SVG(IC[ic], 19)}</span><span class="mt2"><b>${t}</b><small>${s}</small></span><span class="chev">${SVG(IC.chev, 16)}</span></button>`;
  const nMarc = D.filter(marc).length;
  return `${top('Mais', `${D.length} processos · período ${esc(meta.periodo)}`)}
  ${NUVEM && C.user ? `<div class="lab">Sua empresa</div><div class="menu">
   ${it('v:empresa', 'search', 'Empresa e palavras-chave', kwList().length ? `${kwList().length} palavra${kwList().length === 1 ? '' : 's'}-chave · ${D.filter(r => r.fonte === 'palavras-chave').length} oportunidades do PNCP` : 'CNPJ, CNAE e palavras para pesquisar oportunidades')}</div>` : ''}
  <div class="lab">Análises</div><div class="menu">
   ${it('v:orgaos', 'org', 'Órgãos compradores', 'quem compra mais no período')}
   ${it('v:portais', 'pt', 'Portais e modo de disputa', 'onde acontece cada certame')}
   ${it('v:parametros', 'par', 'Parâmetros da captação', 'como a lista foi gerada')}</div>
  <div class="lab">Dados</div><div class="menu">
   ${it('import', 'imp', 'Importar planilha', 'RELATORIO_PREGOES_…xlsx (aba “Detalhes”)')}
   ${it('export', 'exp', 'Exportar relatório', 'PDF, Excel, Word, CSV ou HTML')}
   ${it('copy', 'cpy', 'Copiar tabela', 'para colar no Excel')}
   ${it('backup', 'bak', 'Backup das marcações', `${nMarc} processo${nMarc === 1 ? '' : 's'} com situação ou observação`)}
   ${it('restore', 'rst', 'Restaurar backup', 'arquivo .json gerado pelo app ou pelo painel')}
   ${!NUVEM && meta.origem === 'importado' ? it('reset', 'rst', 'Voltar aos dados originais', 'descarta a planilha importada') : ''}</div>
  ${NUVEM && C.user ? `<div class="lab">Conta e nuvem</div><div class="menu">
   ${it('csync', 'cloud', 'Sincronizar agora', `<span id="cloudSt">${esc(C.statusTxt())}</span>`)}
   ${C.perfil && C.perfil.valido_ate ? it('crenew', 'tag', 'Assinatura', `válida até ${esc(new Date(C.perfil.valido_ate).toLocaleDateString('pt-BR'))} · ${PLAYC ? 'planos e pagamento' : 'planos, pagamento e chave'}`) : ''}
   ${it('cnome', 'users', 'Seu nome', `${esc(C.nome() || '—')} · aparece em “Olá” no Painel`)}
   ${it('cpass', 'key', 'Alterar senha', `${esc(C.email)}${C.isAdmin() ? ' · administrador' : ''}`)}
   ${it('cout', 'out', 'Sair da conta', 'as marcações continuam salvas na nuvem')}
   ${C.isAdmin() ? '' : it('cdel', 'x', 'Excluir conta', 'apaga sua conta e seus dados da nuvem')}</div>
  ${C.isAdmin() ? `<div class="lab">Administração</div><div class="menu">
   ${it('v:admin', 'users', 'Usuários e chaves de registro', 'gerar chaves, renovar, bloquear e montar a equipe')}</div>` : ''}` : ''}
  <div class="lab">App</div><div class="menu">
   ${it('v:lembretes', 'bell', 'Lembretes de prazo', CFG.on ? `ativos · ${CFG.hrs.map(h => h + 'h').join(', ')} antes` : 'desativados')}
   ${it('v:sobre', 'info', 'Sobre e termos de uso', `versão ${APP.v} · ${APP.ed}`)}</div>${sig()}`;
}

function vEmpresa() {
  if (!(NUVEM && C.user)) return `${top('Empresa', 'CNPJ, CNAE e palavras-chave', 'mais')}<div class="empty">Entre na sua conta para cadastrar a empresa e as palavras-chave.</div>${sig()}`;
  const e = EMP || {}, kw = kwList(), por = (OP && OP.por) || {}, sec = Array.isArray(e.cnaes) ? e.cnaes : [];
  const cnt = p => { const k = Object.keys(por).find(x => x.toLowerCase() === p.toLowerCase()); return k != null ? por[k] : null; };
  return `${top('Empresa', 'dados da empresa e pesquisa de oportunidades', 'mais')}
  <div class="lab">Dados da empresa</div>
  <div class="card">
   <label class="lf"><span>CNPJ</span><div class="lfr"><input id="eCnpj" type="text" inputmode="numeric" autocomplete="off" placeholder="00.000.000/0000-00" value="${esc(fmtCnpj(e.cnpj || ''))}"><button class="btn" data-act="ecnpj">Consultar</button></div></label>
   ${e.razao ? `<dl class="par emp"><dt>Razão social</dt><dd>${esc(e.razao)}${e.fantasia ? ` <span class="og">· ${esc(e.fantasia)}</span>` : ''}</dd><dt>Situação na Receita</dt><dd>${esc(e.situacao || '—')}${e.municipio ? ` · ${esc(e.municipio)}/${esc(e.uf || '')}` : ''}</dd></dl>` : ''}
   <label class="lf mt"><span>CNAE principal</span><input id="eCnae" type="text" inputmode="numeric" autocomplete="off" placeholder="0000-0/00" value="${esc(e.cnae || '')}"></label>
   <p class="cnt" id="eCnaeD" style="margin-top:-6px">${e.cnae_desc ? esc(e.cnae_desc) : 'Não sabe o CNAE? Informe o CNPJ e toque em Consultar: o app busca os dados na Receita Federal.'}</p>
   ${sec.length ? `<details class="cnaes"><summary class="cnt">${sec.length} CNAE${sec.length === 1 ? '' : 's'} secundário${sec.length === 1 ? '' : 's'}</summary><ul>${sec.map(c => `<li><b>${esc(c.codigo)}</b> ${esc(c.descricao)}</li>`).join('')}</ul></details>` : ''}
   <button class="btn pri full mt" data-act="esave">Salvar dados da empresa</button><p class="msg" id="eMsg" role="status"></p>
  </div>
  <div class="lab lab-kw">Palavras-chave para pesquisa de oportunidades</div>
  <div class="card">
   <div class="kwin"><input id="kwIn" type="text" autocomplete="off" enterkeyhint="done" placeholder="Ex.: reagente, kit elisa, lâmina"><button class="btn" data-act="kwadd" aria-label="Adicionar palavra-chave">Adicionar</button></div>
   <div class="kws">${kw.map((p, i) => { const n = cnt(p); return `<span class="kw">${esc(p)}${n != null ? `<i>${n}</i>` : ''}<button data-kwdel="${i}" aria-label="Remover ${esc(p)}">${SVG(IC.x, 14)}</button></span>`; }).join('') || '<p class="cnt" style="margin:4px 2px 0">Nenhuma palavra ainda. Use os termos que aparecem nos editais do seu ramo.</p>'}</div>
   <p class="cnt" style="margin:12px 2px 0">${kw.length ? `${kw.length} palavra${kw.length === 1 ? '' : 's'} · ` : ''}sem limite de palavras. Separe várias por vírgula; use aspas para a expressão exata, como "kit elisa".</p>
   <div class="kwact"><button class="btn sm" data-act="kwimp">${SVG(IC.imp, 16)} Importar lista</button><button class="btn sm" data-act="kwexp"${kw.length ? '' : ' disabled'}>${SVG(IC.exp, 16)} Exportar lista</button>${kw.length > 1 ? '<button class="lnk" data-act="kwclr">Limpar todas</button>' : ''}</div>
   <div class="perf"><span class="perl">${SVG(IC.cal, 16)} Período de encerramento</span>
    <div class="per2"><label><small>De</small><input type="date" id="pDe" value="${esc(perEmp().de)}"></label><label><small>Até</small><input type="date" id="pAte" value="${esc(perEmp().ate)}"></label></div>
    <p class="cnt" style="margin:6px 2px 0">${perEmp().de || perEmp().ate ? `Mostrando processos e oportunidades com encerramento ${esc(perTxt(perEmp().de, perEmp().ate))}. <button class="lnk" data-act="pclr">Limpar período</button>` : 'Opcional. Vale para a captação e para as oportunidades encontradas.'}</p></div>
   ${BASE.length ? `<label class="sw mt"><div><b>Incluir toda a captação da equipe</b><small>desligado: mostra só os processos que contêm suas palavras</small></div><input type="checkbox" class="tg" id="kwEq" ${CFG.kwEquipe ? 'checked' : ''}></label>` : ''}
   <button class="btn pri full mt" id="kwBusca" data-act="kwbusca"${S.opProg || !kw.length ? ' disabled' : ''}>Pesquisar oportunidades agora</button>
   <p class="msg" id="opProg" role="status">${esc(opProgTxt())}</p>
  </div>
  <p class="cnt" style="margin-top:12px">Fonte: busca oficial do PNCP, só editais com recebimento de propostas aberto. A pesquisa se repete sozinha a cada 6 horas com o app aberto. Os editais encontrados aparecem no Painel, em Processos e na Agenda, com lembretes e marcações como os demais.</p>${sig()}`;
}
async function consultarCnpj() {
  const c = $('#eCnpj').value.replace(/\D/g, ''), m = $('#eMsg');
  if (c.length !== 14) { m.textContent = 'Informe os 14 dígitos do CNPJ.'; return; }
  m.textContent = 'Consultando a Receita Federal…';
  try {
    const j = await C.empresa.cnpj(c);
    const pat = { cnpj: j.cnpj, razao: j.razao, fantasia: j.fantasia, uf: j.uf, municipio: j.municipio, situacao: j.situacao, cnae: j.cnae, cnae_desc: j.cnae_desc, cnaes: j.cnaes || [] };
    EMP = { ...(EMP || {}), ...pat, palavras: kwList() }; store.set('pp-emp', EMP);
    try { const e = await C.empresa.salvar(pat); EMP = { ...EMP, ...e }; store.set('pp-emp', EMP); } catch (e) { toast('Dados guardados neste aparelho; não foi possível enviar à nuvem'); }
    render(true); const mm = $('#eMsg'); if (mm) mm.textContent = `Dados da Receita Federal carregados (${j.fonte.replace(/^Receita Federal \(dados abertos\) via /, 'via ')}).`;
  } catch (e) { m.textContent = e.message || String(e); }
}
async function salvarEmpresa() {
  const m = $('#eMsg'), c = $('#eCnpj').value.replace(/\D/g, ''), cn = $('#eCnae').value.trim();
  if (c && c.length !== 14) { m.textContent = 'O CNPJ precisa ter 14 dígitos.'; return; }
  if (cn && !/^\d{4}-?\d\/?\d{2}$/.test(cn)) { m.textContent = 'CNAE no formato 0000-0/00.'; return; }
  const d = cn.replace(/\D/g, ''), cnae = d ? `${d.slice(0, 4)}-${d[4]}/${d.slice(5)}` : '';
  const pat = { cnpj: c, cnae };
  if (!EMP || EMP.cnpj !== c) Object.assign(pat, { razao: '', fantasia: '', uf: '', municipio: '', situacao: '', cnaes: [] });
  if (!EMP || EMP.cnae !== cnae) pat.cnae_desc = '';
  m.textContent = 'Salvando…';
  EMP = { ...(EMP || {}), ...pat, palavras: kwList() }; store.set('pp-emp', EMP);
  try { const e = await C.empresa.salvar(pat); EMP = { ...EMP, ...e }; store.set('pp-emp', EMP); render(true); const mm = $('#eMsg'); if (mm) mm.textContent = 'Dados da empresa salvos.'; }
  catch (e) { m.textContent = 'Guardado neste aparelho; não foi possível enviar à nuvem: ' + (e.message || e); }
}
function kwAdicionar() {
  const i = $('#kwIn'), txt = i.value;
  const novas = (txt.match(/"[^"]+"|[^,;\n]+/g) || []).map(x => x.trim()).filter(Boolean);
  if (!novas.length) { i.focus(); return; }
  const antes = kwList().length;
  kwDefinir([...kwList(), ...novas]);
  const n = kwList().length - antes;
  toast(n ? `${n} palavra${n === 1 ? '' : 's'}-chave adicionada${n === 1 ? '' : 's'}` : 'Essa palavra já está na lista');
  setTimeout(() => { const x = $('#kwIn'); if (x) x.focus(); }, 60);
}

/* ---------- Produtos × NOSSA PLANILHA ---------- */
let PLc = { fontes: [], P: [] };
const MC = new Map();                       // memo das correspondências por item
const brl2 = v => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: v && v < 1 ? 4 : 2 });
const nfmt = v => (v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const pct = v => (v > 0 ? '+' : '') + v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
/* diferença grande quase sempre é unidade diferente (caixa × unidade): avisa em vez de comemorar */
const difTag = (df, sufixo) => df == null ? '' : Math.abs(df) > 70 ? `<em class="wr" title="Diferença de ${pct(df)}">confira a unidade · ${pct(df)}</em>` : `<em class="${df <= 0 ? 'ok' : 'wr'}">${pct(df)}${sufixo || ''}</em>`;
const NV = { alta: 'Correspondência alta', media: 'Correspondência provável', manual: 'Escolhida por você' };
function prodProcs() {
  const Q = S.Q;
  return scope().filter(r => !past(r) && naPer(r, Q.de, Q.ate) && PR.temCtl(r.ctl) && (!S.P.k || key(r) === S.P.k)).sort((a, b) => a.df.localeCompare(b.df));
}
function corr(r, it) { const k = r.ctl + '#' + it.n; if (!MC.has(k)) MC.set(k, PR.correspondencia(k, it.d)); return MC.get(k); }
function prodLinhas(procs) {
  const out = [];
  procs.forEach(r => { const it = PR.itensCache(r.ctl); if (it) it.forEach(i => out.push({ r, i, m: corr(r, i) })); });
  return out;
}
function vProdutos() {
  const procs = prodProcs(), sem = procs.filter(r => !PR.itensCache(r.ctl)), L = prodLinhas(procs), temPl = PLc.P.length > 0;
  const com = L.filter(x => x.m.p), q = norm(S.P.q);
  let V2 = S.P.f === 'com' ? com : S.P.f === 'sem' ? L.filter(x => !x.m.p) : L;
  if (q) V2 = V2.filter(x => norm(x.i.d + ' ' + x.r.org + ' ' + x.r.n + ' ' + (x.m.p ? x.m.p.c + ' ' + x.m.p.d : '')).includes(q));
  const vis = V2.slice(0, S.P.lim), grupos = [];
  vis.forEach(x => { const g = grupos[grupos.length - 1]; if (g && g.r === x.r) g.l.push(x); else grupos.push({ r: x.r, l: [x] }); });
  const somaCom = com.reduce((a, x) => a + (x.i.t || x.i.v * x.i.q || 0), 0);
  const pl = temPl ? `<div class="card plc"><div class="plh"><h2>NOSSA PLANILHA<small>${nfmt(PLc.P.length)} produto${PLc.P.length === 1 ? '' : 's'}</small></h2></div>
    <ul class="plf">${PLc.fontes.map(f => `<li><span>${SVG(IC.exp, 16)}</span><div><b>${esc(f.nome)}</b><small>${nfmt(f.n)} produtos · importada em ${new Date(f.em).toLocaleDateString('pt-BR')}</small></div><button class="ib" data-act="plrm" data-id="${esc(f.id)}" aria-label="Remover ${esc(f.nome)}">${SVG(IC.x, 16)}</button></li>`).join('')}</ul>
    <div class="plb"><button class="btn sm" data-act="plimp">${SVG(IC.imp, 16)} Adicionar arquivo</button><button class="btn sm" data-act="pexp"${L.length ? '' : ' disabled'}>${SVG(IC.exp, 16)} Exportar Excel</button></div></div>`
    : `<div class="card plc vazio"><h2>NOSSA PLANILHA</h2><p>Importe a planilha com os seus produtos, com código, descrição e valor. O app encontra cada produto nos itens dos editais e mostra o seu código e o seu preço ao lado do valor estimado pelo órgão.</p><button class="btn pri full" data-act="plimp">${SVG(IC.imp, 18)} Importar NOSSA PLANILHA</button><p class="cnt" style="margin:10px 2px 0">Excel (.xlsx, .xls) ou CSV. As colunas são reconhecidas pelo cabeçalho e você confere antes de importar.</p></div>`;
  const kp = `<div class="kp kpp"><div><small>Itens nos editais</small><b>${nfmt(L.length)}</b><em>${nfmt(procs.length - sem.length)} de ${nfmt(procs.length)} processos</em></div><div class="${temPl ? 'okk' : ''}"><small>Com correspondência</small><b>${temPl ? nfmt(com.length) : '—'}</b><em>${temPl && L.length ? `${Math.round(com.length / L.length * 100)}% · ${cmp(somaCom)}` : 'importe a NOSSA PLANILHA'}</em></div></div>`;
  const prog = S.pProg ? `<p class="msg" id="pProg">Carregando itens do PNCP… ${esc(S.pProg)}</p>` : sem.length ? `<button class="btn full" data-act="pload" style="margin-bottom:12px">${SVG(IC.imp, 16)} Carregar itens de ${nfmt(sem.length)} processo${sem.length === 1 ? '' : 's'}</button>` : '';
  const kf = S.P.k ? D.find(r => key(r) === S.P.k) : null;
  const ch = `<div class="chips">${kf ? `<button class="chip on" data-act="pk">${esc(kf.n)} · ${esc(kf.org.slice(0, 22))} ×</button>` : ''}
    ${[['todos', 'Todos', L.length], ['com', 'Com correspondência', com.length], ['sem', 'Sem correspondência', L.length - com.length]].map(([v, t, n]) => `<button class="chip${S.P.f === v ? ' on' : ''}" data-act="pf" data-v="${v}">${t}<i class="ci">${nfmt(n)}</i></button>`).join('')}
    <button class="chip${S.Q.de || S.Q.ate ? ' on' : ''}" data-act="per">${SVG(IC.cal, 15)} ${esc(S.Q.de || S.Q.ate ? perTxt(S.Q.de, S.Q.ate) : 'Período')} ▾</button></div>`;
  const item = x => {
    const { i, m } = x, est = i.sig ? 'sigiloso' : i.v ? brl2(i.v) + ' un.' : '—';
    let mm = '';
    if (m.p) {
      const df = i.v && m.p.v ? (m.p.v - i.v) / i.v * 100 : null;
      mm = `<div class="im ${m.nv}"><div class="imt"><b>${esc(m.p.c || 's/ código')}</b><span>${esc(NV[m.nv])}</span></div><p>${esc(m.p.d)}</p><div class="imv"><span>Nosso valor <b>${m.p.v ? brl2(m.p.v) : '—'}</b>${m.p.u ? ' / ' + esc(m.p.u) : ''}</span>${difTag(df, ' vs. estimado')}</div></div>`;
    } else if (temPl) mm = `<div class="im z">${m.nenhum ? 'Marcado como sem correspondência' : 'Sem correspondência na NOSSA PLANILHA'}</div>`;
    return `<button class="it" data-item="${esc(x.r.ctl + '#' + i.n)}"><div class="ih"><span class="inr">Item ${i.n}</span><span>${nfmt(i.q)} ${esc(i.u)}</span><span class="iv">${est}</span></div><p class="idd">${esc(i.d)}</p>${mm}</button>`;
  };
  const lista = grupos.map(g => { const d = dd(g.r.df), n = (PR.itensCache(g.r.ctl) || []).length; return `<section class="pg"><button class="ph" data-k="${esc(key(g.r))}"><div class="dtb sm"><b>${String(d.getDate()).padStart(2, '0')}</b><small>${MES[d.getMonth()]}</small></div><div><b>${esc(g.r.org)}</b><small>${esc(g.r.n)} · ${esc(g.r.uf)} · ${fd(g.r.df)} às ${ft(g.r.df)} · ${n} ite${n === 1 ? 'm' : 'ns'}</small></div></button>${g.l.map(item).join('')}</section>`; }).join('');
  const vazio = !procs.length ? 'Nenhum processo em aberto com nº de controle do PNCP neste filtro.' : !L.length && !S.pProg ? (sem.length ? 'Toque em “Carregar itens” para buscar os itens dos editais no PNCP.' : 'Os editais deste filtro não têm itens publicados no PNCP.') : !V2.length ? 'Nenhum item com esses filtros.' : '';
  return `${top('Produtos', 'itens dos editais cruzados com a NOSSA PLANILHA')}${seg()}${pl}${kp}${prog}
  <div class="srch">${SVG(IC.search, 18)}<input id="pq" type="search" placeholder="Item, código, órgão…" value="${esc(S.P.q)}" autocomplete="off" enterkeyhint="search">${S.P.q ? `<button data-act="pqx" aria-label="Limpar busca">${SVG(IC.x, 18)}</button>` : ''}</div>${ch}
  <div class="plist">${lista || (vazio ? `<div class="empty">${vazio}</div>` : '')}</div>
  ${V2.length > vis.length ? `<button class="btn full" data-act="pmais" style="margin-top:12px">Mostrar mais ${nfmt(Math.min(60, V2.length - vis.length))} de ${nfmt(V2.length - vis.length)} itens</button>` : ''}
  <p class="cnt" style="margin-top:14px">Itens publicados pelos órgãos no PNCP. O cruzamento compara as descrições e as medidas (ml, mm, testes…). Toque num item para conferir ou escolher outro produto. A NOSSA PLANILHA fica guardada neste aparelho.</p>${sig()}`;
}
let pRun = null;
async function carregarItens(silencioso) {
  if (pRun) return pRun;
  const ctls = prodProcs().filter(r => !PR.itensCache(r.ctl)).map(r => r.ctl);
  if (!ctls.length) return;
  if (navigator.onLine === false) { if (!silencioso) toast('Sem conexão com a internet'); return; }
  pRun = (async () => {
    S.pProg = `0/${ctls.length}`; if (S.view === 'produtos') render(true);
    let ultimo = 0;
    try {
      const r = await PR.carregarVarios(ctls, (a, b) => { S.pProg = `${a}/${b}`; const e = $('#pProg'); if (e) e.textContent = `Carregando itens do PNCP… ${S.pProg}`; if (Date.now() - ultimo > 2500 && S.view === 'produtos') { ultimo = Date.now(); const y = window.scrollY; S.pProg = `${a}/${b}`; render(true); window.scrollTo(0, y); } });
      if (r.erros && !silencioso) toast(`${r.erros} processo${r.erros === 1 ? '' : 's'} sem resposta do PNCP; tente de novo depois`);
    } finally { S.pProg = ''; pRun = null; if (S.view === 'produtos') render(true); }
  })();
  return pRun;
}
function achaItem(k) { const [ctl, n] = [k.slice(0, k.lastIndexOf('#')), +k.slice(k.lastIndexOf('#') + 1)]; const r = D.find(x => x.ctl === ctl); const it = (PR.itensCache(ctl) || []).find(x => x.n === n); return { r, it, k }; }
function openItem(k, q) {
  const { r, it } = achaItem(k); if (!r || !it) return;
  const m = corr(r, it), cands = PLc.P.length ? PR.candidatos(q || it.d, q ? 8 : 5) : [];
  const row = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : '';
  const opt = c => { const p = PLc.P[c.i], on = m.p && m.i === c.i, df = it.v && p.v ? (p.v - it.v) / it.v * 100 : null; return `<button class="cand${on ? ' on' : ''}" data-pick="${c.i}"><div class="imt"><b>${esc(p.c || 's/ código')}</b><span>${Math.round(c.s * 100)}%</span></div><p>${esc(p.d)}</p><div class="imv"><span>${p.v ? brl2(p.v) : '—'}${p.u ? ' · ' + esc(p.u) : ''}${p.m ? ' · ' + esc(p.m) : ''}</span>${difTag(df)}</div></button>`; };
  $('#itPn').innerHTML = `<div class="grab"><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button><span class="sp"></span><button class="ib" data-k="${esc(key(r))}" aria-label="Abrir o processo">${SVG(IC.link)}</button></div>
  <span class="pill">Item ${it.n} · ${esc(r.n)} · ${esc(r.uf)}</span><h2 style="font-size:18px;margin-top:10px">${esc(it.d)}</h2><div class="og">${esc(r.org)}</div>
  ${it.info ? `<p class="obj" style="font-size:13.5px">${esc(it.info)}</p>` : ''}
  <div class="sect"><dl class="kv">${row('Quantidade', nfmt(it.q) + ' ' + it.u)}${row('Valor unitário estimado', it.sig ? 'sigiloso' : it.v ? brl2(it.v) : '')}${row('Valor total estimado', it.sig ? '' : it.t ? brl2(it.t) : '')}${row('Benefício ME/EPP', it.me)}${row('Situação do item', it.st)}</dl></div>
  <div class="sect"><h3>Correspondência na NOSSA PLANILHA${m.manual ? ' <span class="saved on">sua escolha</span>' : ''}</h3>
  ${PLc.P.length ? `<div class="srch" style="margin:4px 0 10px">${SVG(IC.search, 18)}<input id="itQ" type="search" placeholder="Procurar outro produto da planilha" value="${esc(q || '')}" autocomplete="off" enterkeyhint="search"></div>
  <div class="cands">${cands.map(opt).join('') || '<p class="cnt">Nenhum produto parecido na planilha.</p>'}</div>
  <div class="kwact" style="margin-top:10px"><button class="btn sm${m.nenhum ? ' on' : ''}" data-pick="-1">Nenhum destes</button>${m.manual ? '<button class="lnk" data-pick="">Voltar ao automático</button>' : ''}</div>` : `<p class="cnt">Importe a NOSSA PLANILHA na aba Produtos para ver os seus produtos aqui.</p>`}</div>`;
  S.itK = k; if (!$('#its').classList.contains('op')) { $('#its').classList.add('op'); $('#itPn').scrollTop = 0; history.pushState({ v: S.view, sheet: 'its' }, '', location.hash); }
}
async function exportarCruzamento() {
  const L = prodLinhas(prodProcs()); if (!L.length) { toast('Carregue os itens antes de exportar'); return; }
  const cols = ['Encerramento', 'Processo', 'Órgão', 'UF', 'Município', 'Item', 'Descrição do item', 'Quantidade', 'Unidade', 'Valor unit. estimado (R$)', 'Valor total estimado (R$)', 'Nosso código', 'Nosso produto', 'Nosso valor (R$)', 'Diferença vs. estimado (%)', 'Correspondência', 'Arquivo da planilha', 'Link PNCP'];
  const fonte = id => (PLc.fontes.find(f => f.id === id) || {}).nome || '';
  const rows = L.map(({ r, i, m }) => { const df = m.p && i.v && m.p.v ? +(((m.p.v - i.v) / i.v) * 100).toFixed(1) : ''; return [fdt(r.df), r.n, r.org, r.uf, r.mu, i.n, i.d, i.q, i.u, i.sig ? 'sigiloso' : +(+i.v).toFixed(4), i.sig ? '' : +(+i.t).toFixed(2), m.p ? m.p.c : '', m.p ? m.p.d : '', m.p ? m.p.v : '', df, m.p ? NV[m.nv] : m.nenhum ? 'Marcado como sem correspondência' : '—', m.p ? fonte(m.p.f) : '', r.lp]; });
  try {
    const info = `${L.length} itens de ${new Set(L.map(x => x.r.ctl)).size} processos · ${L.filter(x => x.m.p).length} com correspondência · emitido em ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${S.Q.de || S.Q.ate ? ' · encerramento ' + perTxt(S.Q.de, S.Q.ate) : ''}`;
    const blob = await X.tabela('Cruzamento — itens dos editais × NOSSA PLANILHA', info, cols, rows, [16, 16, 34, 5, 18, 6, 60, 10, 10, 14, 14, 14, 50, 13, 12, 24, 22, 40], 'Cruzamento');
    const r = await N.saveShare(`Cruzamento_Itens_NOSSA_PLANILHA_${stamp()}.xlsx`, blob, 'Cruzamento com a NOSSA PLANILHA');
    toast(r === 'cancelled' ? 'Envio cancelado. O arquivo foi gerado.' : r === 'shared' ? 'Planilha do cruzamento gerada' : 'Planilha salva em Downloads');
  } catch (e) { toast('Não foi possível gerar a planilha: ' + (e.message || e)); }
}
/* conferência das colunas antes de importar a NOSSA PLANILHA */
let PLimp = null;
function openPlMap() {
  const A = PLimp.abas[PLimp.a], mp = PLimp.map, lin = PR.linhasDe(A, mp);
  const sel = (k, t, obg) => `<label class="plsel"><span>${t}${obg ? ' *' : ''}</span><select data-plk="${k}"><option value="">${obg ? 'escolha a coluna' : '— não usar —'}</option>${A.cols.map((c, j) => `<option value="${j}"${mp[k] === j ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`;
  $('#plPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Conferir NOSSA PLANILHA</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 12px">${esc(PLimp.nome)}${PLimp.abas.length > 1 ? '' : ' · aba ' + esc(A.nome)}</p>
  ${PLimp.abas.length > 1 ? `<label class="plsel"><span>Aba</span><select id="plAba">${PLimp.abas.map((x, j) => `<option value="${j}"${j === PLimp.a ? ' selected' : ''}>${esc(x.nome)} (${x.rows.length - x.hi - 1} linhas)</option>`).join('')}</select></label>` : ''}
  <div class="plg">${sel('d', 'Descrição do produto', 1)}${sel('c', 'Código')}${sel('v', 'Valor unitário')}${sel('u', 'Unidade')}${sel('m', 'Marca')}</div>
  <div class="plpre">${lin.slice(0, 3).map(l => `<div><b>${esc(l.c || '—')}</b><span>${esc(l.d)}</span><em>${l.v ? brl2(l.v) : '—'}</em></div>`).join('') || '<p class="cnt">Escolha a coluna da descrição para ver os produtos.</p>'}</div>
  <button class="btn pri full" data-act="plok"${lin.length ? '' : ' disabled'} style="margin-top:14px">Importar ${nfmt(lin.length)} produto${lin.length === 1 ? '' : 's'}</button>
  <p class="cnt" style="margin-top:10px">${PLc.fontes.some(f => f.nome === PLimp.nome) ? 'Já existe um arquivo com esse nome: ele será substituído.' : 'O arquivo é somado aos que já estão na NOSSA PLANILHA.'}</p>`;
  if (!$('#plS').classList.contains('op')) { $('#plS').classList.add('op'); history.pushState({ v: S.view, sheet: 'plS' }, '', location.hash); }
}
async function plArquivo(f) {
  try { toast('Lendo a planilha…'); PLimp = await PR.lerArquivo(f); }
  catch (e) { toast('Não foi possível ler o arquivo: ' + (e.message || e)); return; }
  if (!PLimp.abas.length) { toast('A planilha está vazia'); return; }
  PLimp.a = 0; PLimp.map = { ...PLimp.abas[0].map }; openPlMap();
}
/* período (folha) para Processos e Produtos */
function openPer() {
  const Q = S.Q, t0 = startToday(), dt = o => { const d = new Date(t0); d.setDate(d.getDate() + o); return ymd(d); };
  const mes = (o) => { const a = new Date(t0.getFullYear(), t0.getMonth() + o, 1), b = new Date(t0.getFullYear(), t0.getMonth() + o + 1, 0); return [ymd(a), ymd(b)]; };
  const pre = [['Hoje', dt(0), dt(0)], ['Próximos 7 dias', dt(0), dt(7)], ['Próximos 30 dias', dt(0), dt(30)], ['Este mês', ...mes(0)], ['Mês que vem', ...mes(1)]];
  $('#perPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Período de encerramento</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 14px">Data final para envio da proposta. Vale para Processos e Produtos.</p>
  <div class="chips wrap">${pre.map(([t, a, b]) => `<button class="chip${Q.de === a && Q.ate === b ? ' on' : ''}" data-pre="${a}|${b}">${t}</button>`).join('')}</div>
  <div class="per2"><label><small>De</small><input type="date" id="qDe" value="${esc(Q.de)}"></label><label><small>Até</small><input type="date" id="qAte" value="${esc(Q.ate)}"></label></div>
  <p class="msg" id="perMsg" role="status"></p>
  <div class="lk" style="margin-top:6px"><button class="btn pri" data-act="perok">Aplicar período</button><button class="btn" data-act="perclr">Limpar</button></div>`;
  $('#perS').classList.add('op'); history.pushState({ v: S.view, sheet: 'perS' }, '', location.hash);
}
function aplicaPer(de, ate) {
  if (de && ate && de > ate) { const m = $('#perMsg'); if (m) m.textContent = 'A data inicial precisa ser anterior à final.'; return false; }
  S.Q.de = de || ''; S.Q.ate = ate || ''; S.P.lim = 60; closeSheets();
  if (S.view === 'processos') renderList(); else render(true);
  if (S.view === 'produtos') carregarItens(true);
  return true;
}
/* importação/exportação da lista de palavras-chave */
async function kwImportar(f) {
  let lista = [];
  try {
    if (/\.(xlsx|xls|ods)$/i.test(f.name)) {
      const wb = await X.readXlsx(f), XL = window.XLSX;
      wb.SheetNames.forEach(n => {
        const rows = XL.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' });
        let col = 0, ini = 0; const h = rows[0] || [], hj = h.findIndex(c => /palavra|termo|filtro|chave|keyword/i.test(String(c)));
        if (hj >= 0) { col = hj; ini = 1; }
        rows.slice(ini).forEach(r => { const v = String(r[col] ?? '').trim(); if (v) lista.push(v); });
      });
    } else {
      const t = (await f.text()).replace(/^﻿/, '');
      lista = (t.match(/"[^"\r\n]+"|[^,;\t\r\n]+/g) || []).map(x => x.trim()).filter(x => x && !/^(palavras?(-| )chaves?|termos?|filtros?)$/i.test(x));
    }
  } catch (e) { toast('Não foi possível ler o arquivo: ' + (e.message || e)); return; }
  if (!lista.length) { toast('Nenhuma palavra encontrada no arquivo'); return; }
  const antes = kwList().length; kwDefinir([...kwList(), ...lista]); const n = kwList().length - antes;
  toast(n ? `${n} palavra${n === 1 ? '' : 's'}-chave importada${n === 1 ? '' : 's'}${lista.length > n ? ` · ${lista.length - n} repetida${lista.length - n === 1 ? '' : 's'}` : ''}` : 'Todas as palavras do arquivo já estavam na lista');
}
async function kwExportar() {
  const kw = kwList(); if (!kw.length) return;
  const blob = new Blob(['﻿' + kw.join('\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' });
  try { const r = await N.saveShare(`Palavras-chave_Painel_de_Pregoes_${stamp()}.txt`, blob, 'Palavras-chave para pesquisa de oportunidades'); if (r !== 'cancelled') toast(`${kw.length} palavras exportadas`); }
  catch (e) { toast('Não foi possível exportar: ' + (e.message || e)); }
}
let perT = null;
function perEmpDefinir(de, ate) {
  if (de && ate && de > ate) { toast('A data inicial precisa ser anterior à final'); render(true); return; }
  EMP = { ...(EMP || {}), periodo_de: de || null, periodo_ate: ate || null }; store.set('pp-emp', EMP);
  compor(); render(true);
  clearTimeout(perT); perT = setTimeout(async () => { try { if (NUVEM && C.user) await C.empresa.salvar({ periodo_de: de || null, periodo_ate: ate || null }); } catch (e) { toast('Período guardado neste aparelho; não foi possível enviar à nuvem'); } }, 800);
}

function vOrgaos() {
  const m = new Map; scope().forEach(r => { const o = m.get(r.org) || { n: 0, v: 0, uf: r.uf, mu: r.mu }; o.n++; o.v += r.val || 0; m.set(r.org, o); });
  const l = [...m].sort((a, b) => b[1].n - a[1].n || b[1].v - a[1].v);
  return `${top(`${l.length} órgãos`, 'ordenados por número de processos', 'mais')}${seg()}<div class="cards">${l.map(([k, o]) => `<div class="oc" data-org="${esc(k)}"><h3>${esc(k)}</h3><p>${esc(o.mu)} · ${esc(o.uf)} · ${o.n} processo${o.n > 1 ? 's' : ''}</p><b>${cmp(o.v)}</b></div>`).join('')}</div>${sig()}`;
}
function vPortais() {
  const a = scope();
  return `${top('Portais', 'confira cadastro e credenciamento em cada um', 'mais')}${seg()}<div class="card"><h2>Processos por portal</h2>${bars(count(a, r => r.pt))}</div><div class="card"><h2>Modo de disputa</h2>${bars(count(a, r => r.md))}</div><div class="card"><h2>Registro de preços (SRP)</h2>${bars(count(a, r => r.srp))}</div>${sig()}`;
}
function vParametros() {
  const p = meta.origem === 'importado'
    ? [['Origem', 'Planilha importada neste aparelho'], ['Arquivos', meta.arquivos || '—'], ['Janela de encerramento', meta.periodo], ['Importado em', meta.gerado], ['Registros', `${D.length} processos (SP ${D.filter(r => r.g === 'SP').length} · MG/GO/PR/SC/MS ${D.filter(r => r.g !== 'SP').length})`]]
    : [['Janela de encerramento', meta.periodo], ['Gerado em', meta.gerado], ['Regra da janela', 'Início = data de execução + 3 dias; período fixo (janelaFixa) nesta rodada.'], ['Fonte', 'API de Consulta do PNCP — /v1/contratacoes/proposta (todas as modalidades com recebimento de propostas aberto).'], ['Portais cobertos', 'Todos que publicam no PNCP (Lei 14.133/2021, arts. 54 e 174): Compras.gov.br, BLL, BNC, Portal de Compras Públicas, BBMNET etc.'], ['Registros lidos', '13.602 no PNCP; 11.662 dentro da janela'], ['Selecionados', '274 pelos filtros Effecti (SP 114 · MG/GO/PR/SC/MS 160)'], ['Aviso', 'Triagem por IA incompleta: os 10 lotes falharam por limite de uso. Todos os processos estão como NAO_AVALIADO.']];
  if (meta.origem === 'nuvem') p.splice(0, p.length, ['Origem', 'Nuvem da equipe (Supabase), atualizada em tempo real'], ['Captação', meta.fonte || '—'], ['Janela de encerramento', meta.periodo || '—'], ['Gerado em', meta.gerado || '—'], ['Arquivos', meta.arquivos || '—'], ['Registros', `${D.length} processos (SP ${D.filter(r => r.g === 'SP').length} · MG/GO/PR/SC/MS ${D.filter(r => r.g !== 'SP').length})`]);
  if (perEmp().de || perEmp().ate) p.push(['Período de encerramento', `${perTxt(perEmp().de, perEmp().ate)} (Mais › Empresa e palavras-chave)`]);
  if (kwList().length) p.push(['Palavras-chave', kwList().join(' · ')], ['Pesquisa por palavras-chave', `${opProgTxt()}. Busca oficial do PNCP, editais com recebimento de propostas aberto. ${CFG.kwEquipe ? 'A captação da equipe aparece inteira.' : 'Da captação da equipe, aparecem só os processos com alguma das palavras.'}`]);
  p.push(['Marcações', NUVEM && C.user ? 'Situação, resultado e observações são da equipe e sincronizam em tempo real entre todos os aparelhos. Favoritos ★ são de cada usuário. Sem internet, as alterações ficam guardadas e são enviadas quando a conexão voltar.' : 'Situações, resultados, observações e favoritos ficam salvos neste aparelho. Use “Backup das marcações” para guardar ou levar a outro aparelho.']);
  return `${top('Parâmetros', 'rastreabilidade da captação', 'mais')}<div class="card"><dl class="par">${p.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>${sig()}`;
}
function vLembretes() {
  const H = [72, 48, 24, 6, 2, 1], ACT = ['A analisar', 'Em análise', 'Participar', 'Proposta enviada', 'Aguardando sessão', 'Em disputa', 'Habilitação'];
  const n = reminderList().length;
  return `${top('Lembretes', 'avisos no celular antes do encerramento', 'mais')}
  <div class="card">
   <label class="sw"><div><b>Lembretes de prazo</b><small>${N.notif.available ? (CFG.on ? `${n} aviso${n === 1 ? '' : 's'} programado${n === 1 ? '' : 's'}` : 'desativados') : 'disponível no app instalado no Android'}</small></div><input type="checkbox" class="tg" id="cOn" ${CFG.on ? 'checked' : ''}></label>
   <label class="sw"><div><b>Incluir favoritos ★</b><small>avisa mesmo sem situação marcada</small></div><input type="checkbox" class="tg" id="cFav" ${CFG.fav ? 'checked' : ''}></label>
   <label class="sw"><div><b>Horário exato</b><small>pede a permissão “Alarmes e lembretes” do Android</small></div><input type="checkbox" class="tg" id="cEx" ${CFG.exact ? 'checked' : ''}></label>
  </div>
  <div class="card"><h2>Antecedência</h2><div class="pk" id="pkH">${H.map(h => `<button data-h="${h}" class="${CFG.hrs.includes(h) ? 'on' : ''}">${h >= 24 ? h / 24 + (h === 24 ? ' dia' : ' dias') : h + 'h'} antes</button>`).join('')}</div></div>
  <div class="card"><h2>Avisar quando a situação for</h2><div class="pk" id="pkS">${ACT.map(s => `<button data-s="${esc(s)}" class="${CFG.sts.includes(s) ? 'on' : ''}">${esc(s)}</button>`).join('')}</div></div>
  <button class="btn full mt" data-act="ntest">Enviar notificação de teste</button>
  <p class="cnt" style="margin-top:12px">Os avisos usam a data e hora final da proposta cadastrada no PNCP. Confira sempre o prazo no portal oficial.</p>${sig()}`;
}

const TERMOS = [
  ['Partes e aceitação', `Este documento é um acordo entre ${APP.titular} ("Titular") e a pessoa ou empresa que utiliza o ${APP.nome} ("Usuário"). Ao instalar, abrir ou usar o software, o Usuário declara que leu e aceita estes termos. Se não concordar, não utilize o software.`],
  ['Titularidade', 'O software, incluindo código-fonte e código-objeto, interface, layout, textos, ícones e documentação, é obra intelectual protegida pela Lei nº 9.609/1998 (Lei do Software) e pela Lei nº 9.610/1998 (Lei de Direitos Autorais), de titularidade exclusiva do Titular. Esta licença não transfere ao Usuário nenhum direito de propriedade.'],
  ['Licença concedida', `O Titular concede a cada assinante que ativar o software por período de teste, assinatura paga ou chave de registro licença de uso não exclusiva, intransferível, revogável e sem direito de sublicenciar, vinculada à sua conta (e-mail e senha), válida pelo prazo do teste ou da assinatura contratada.`],
  ['Assinatura, pagamento e renovação', `A conta nova pode ter um período de teste gratuito, informado no cadastro. Depois dele, o acesso depende de assinatura paga ou de chave de registro. A assinatura é contratada no próprio app, nos planos mensal, trimestral, semestral ou anual, com os valores exibidos no momento da contratação, e cobrada de forma recorrente e automática ${PLAYC ? 'pelo Google Play, conforme os termos da Play Store' : 'pelo Mercado Pago, que processa o pagamento'}; o Titular não recebe nem armazena dados de cartão. Cada pagamento aprovado mantém o acesso pelo período do plano. O assinante pode cancelar a renovação a qualquer momento ${PLAYC ? 'em Play Store › Pagamentos e assinaturas' : 'em Mais › Assinatura'}; o acesso continua até o fim do período já pago. A conta e os dados podem ser excluídos a qualquer momento em Mais › Excluir conta. A chave de registro, fornecida pelo Titular, tem prazo próprio, contado da ativação ou somado ao prazo vigente, e só pode ser usada uma vez. Vencido o prazo, o acesso fica suspenso até a renovação; as marcações do assinante são preservadas. É proibido compartilhar a conta ou a chave com terceiros. Nas contratações feitas a distância, o assinante pode exercer o direito de arrependimento em até 7 dias, nos termos do art. 49 do Código de Defesa do Consumidor.`],
  ['Restrições', 'Sem autorização prévia e por escrito do Titular, é proibido: (a) copiar, reproduzir ou distribuir o software, salvo uma cópia de segurança; (b) vender, alugar, emprestar, ceder ou disponibilizar o software a terceiros, inclusive como serviço; (c) modificar, traduzir, adaptar ou criar obras derivadas; (d) descompilar, fazer engenharia reversa ou desmontar o software, salvo nos casos permitidos em lei; (e) remover ou alterar avisos de direitos autorais, marcas ou créditos.'],
  ['Dados e privacidade', 'Os dados de licitações exibidos vêm de fontes públicas, em especial o Portal Nacional de Contratações Públicas (PNCP), nos termos da Lei nº 14.133/2021. A pesquisa por palavras-chave usa a busca pública do PNCP e é feita a partir do aparelho do Usuário; os editais encontrados ficam guardados no aparelho. Quando a sincronização em nuvem está ativada, o nome, o e-mail de acesso, os dados da assinatura, os dados da empresa informados pelo próprio Usuário (CNPJ, razão social e CNAE, que podem ser consultados nos dados abertos da Receita Federal a pedido do Usuário), as palavras-chave de pesquisa e as marcações (situação, resultado, observações e favoritos) são armazenados em servidor contratado pelo Titular (Supabase), acessível apenas ao próprio usuário, à sua equipe e ao Titular, com a finalidade exclusiva de prestar o serviço, sincronizar os aparelhos e controlar as assinaturas, nos termos da Lei nº 13.709/2018 (LGPD). Sem a nuvem, as marcações ficam somente no aparelho em uso. Em ambos os casos, cabe ao Usuário manter cópias por meio da exportação de relatórios ou do backup das marcações.'],
  ['Isenção de garantias', 'O software é fornecido "no estado em que se encontra", sem garantia de funcionamento ininterrupto ou livre de erros. As informações exibidas e os lembretes não substituem a leitura integral do edital, do termo de referência e dos avisos oficiais. Datas, horários e condições devem sempre ser conferidos no portal oficial de cada contratação.'],
  ['Limitação de responsabilidade', 'Na máxima extensão permitida pela lei, o Titular não responde por perda de prazo, desclassificação, inabilitação, lucros cessantes ou outros danos indiretos decorrentes do uso ou da impossibilidade de uso do software, inclusive falha na entrega de notificações, nem por falhas ou indisponibilidade das fontes públicas de dados.'],
  ['Componentes de terceiros', 'O software inclui bibliotecas e fontes de código aberto, licenciadas por seus autores sob as licenças indicadas em "Avisos de terceiros". Para esses componentes, prevalecem as respectivas licenças.'],
  ['Marcas', 'PNCP, Compras.gov.br, Microsoft, Excel, Word, Android, Effecti e demais nomes citados são marcas de seus respectivos titulares, mencionadas apenas para identificação, sem qualquer vínculo ou endosso.'],
  ['Vigência e encerramento', 'Esta licença vigora enquanto o software for utilizado e se encerra automaticamente em caso de descumprimento destes termos ou por comunicação do Titular. Encerrada a licença, o Usuário deve deixar de usar o software e apagar as cópias.'],
  ['Lei aplicável e foro', 'Estes termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro do domicílio do Titular para dirimir questões deles decorrentes, salvo disposição legal em contrário.']
];
const TERC = [
  ['Capacitor', '8', 'MIT', '© Ionic / Drifty Co.', 'Base do app Android e plugins nativos'],
  ['supabase-js', '2.119.2', 'MIT', '© 2020 Supabase', 'Login e sincronização em nuvem'],
  ['SheetJS Community Edition', '0.18.5', 'Apache License 2.0', '© 2012-presente SheetJS LLC', 'Leitura e geração de planilhas .xlsx'],
  ['jsPDF', '2.5.1', 'MIT', '© 2010-2021 James Hall; © 2015-2021 yWorks GmbH', 'Geração de PDF'],
  ['jsPDF-AutoTable', '3.8.2', 'MIT', '© 2014 Simon Bengtsson', 'Tabelas no PDF'],
  ['JSZip', '3.10.1', 'MIT (ou GPL-3.0, à escolha)', '© 2009-2016 Stuart Knightley e outros', 'Geração do arquivo Word (.docx)'],
  ['Fontes Outfit e Inter', '—', 'SIL Open Font License 1.1', '© seus respectivos autores', 'Tipografia (embutidas no app)']
];
const AVISO = 'Aviso: este programa de computador é protegido pela legislação de direitos autorais (Leis nº 9.609/1998 e nº 9.610/1998) e por tratados internacionais. A reprodução ou a distribuição não autorizada deste programa, ou de qualquer parte dele, pode resultar em sanções civis e criminais, nos termos do art. 12 da Lei nº 9.609/1998.';
const tosKey = 'pregoes-termos-' + APP.termosV, tosOk = () => store.get(tosKey, 0) === 1;
function vSobre() {
  const row = (a, b) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`;
  return `${top('Sobre', 'versão, direitos e termos de uso', 'mais')}
  <div class="card"><div style="display:flex;gap:14px;align-items:center"><div class="brand"><div class="logo" style="width:56px;height:56px;border-radius:16px">${SVG(IC.shield, 30)}</div><div><h1 style="font-size:20px">${esc(APP.nome)}</h1><span class="sub" style="font-size:12.5px;color:var(--mut)">Versão ${APP.v} (build ${APP.build}) · ${APP.ed}</span></div></div></div>
   <p style="margin:14px 0 10px;font-size:14px">© 2026 ${esc(APP.titular)}. Todos os direitos reservados.</p>
   <dl class="par">${row('Licenciado para', NUVEM && C.perfil && C.perfil.valido_ate ? `${C.nome()} — assinatura pessoal, válida até ${new Date(C.perfil.valido_ate).toLocaleDateString('pt-BR')}` : 'Assinante — conforme o plano contratado')}${row('Autor e desenvolvedor', APP.titular + ' (Max Marinho)')}${row('Dados carregados', `${D.length} processos · período ${meta.periodo} · ${meta.origem === 'importado' ? 'importado em' : 'gerado em'} ${meta.gerado}`)}${row('Fonte dos dados', 'PNCP — Portal Nacional de Contratações Públicas (dados públicos, Lei nº 14.133/2021)')}${row('Armazenamento', NUVEM && C.user ? `Nuvem da equipe, em tempo real · ${C.email}` : 'Marcações salvas só neste aparelho')}${row('Termos de licença', `Versão ${APP.termosV}, de ${APP.termosData} · ${tosOk() ? 'aceitos neste aparelho' : 'ainda não aceitos'}`)}</dl>
   ${(window.PP_CONFIG || {}).privacidadeUrl ? `<div class="btns mt"><button class="btn" data-url="${esc(window.PP_CONFIG.privacidadeUrl)}">Política de privacidade</button><button class="btn" data-url="${esc(window.PP_CONFIG.excluirContaUrl || window.PP_CONFIG.privacidadeUrl)}">Excluir conta (web)</button></div>` : ''}
   <p class="lg">${esc(AVISO)}</p></div>
  <div class="card"><h2>Termos de Licença de Uso<small>v${APP.termosV} · ${APP.termosData}</small></h2><ol class="tl2">${TERMOS.map(([t, x]) => `<li><b>${esc(t)}.</b> ${esc(x)}</li>`).join('')}</ol><div class="btns mt"><button class="btn" data-act="tcopy">Copiar termos</button>${tosOk() ? '<span></span>' : '<button class="btn pri" data-act="taccept">Aceitar</button>'}</div></div>
  <div class="card"><h2>Avisos de terceiros</h2><dl class="par">${TERC.map(r => `<dt>${esc(r[0])} ${esc(r[1])} · ${esc(r[2])}</dt><dd>${esc(r[4])} — ${esc(r[3])}</dd>`).join('')}</dl></div>${sig()}`;
}

const V = { painel: vPainel, processos: vProcessos, agenda: vAgenda, produtos: vProdutos, mais: vMais, empresa: vEmpresa, orgaos: vOrgaos, portais: vPortais, parametros: vParametros, lembretes: vLembretes, sobre: vSobre, admin: vAdmin };
const SUB = ['empresa', 'orgaos', 'portais', 'parametros', 'lembretes', 'sobre', 'admin'];
const TAB = v => SUB.includes(v) ? 'mais' : v;

function render(keepScroll) {
  const y = window.scrollY;
  $('#app').innerHTML = (V[S.view] || vPainel)();
  if (S.view === 'processos') renderList();
  if (S.view === 'admin') admCarregar();
  const on = document.querySelector('.ufs button.on'); if (on && on.dataset.grp) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB(S.view)));
  dot();
  if (keepScroll) window.scrollTo(0, y);
  S.dirty = false;
}
function go(v, opt = {}) {
  if (!V[v]) v = 'painel';
  const same = v === S.view;
  S.view = v;
  if (!opt.noHist && !same) history.pushState({ v }, '', '#' + v);
  render();
  if (v === 'produtos' && !same) carregarItens(true);
  if (!opt.keep) window.scrollTo(0, 0);
}
function dot() {
  const t0 = ymd(startToday()), n = D.filter(r => r.df.slice(0, 10) === t0 && !past(r) && !SKIP.includes(ed(r).st)).length, e = $('#agDot');
  e.textContent = n; e.classList.toggle('hide', !n);
}

/* ---------- detalhe ---------- */
function openDet(k) {
  const r = D.find(x => key(x) === k); if (!r) { toast('Processo não encontrado nesta lista'); return; }
  S.det = k; const e = ed(r), ms = msLeft(r);
  const row = (a, b) => b ? `<dt>${a}</dt><dd>${esc(b)}</dd>` : '';
  const dt = s => s && dd(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  $('#detPn').innerHTML = `<div class="grab"><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button><span class="sp"></span><button class="ib${isFav(r) ? ' on' : ''}" data-act="dfav" aria-label="Favorito">${SVG(IC.star)}</button><button class="ib" data-act="dshare" aria-label="Compartilhar">${SVG(IC.share)}</button></div>
  <span class="pill">${esc(r.mod)} · ${esc(r.uf)}</span>
  <h2>${esc(r.org)}</h2><div class="og">${esc(r.un)} · ${esc(r.mu)}</div>
  <div class="cdl ${cdCls(ms)}" id="detCd">${ms > 0 ? 'Encerra em' : ''} <b>${cdTxt(ms)}</b> <span class="og">${fd(r.df)} às ${ft(r.df)}</span></div>
  <p class="obj">${esc(r.obj)}</p>
  <div class="sect"><h3>Situação <span class="saved" id="svd">salvo</span></h3><div class="stg" id="dst">${STS.map(s => `<button data-st="${esc(s)}" class="${stc(s)}${s === e.st ? ' on' : ''}">${esc(s)}</button>`).join('')}</div></div>
  <div class="sect"><h3>Resultado</h3><div class="stg" id="dvn">${['Vencido', 'Não Vencido'].map(s => `<button data-vn="${s}" class="${s === 'Vencido' ? 's2' : 's3'}${s === e.vn ? ' on' : ''}">${s}</button>`).join('')}</div></div>
  <div class="sect"><h3>Observações</h3><textarea id="dob" rows="4" placeholder="Marca/modelo ofertado, preço, pendências de habilitação…">${esc(e.obs)}</textarea></div>
  <div class="sect"><dl class="kv">${row('Encerramento', dt(r.df))}${row('Abertura', dt(r.ab))}${row('Processo', r.n)}${row('Proc. administrativo', r.pa)}${row('Valor estimado', r.val ? brl(r.val) : '')}${row('Modo de disputa', r.md)}${row('SRP', r.srp)}${row('Portal', r.pt)}${r.fonte === 'palavras-chave' ? row('Palavras-chave', r.tm) : PLAYC ? '' : row('Termos Effecti', r.tm)}${row('Relevância (IA)', r.rel)}${row('Exclusividade ME/EPP', r.me)}${row('Situação no PNCP', r.sit)}${PLAYC ? '' : row('Pasta local', r.dir)}${row('Nº controle PNCP', r.ctl)}</dl></div>
  ${PR.temCtl(r.ctl) ? `<button class="btn full" data-act="ditens" style="margin-top:16px">${SVG(IC.box, 18)} Itens do edital e NOSSA PLANILHA</button>` : ''}
  <div class="lk">${r.lp ? `<button class="btn pri" data-url="${esc(r.lp)}">${SVG(IC.link, 18)} Abrir no PNCP</button>` : ''}${r.ld && r.ld !== '—' ? `<button class="btn" data-url="${esc(r.ld)}">${SVG(IC.link, 18)} Portal de disputa</button>` : ''}</div>
  <p class="cnt" style="margin-top:16px;text-align:center">Confira datas e condições no portal oficial antes de agir.</p>`;
  $('#det').classList.add('op'); $('#detPn').scrollTop = 0;
  if (!history.state || history.state.sheet !== 'det') history.pushState({ v: S.view, sheet: 'det' }, '', location.hash);
}
function setEd(patch) {
  const r = D.find(x => key(x) === S.det); if (!r) return;
  const k = S.det, cur = ed(r); ED[k] = { st: cur.st, vn: cur.vn, obs: cur.obs, ...patch };
  if (!ED[k].st && !ED[k].vn && !ED[k].obs) delete ED[k];
  saveEd(); S.dirty = true;
  if (NUVEM) C.pushMarc(k, ED[k]);
  const s = $('#svd'); if (s) { s.classList.add('on'); clearTimeout(s._t); s._t = setTimeout(() => s.classList.remove('on'), 1200); }
  if ('st' in patch) scheduleSoon();
}
function closeSheets(fromPop) {
  const open = [...document.querySelectorAll('.sheet.op')];
  if (!open.length) return false;
  open.forEach(s => s.classList.remove('op'));
  if (open.some(s => s.id === 'det')) { S.det = null; if (S.dirty) render(true); }
  if (open.some(s => s.id === 'its')) { S.itK = null; if (S.dirty) render(true); }
  if (!fromPop && history.state && history.state.sheet) history.back();
  return true;
}

/* ---------- exportação ---------- */
const escLbl = { todos: 'Todos os processos', marcados: 'Processos com situação, resultado ou observação', filtro: 'Filtro atual da tela Processos', fav: 'Favoritos' };
function rowsFor(w) {
  const base = w === 'filtro' ? filt() : w === 'marcados' ? D.filter(marc) : w === 'fav' ? D.filter(isFav) : D;
  return [...base].sort((a, b) => a.df.localeCompare(b.df) || a.org.localeCompare(b.org)).map(r => { const e = ed(r); return [fdt(r.df), r.n, r.org, r.uf, r.obj, e.st || '—', e.vn || '—', (e.obs || '').trim()]; });
}
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}_${p(d.getHours())}h${p(d.getMinutes())}`; };
function openExp() {
  const opt = (v, t, n, c) => `<label><input type="radio" name="esc" value="${v}"${c ? ' checked' : ''}> ${t} <em>${n}</em></label>`;
  $('#expPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Exportar relatório</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0">Data e hora do certame, nº do processo, órgão, UF, objeto, situação, resultado e observações. O arquivo abre a tela de compartilhar (Drive, WhatsApp, e-mail, Arquivos).</p>
  <div class="opt">${opt('todos', 'Todos', D.length, 1)}${opt('marcados', 'Com situação ou observação', D.filter(marc).length)}${opt('fav', 'Favoritos ★', D.filter(isFav).length)}${opt('filtro', 'Filtro atual de Processos', filt().length)}</div>
  <div class="fmt"><button data-f="pdf"><b>PDF</b><small>para imprimir ou enviar</small></button><button data-f="xlsx"><b>Excel</b><small>.xlsx com filtro</small></button><button data-f="docx"><b>Word</b><small>.docx editável</small></button><button data-f="csv"><b>CSV</b><small>separado por ;</small></button><button data-f="html" style="grid-column:1/-1"><b>HTML</b><small>página do relatório</small></button></div>
  <p class="msg" id="exMsg" role="status"></p>`;
  $('#exp').classList.add('op');
  history.pushState({ v: S.view, sheet: 'exp' }, '', location.hash);
}
async function doExport(f) {
  const w = document.querySelector('input[name=esc]:checked').value, R = rowsFor(w), msg = $('#exMsg');
  if (!R.length) { msg.textContent = 'Nenhum processo nessa seleção.'; return; }
  const info = `${escLbl[w]} · ${R.length} processos · período ${meta.periodo} · emitido em ${new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`;
  const bs = [...document.querySelectorAll('#expPn [data-f]')]; bs.forEach(b => b.disabled = true); msg.textContent = 'Gerando arquivo…';
  try {
    const data = await X.build(f, R, info), fn = `Relatorio_Situacao_Processos_${stamp()}.${f}`;
    const r = await N.saveShare(fn, data, 'Relatório de situação dos processos');
    msg.textContent = r === 'cancelled' ? 'Envio cancelado. O arquivo foi gerado.' : r === 'shared' ? 'Arquivo gerado e compartilhado.' : 'Arquivo salvo em Downloads.';
  } catch (err) {
    msg.textContent = err && err.message === 'lib' ? 'Não foi possível carregar o gerador do arquivo.' : 'Não foi possível gerar o arquivo (' + (err && (err.message || err)) + ').';
  } finally { bs.forEach(b => b.disabled = false); }
}

/* ---------- importação de planilha ---------- */
const H = { 'Data Final da Proposta': 'df', 'Abertura das Propostas': 'ab', 'Número do Processo': 'n', 'Nº Processo Administrativo': 'pa', 'UF': 'uf', 'Município': 'mu', 'Nome do Órgão': 'org', 'Unidade Compradora': 'un', 'Modalidade': 'mod', 'Modo de Disputa': 'md', 'SRP': 'srp', 'Portal': 'pt', 'Valor Estimado (R$)': 'val', 'Objeto': 'obj', 'Termos Effecti encontrados': 'tm', 'Relevância (IA)': 'rel', 'Exclusividade ME/EPP': 'me', 'Situação no PNCP': 'sit', 'Link PNCP': 'lp', 'Link do Portal de Disputa': 'ld', 'Pasta Local': 'dir', 'Nº Controle PNCP': 'ctl' };
const pad = n => String(n).padStart(2, '0');
function toIso(v) {
  if (v instanceof Date) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}T${pad(v.getHours())}:${pad(v.getMinutes())}`;
  const s = String(v ?? '').trim(), m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}T${pad(m[4] || 0)}:${m[5] || '00'}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.replace(' ', 'T').slice(0, 16);
  return s;
}
async function importFiles(files) {
  if (NUVEM && C.user && !C.isAdmin()) { toast('Na versão em nuvem, só administradores importam planilhas'); return; }
  const out = [], names = []; let per = '';
  for (const f of files) {
    try {
      const wb = await X.readXlsx(f), XL = window.XLSX, ws = wb.Sheets['Detalhes'] || wb.Sheets[wb.SheetNames.find(n => /detalhe/i.test(n))];
      if (!ws) { toast(`“${f.name}” não tem a aba Detalhes`); continue; }
      const rows = XL.utils.sheet_to_json(ws, { header: 1, raw: true }), hi = rows.findIndex(r => r && r.includes('Número do Processo'));
      if (hi < 0) { toast(`Cabeçalho não encontrado em “${f.name}”`); continue; }
      const hd = rows[hi], iN = hd.indexOf('Número do Processo'), part = [];
      for (let i = hi + 1; i < rows.length; i++) {
        const r = rows[i]; if (!r || !r[iN]) continue;
        const o = { g: '', st: '', vn: '', obs: '' };
        hd.forEach((h, j) => {
          const k = H[String(h || '').trim()]; if (!k) return;
          let v = r[j]; const c = ws[XL.utils.encode_cell({ r: i, c: j })];
          if (k[0] === 'l' && c && c.l) v = c.l.Target;
          if (k === 'df' || k === 'ab') v = toIso(v);
          if (v === 'NÃO HÁ INFORMAÇÃO SUFICIENTE') v = '';
          o[k] = k === 'val' ? (typeof v === 'number' ? v : +String(v || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.') || 0) : String(v ?? '').replace(/\s+/g, ' ').trim();
        });
        if (!/^\d{4}-\d{2}-\d{2}T/.test(o.df)) continue;
        part.push(o);
      }
      const g = /_SP\.xlsx$/i.test(f.name) ? 'SP' : /MG|GO|PR|SC|MS/.test(f.name) ? 'MG-GO-PR-SC-MS' : part.every(o => o.uf === 'SP') ? 'SP' : 'MG-GO-PR-SC-MS';
      part.forEach(o => { o.g = g; o.tm = o.tm || ''; o.obj = o.obj || ''; o.org = o.org || ''; o.mod = o.mod || '—'; });
      out.push(...part); names.push(f.name);
      const pm = f.name.match(/(\d\d\.\d\d\.\d{4})_a_(\d\d\.\d\d\.\d{4})/); if (pm) per = pm[1].replace(/\./g, '/') + ' a ' + pm[2].replace(/\./g, '/');
    } catch (err) { toast('Erro ao ler ' + f.name); }
  }
  if (!out.length) { toast('Nenhum processo encontrado na planilha'); return; }
  const gs = new Set(out.map(r => r.g));
  BASE = BASE.filter(r => !gs.has(r.g)).concat(out); compor();
  if (!per) { const s = BASE.map(r => r.df).sort(); per = fdt(s[0]).slice(0, 10) + ' a ' + fdt(s[s.length - 1]).slice(0, 10); }
  meta = { periodo: per, gerado: new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), origem: 'importado', arquivos: names.join(', ') };
  if (NUVEM && C.user) {
    try { await C.pushImport(out, [...gs], meta); meta.origem = 'nuvem'; meta.fonte = 'importado'; toast(`${out.length} processos importados e publicados para a equipe`); }
    catch (e) { toast('Importado neste aparelho, mas não enviado à nuvem: ' + (e.message || e)); }
    store.set('pp-data', { D: BASE, meta });
  } else if (!store.set('pp-data', { D: BASE, meta })) toast('Importado, mas sem espaço para guardar no aparelho');
  else toast(`${out.length} processos importados (${[...gs].join(' + ')})`);
  scheduleSoon(); go('painel');
}

/* ---------- backup ---------- */
async function backup() {
  const b = { app: APP.nome, tipo: 'backup-marcacoes', versao: 1, gerado: new Date().toISOString(), ed: ED, fav: FAV, cfg: CFG };
  try { const r = await N.saveShare(`Backup_Marcacoes_Pregoes_${stamp()}.json`, JSON.stringify(b, null, 1), 'Backup das marcações'); toast(r === 'cancelled' ? 'Backup gerado (envio cancelado)' : 'Backup gerado'); }
  catch (e) { toast('Não foi possível gerar o backup'); }
}
async function restore(file) {
  try {
    const j = JSON.parse(await file.text());
    const edIn = j.ed || (j.tipo ? null : j); if (!edIn || typeof edIn !== 'object') throw 0;
    let n = 0; for (const [k, v] of Object.entries(edIn)) { if (v && typeof v === 'object') { ED[k] = { st: v.st || '', vn: v.vn || '', obs: v.obs || '' }; n++; if (NUVEM) C.pushMarc(k, ED[k]); } }
    if (j.fav) { Object.assign(FAV, j.fav); if (NUVEM) Object.keys(j.fav).forEach(k => C.pushFav(k, true)); }
    saveEd(); store.set('pp-fav', FAV); scheduleSoon(); render(true);
    toast(`${n} marcações restauradas`);
  } catch (e) { toast('Arquivo de backup inválido'); }
}

/* ---------- copiar tabela ---------- */
async function copyTable() {
  const f = S.view === 'processos' ? filt() : scope();
  const h = ['Data Final', 'Número do Processo', 'UF', 'Município', 'Órgão', 'Objeto', 'Modalidade', 'Portal', 'Valor Estimado', 'Situação', 'Vencido/Não Vencido', 'Observações', 'Link PNCP'];
  const L = [h.join('\t'), ...f.map(r => { const e = ed(r); return [r.df.replace('T', ' '), r.n, r.uf, r.mu, r.org, r.obj, r.mod, r.pt, String(r.val).replace('.', ','), e.st, e.vn, (e.obs || '').replace(/\s+/g, ' '), r.lp].join('\t'); })];
  toast(await N.copy(L.join('\n')) ? `${f.length} linhas copiadas — cole no Excel` : 'Não foi possível copiar');
}

/* ---------- lembretes ---------- */
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 2000000000 + 1000; };
function reminderList() {
  if (!CFG.on) return [];
  const t = Date.now(), L = [];
  for (const r of D) {
    const e = ed(r); if (SKIP.includes(e.st)) continue;
    if (!(CFG.sts.includes(e.st) || (CFG.fav && isFav(r)))) continue;
    const end = dd(r.df).getTime();
    for (const h of CFG.hrs) {
      const at = end - h * 36e5; if (at <= t + 60e3) continue;
      const lbl = h >= 24 ? (h / 24 === 1 ? '1 dia' : h / 24 + ' dias') : h + 'h';
      L.push({ id: hash(key(r) + '|' + h), title: `Encerra em ${lbl} · ${r.n}`, body: `${r.org} (${r.uf}) — ${fd(r.df)} às ${ft(r.df)}${e.st ? ' · ' + e.st : ''}`,
        largeBody: `${r.org} (${r.uf})\nEncerra ${fd(r.df)} às ${ft(r.df)}\n${r.obj.slice(0, 180)}`, channelId: 'prazos', smallIcon: 'ic_stat_pregoes', iconColor: '#3CC4EE',
        isExactNotification: !!CFG.exact, schedule: { at: new Date(at), allowWhileIdle: true }, extra: { k: key(r) } });
    }
  }
  return L.sort((a, b) => a.schedule.at - b.schedule.at).slice(0, 300);
}
let schT;
function scheduleSoon() { clearTimeout(schT); schT = setTimeout(scheduleAll, 800); }
async function scheduleAll() {
  if (!N.notif.available) return;
  try {
    if (CFG.on && !(await N.notif.ensurePermission())) { CFG.on = false; store.set('pp-cfg', CFG); toast('Permita as notificações do app nas configurações do Android'); if (S.view === 'lembretes') render(true); return; }
    await N.notif.replaceAll(reminderList());
  } catch (e) { console.warn('lembretes', e); }
}
const saveCfg = () => { store.set('pp-cfg', CFG); scheduleSoon(); };

/* ---------- termos ---------- */
function tosShow() {
  if (tosOk()) return;
  $('#tosPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Termos de Licença de Uso</h2></div>
  <p class="og" style="margin:0 0 12px">${APP.nome} · versão ${APP.v}</p>
  <p style="margin:0 0 10px;font-size:14px">Este software é protegido pela Lei nº 9.609/1998 e pela Lei nº 9.610/1998. © 2026 ${APP.titular}. Todos os direitos reservados.</p>
  <p style="margin:0 0 10px;font-size:14px;color:#c9d9e2">O uso é licenciado a cada assinante, de forma pessoal e intransferível, pelo prazo do teste ou da assinatura. É proibido copiar, distribuir, vender, modificar ou fazer engenharia reversa sem autorização por escrito do titular.</p>
  <p style="margin:0 0 18px;font-size:14px;color:#c9d9e2">As informações e os lembretes do app não substituem a leitura do edital nem a conferência dos prazos no portal oficial.</p>
  <div class="btns"><button class="btn" data-act="tread">Ler termos</button><button class="btn pri" data-act="taccept">Li e aceito</button></div>`;
  $('#tos').classList.add('op');
}
function tosAccept() { store.set(tosKey, 1); $('#tos').classList.remove('op'); if (S.view === 'sobre') render(true); }

/* ---------- nuvem: login, senha e sincronização em tempo real ---------- */
function entrouNaNuvem() { render(true); C.load(true).then(avisoVencimento); }
function avisoVencimento() { const d = C.diasRestantes(); if (d != null && d > 0 && d <= 7) toast(`Sua assinatura vence em ${d} dia${d === 1 ? '' : 's'}. Renove em Mais › Assinatura.`); }
let rfT = null;
function refresh() {
  clearTimeout(rfT);
  rfT = setTimeout(() => {
    scheduleSoon();
    if (document.querySelector('.sheet.op')) { S.dirty = true; return; }
    const a = document.activeElement;
    if (S.view === 'processos' && a && a.id === 'q') { renderList(); return; }
    render(true);
  }, 200);
}
/* atualiza a folha de detalhe aberta quando outra pessoa muda o mesmo processo */
function syncDet(k, remoto) {
  if (S.det !== k || !$('#det').classList.contains('op')) return;
  const r = D.find(x => key(x) === k); if (!r) return;
  const e = ed(r);
  document.querySelectorAll('#dst button').forEach(b => b.classList.toggle('on', b.dataset.st === e.st));
  document.querySelectorAll('#dvn button').forEach(b => b.classList.toggle('on', b.dataset.vn === e.vn));
  const o = $('#dob'); if (o && document.activeElement !== o && o.value !== e.obs) o.value = e.obs;
  const f = document.querySelector('#detPn [data-act="dfav"]'); if (f) f.classList.toggle('on', isFav(r));
  if (remoto) toast('Atualizado por outro usuário');
}
let svT = null;
function limparLocal() { ['pp-data', 'pp-ed', 'pp-fav', 'pp-emp', 'pp-oport'].forEach(store.del); BASE = window.PREGOES_DATA || []; EMP = null; OP = null; meta = { ...META0 }; ED = {}; FAV = {}; compor(); }
const saveData = () => { clearTimeout(svT); svT = setTimeout(() => store.set('pp-data', { D: BASE, meta }), 500); };
const cloudHooks = {
  getLocal: () => ({ D: BASE, meta, ED, FAV }),
  onFull({ D: nd, meta: nm, ED: ne, FAV: nf }) {
    if (nd) { BASE = nd; meta = nm || meta; store.set('pp-data', { D: BASE, meta }); compor(); }
    ED = ne; FAV = nf; saveEd(); store.set('pp-fav', FAV);
    if (S.det) syncDet(S.det);
    refresh();
  },
  onMarc(k, e, remoto) {
    if (e) ED[k] = e; else delete ED[k];
    saveEd(); syncDet(k, remoto); refresh();
  },
  onFav(k, on) { if (on) FAV[k] = 1; else delete FAV[k]; store.set('pp-fav', FAV); syncDet(k); refresh(); },
  onProc(k, r) {
    if (meta.origem !== 'nuvem') { meta = { ...meta, origem: 'nuvem' }; }
    const i = BASE.findIndex(x => key(x) === k);
    if (!r) { if (i >= 0) BASE.splice(i, 1); }
    else if (i >= 0) BASE[i] = r; else BASE.push(r);
    compor(); saveData(); refresh();
  },
  onMeta(m) { meta = { ...meta, ...m }; saveData(); refresh(); },
  onEmpresa(e) {
    const loc = EMP;
    EMP = e ? { ...e, palavras: e.palavras || [] } : (loc && loc.palavras && loc.palavras.length ? loc : { palavras: [] });
    // palavras criadas sem internet e ainda não enviadas: leva para a nuvem
    if (!e && loc && loc.palavras && loc.palavras.length) C.empresa.salvar({ palavras: loc.palavras }).catch(() => {});
    store.set('pp-emp', EMP); compor(); refresh();
    if (!kwList().length && !C.isAdmin() && !store.get('pp-kw-dica-' + (C.user && C.user.id), 0)) { store.set('pp-kw-dica-' + (C.user && C.user.id), 1); setTimeout(() => toast('Cadastre suas palavras-chave em Mais › Empresa e palavras-chave'), 3200); }
    if (opVelho()) pesquisarOport(true);
  },
  onStatus() { const e = $('#cloudSt'); if (e) e.textContent = C.statusTxt(); },
  onToast: toast,
  onExpired() { C.showRenew(entrouNaNuvem); },
  onSignedOut() { limparLocal(); go('painel'); C.showLogin(entrouNaNuvem); },
  onBlocked() { C.signOut().then(() => { limparLocal(); render(); C.showLogin(entrouNaNuvem, 'Seu acesso está desativado. Fale com o administrador.'); }); }
};
function openPass() {
  $('#accPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Alterar senha</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 6px">${esc(C.email)}</p>
  <label class="lf"><span>Nova senha (mín. 8 caracteres)</span><input id="pw1" type="password" autocomplete="new-password" minlength="8"></label>
  <label class="lf"><span>Repita a nova senha</span><input id="pw2" type="password" autocomplete="new-password" minlength="8"></label>
  <button class="btn pri full mt" data-act="psave">Salvar nova senha</button><p class="msg" id="pwM" role="status"></p>`;
  $('#acc').classList.add('op');
  history.pushState({ v: S.view, sheet: 'acc' }, '', location.hash);
  setTimeout(() => $('#pw1').focus(), 80);
}
async function savePass() {
  const a = $('#pw1').value, b = $('#pw2').value, m = $('#pwM');
  if (a.length < 8) { m.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
  if (a !== b) { m.textContent = 'As senhas não são iguais.'; return; }
  m.textContent = 'Salvando…';
  try { await C.changePassword(a); closeSheets(); toast('Senha alterada'); }
  catch (e) { m.textContent = /fetch|network/i.test(String(e && e.message)) ? 'Sem conexão com a internet.' : /different|same/i.test(String(e && e.message)) ? 'A nova senha deve ser diferente da atual.' : 'Não foi possível alterar: ' + (e.message || e); }
}

/* ---------- nome do usuário (aparece em "Olá, …") ---------- */
function openNome() {
  $('#accPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Seu nome</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 6px">Aparece na saudação do Painel e nas iniciais do topo.</p>
  <label class="lf"><span>Nome</span><input id="nm" type="text" maxlength="80" autocomplete="name" value="${esc(C.nome() || '')}"></label>
  <button class="btn pri full mt" data-act="nsave">Salvar</button><p class="msg" id="nmM" role="status"></p>`;
  $('#acc').classList.add('op'); history.pushState({ v: S.view, sheet: 'acc' }, '', location.hash);
  setTimeout(() => $('#nm').focus(), 80);
}
async function saveNome() {
  const n = $('#nm').value.trim(), m = $('#nmM'); if (!n) { m.textContent = 'Informe seu nome.'; return; }
  m.textContent = 'Salvando…';
  try { await C.salvarNome(n); closeSheets(); render(true); toast('Nome atualizado'); }
  catch (e) { m.textContent = e.message || String(e); }
}

/* ---------- assinatura: planos (Mercado Pago), status e chave ---------- */
const STA = { authorized: 'ativa, com renovação automática', pending: 'aguardando pagamento', paused: 'pausada', cancelled: 'cancelada (sem renovação)' };
function openRenew() {
  const ate = C.perfil && C.perfil.valido_ate ? new Date(C.perfil.valido_ate).toLocaleDateString('pt-BR') : '—';
  $('#accPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Assinatura</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 4px">Acesso válido até <b id="asAte">${esc(ate)}</b>.</p><p class="og" id="asSt" style="margin:0 0 12px">Consultando assinatura…</p>
  <div id="asPl"><p class="cnt">Carregando planos…</p></div>
  <div class="btns mt"><button class="btn" data-as="verificar">Já paguei — verificar</button><button class="btn${PLAYC ? '' : ' hide'}" data-as="cancelar" id="asCan">${PLAYC ? 'Gerenciar no Google Play' : 'Cancelar renovação'}</button></div>
  <p class="msg" id="rkM" role="status"></p>
  ${PLAYC ? '' : `<details class="mt"><summary class="cnt" style="cursor:pointer">Tenho uma chave de registro</summary>
  <label class="lf"><span>Chave de registro</span><input id="rk" type="text" autocomplete="off" autocapitalize="characters" placeholder="PP-XXXX-XXXX-XXXX"></label>
  <button class="btn pri full mt" data-act="rsave">Renovar com chave</button></details>`}`;
  $('#acc').classList.add('op'); history.pushState({ v: S.view, sheet: 'acc' }, '', location.hash);
  const m = $('#rkM');
  const mostrar = j => {
    if (j.valido_ate !== undefined) $('#asAte').textContent = j.valido_ate ? new Date(j.valido_ate).toLocaleDateString('pt-BR') : 'sem vencimento';
    const a = j.assinatura;
    $('#asSt').textContent = a ? `Plano ${a.plano} · ${STA[a.status] || a.status}${a.proximo_pagamento && a.status === 'authorized' ? ' · próxima cobrança ' + new Date(a.proximo_pagamento).toLocaleDateString('pt-BR') : ''}` : 'Sem assinatura on-line.';
    if (!PLAYC) $('#asCan').classList.toggle('hide', !(a && ['authorized', 'pending', 'paused'].includes(a.status)));
  };
  C.pag.planos().then(info => { $('#asPl').innerHTML = C.planosHTML(info); if (info.pagamento_ativo) C.pag.verificar().then(mostrar).catch(() => { $('#asSt').textContent = ''; }); else $('#asSt').textContent = ''; })
    .catch(e => { $('#asPl').innerHTML = `<p class="cnt">${esc(e.message || 'Sem conexão.')}</p>`; $('#asSt').textContent = ''; });
  $('#accPn').onclick = async ev => {
    const pl = ev.target.closest('[data-plano]'), b = ev.target.closest('[data-as]');
    if (pl) {
      const modo = C.pag.modo();
      pl.disabled = true; m.textContent = modo === 'play' ? 'Abrindo o Google Play…' : modo === 'pix' ? 'Gerando o Pix…' : 'Abrindo o Mercado Pago…';
      try {
        const r = await C.pag.assinar(pl.dataset.plano);
        if (PLAYC) { const j = await C.pag.verificar(); mostrar(j); render(true); m.textContent = 'Assinatura confirmada. Obrigado!'; }
        else if (r && r.pix) m.textContent = r.informado ? 'Pagamento por Pix informado. O acesso é estendido assim que o pagamento for conferido.' : '';
        else m.textContent = 'Conclua o pagamento no Mercado Pago. A liberação é automática; se demorar, toque em "Já paguei — verificar".';
      }
      catch (e) { m.textContent = e.message || String(e); }
      pl.disabled = false; return;
    }
    if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.as === 'verificar') { m.textContent = PLAYC ? 'Consultando o Google Play…' : 'Consultando pagamentos…'; const j = await C.pag.verificar(); mostrar(j); m.textContent = j.creditados ? 'Pagamento confirmado.' : 'Nenhum pagamento novo aprovado. Pix é liberado após a conferência; a validade acima já mostra o que foi confirmado.'; render(true); }
      if (b.dataset.as === 'cancelar' && PLAYC) { await C.pag.cancelar(); m.textContent = 'Abrimos as assinaturas da Play Store.'; b.disabled = false; return; }
      if (b.dataset.as === 'cancelar') {
        if (!confirm('Cancelar a renovação automática? Seu acesso continua até ' + $('#asAte').textContent + '.')) { b.disabled = false; return; }
        m.textContent = 'Cancelando…'; await C.pag.cancelar(); mostrar(await C.pag.verificar()); m.textContent = 'Renovação cancelada. Nada mais será cobrado.';
      }
    } catch (e) { m.textContent = e.message || String(e); }
    b.disabled = false;
  };
}
/* ---------- excluir conta (exigência da Play Store) ---------- */
function openExcluir() {
  $('#accPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Excluir conta</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 10px">Isto apaga definitivamente sua conta (${esc(C.email || '')}), seu perfil, favoritos e histórico de assinatura. Se você for o único usuário do seu espaço, as marcações (situação, resultado e observações) também são apagadas. Não dá para desfazer.</p>
  <p class="og" style="margin:0 0 10px">${PLAYC ? '<b>Assinatura do Google Play:</b> excluir a conta não cancela a cobrança. Cancele antes em Play Store › Pagamentos e assinaturas.' : 'Se houver assinatura no Mercado Pago, a renovação automática é cancelada junto.'}</p>
  <p class="og" style="margin:0 0 6px">Antes de excluir, se quiser guardar suas marcações, use Mais › Backup das marcações.</p>
  <label class="lf"><span>Digite EXCLUIR para confirmar</span><input id="exC" type="text" autocomplete="off" autocapitalize="characters"></label>
  ${PLAYC ? '<button class="btn full mt" data-act="cdelplay">Abrir assinaturas da Play Store</button>' : ''}
  <button class="btn full mt" data-act="cdelok" style="border-color:rgba(255,122,92,.6);color:#ff9d85">Excluir minha conta</button><p class="msg" id="exM" role="status"></p>`;
  $('#acc').classList.add('op'); history.pushState({ v: S.view, sheet: 'acc' }, '', location.hash);
}
async function doExcluir() {
  const v = $('#exC').value.trim().toUpperCase(), m = $('#exM');
  if (v !== 'EXCLUIR') { m.textContent = 'Digite EXCLUIR para confirmar.'; return; }
  m.textContent = 'Excluindo…';
  try {
    const j = await C.pag.excluirConta(v);
    m.textContent = j.aviso_play ? 'Conta excluída. Lembre-se de cancelar a assinatura na Play Store.' : 'Conta excluída.';
    setTimeout(() => location.reload(), 2500);
  } catch (e) { m.textContent = e.message || String(e); }
}
async function saveRenew() {
  const k = $('#rk').value.trim(), m = $('#rkM'); if (!k) { m.textContent = 'Informe a chave.'; return; }
  m.textContent = 'Aguarde…';
  try { const v = await C.renovar(k); closeSheets(); render(true); toast('Assinatura renovada até ' + new Date(v).toLocaleDateString('pt-BR')); }
  catch (e) { m.textContent = e.message || String(e); }
}

/* ---------- administração: chaves e usuários (somente admin) ---------- */
const fdia = s => s ? new Date(s).toLocaleDateString('pt-BR') : '';
const msgChave = (ks, dias) => `Olá! ${ks.length > 1 ? 'Suas chaves' : 'Sua chave'} de registro do Painel de Pregões (${dias} dias):\n\n${ks.join('\n')}\n\nComo ativar: abra o app, toque em "Tenho uma chave de registro", digite a chave, seu nome, e-mail e uma senha.\nO prazo começa a contar na ativação.`;
function vAdmin() {
  if (!(NUVEM && C.user && C.isAdmin())) return `${top('Administração', '', 'mais')}<div class="empty">Somente administradores.</div>${sig()}`;
  return `${top('Administração', 'usuários, chaves de registro e equipe', 'mais')}
  <div class="card"><h2>Gerar chave de registro</h2>
   <div class="pk" id="admDias">${[[30, '30 dias'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano']].map(([d, t], i) => `<button data-adias="${d}" class="${i === 0 ? 'on' : ''}">${t}</button>`).join('')}</div>
   <label class="lf mt"><span>Cliente / anotação (nome, telefone, Pix recebido…)</span><input id="admCli" type="text" maxlength="120" autocomplete="off"></label>
   <label class="lf"><span>Quantidade</span><input id="admQtd" type="number" min="1" max="20" value="1" inputmode="numeric"></label>
   <button class="btn pri full" data-act="agerar">Gerar</button>
   <div id="admNovas"></div></div>
  <div class="card"><h2>Pix a confirmar<small id="admPc"></small></h2><p class="cnt" style="margin:0 0 8px">Confira no PicPay se o valor caiu antes de aprovar. Aprovar estende o acesso do cliente pelo período do plano.</p><div id="admP" class="admL"><div class="empty">Carregando…</div></div></div>
  <div class="card"><h2>Usuários<small id="admUc"></small></h2><div id="admU" class="admL"><div class="empty">Carregando…</div></div></div>
  <div class="card"><h2>Chaves<small id="admKc"></small></h2><div id="admK" class="admL"><div class="empty">Carregando…</div></div></div>
  <p class="cnt" style="margin-top:12px">Equipe: quem está na sua equipe compartilha situação, resultado e observações com você. Clientes avulsos têm marcações próprias. Favoritos são sempre individuais.</p>${sig()}`;
}
async function admCarregar() {
  try {
    const [U, K, P] = await Promise.all([C.adm.usuarios(), C.adm.chaves(), C.adm.pixPedidos().catch(() => [])]);
    const me = C.perfil || {}, nomeDe = Object.fromEntries(U.map(u => [u.id, u.nome || u.email]));
    const agora = new Date();
    const sit = u => !u.ativo ? ['Bloqueado', 's3'] : u.valido_ate && new Date(u.valido_ate) <= agora ? ['Vencido', 's4'] : u.valido_ate ? [`Até ${fdia(u.valido_ate)}`, 's1'] : ['Sem vencimento', 's2'];
    const el = $('#admU'); if (!el) return;
    const emailDe = Object.fromEntries(U.map(u => [u.id, u.email]));
    const ST_PIX = { aguardando: ['QR gerado', 's4'], informado: ['Cliente informou pagamento', 's1'], aprovado: ['Aprovado', 's2'], recusado: ['Recusado', 's3'] };
    const abertos = P.filter(p => p.status === 'informado' || p.status === 'aguardando');
    const recentes = P.filter(p => p.status === 'aprovado' || p.status === 'recusado').slice(0, 10);
    const hora = t => t ? new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    $('#admPc').textContent = `${P.filter(p => p.status === 'informado').length} informado(s)`;
    $('#admP').innerHTML = [...abertos.sort((a, b) => (a.status === 'informado' ? 0 : 1) - (b.status === 'informado' ? 0 : 1)), ...recentes].map(p => {
      const [st, cl] = ST_PIX[p.status] || [p.status, 's3'], aberto = p.status === 'informado' || p.status === 'aguardando';
      return `<div class="admI"><div class="admH"><b>${esc(Number(p.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }))} · ${esc(p.plano)}</b><span class="pill ${cl}">${esc(st)}</span></div>
      <p>${esc(nomeDe[p.user_id] || '—')} · ${esc(emailDe[p.user_id] || '')}<br>Pedido ${esc(p.txid)} · gerado ${hora(p.criado_em)}${p.informado_em ? ' · informado ' + hora(p.informado_em) : ''}${p.decidido_em ? ' · decidido ' + hora(p.decidido_em) : ''}</p>
      ${aberto ? `<div class="admB"><button class="chip" data-act="pixok" data-id="${p.id}" data-valor="${esc(p.valor)}" data-quem="${esc(emailDe[p.user_id] || '')}">Aprovar e liberar</button><button class="chip" data-act="pixno" data-id="${p.id}">Recusar</button></div>` : ''}</div>`;
    }).join('') || '<div class="empty">Nenhum pedido de Pix.</div>';
    $('#admUc').textContent = `${U.length} · ${U.filter(u => u.ativo && (!u.valido_ate || new Date(u.valido_ate) > agora)).length} com acesso`;
    el.innerHTML = U.map(u => {
      const [st, cl] = sit(u), eq = u.espaco === me.espaco, eu = u.id === me.id;
      return `<div class="admI"><div class="admH"><b>${esc(u.nome || '—')}${u.papel === 'admin' ? ' · admin' : ''}</b><span class="pill ${cl}">${esc(st)}</span></div>
      <p>${esc(u.email)} · ${eq ? 'na sua equipe' : 'marcações próprias'}</p>
      ${eu ? '' : `<div class="admB"><button class="chip" data-act="umais" data-id="${u.id}" data-ate="${esc(u.valido_ate || '')}" data-dias="30">+30 dias</button><button class="chip" data-act="umais" data-id="${u.id}" data-ate="${esc(u.valido_ate || '')}" data-dias="365">+1 ano</button>${u.valido_ate ? `<button class="chip" data-act="uilim" data-id="${u.id}">Sem vencimento</button>` : ''}<button class="chip" data-act="uteam" data-id="${u.id}" data-on="${eq ? 1 : 0}">${eq ? 'Tirar da equipe' : 'Pôr na equipe'}</button><button class="chip" data-act="upass" data-id="${u.id}" data-email="${esc(u.email)}">Nova senha</button><button class="chip" data-act="ublock" data-id="${u.id}" data-on="${u.ativo ? 1 : 0}">${u.ativo ? 'Bloquear' : 'Desbloquear'}</button></div>`}</div>`;
    }).join('') || '<div class="empty">Nenhum usuário.</div>';
    const livres = K.filter(k => !k.usada_por && !k.cancelada).length;
    $('#admKc').textContent = `${K.length} · ${livres} disponíve${livres === 1 ? 'l' : 'is'}`;
    $('#admK').innerHTML = K.map(k => {
      const st = k.cancelada ? ['Cancelada', 's3'] : k.usada_por ? [`Usada por ${nomeDe[k.usada_por] || '—'} em ${fdia(k.usada_em)}`, 's2'] : ['Disponível', 's1'];
      return `<div class="admI"><div class="admH"><code>${esc(k.chave)}</code><span class="pill ${st[1]}">${esc(st[0])}</span></div>
      <p>${k.dias} dias · criada em ${fdia(k.criada_em)}${k.cliente ? ' · ' + esc(k.cliente) : ''}</p>
      ${!k.usada_por && !k.cancelada ? `<div class="admB"><button class="chip" data-act="acopy1" data-chave="${esc(k.chave)}">Copiar</button><button class="chip" data-act="acancel" data-chave="${esc(k.chave)}">Cancelar</button></div>` : ''}</div>`;
    }).join('') || '<div class="empty">Nenhuma chave gerada ainda.</div>';
  } catch (e) { const el = $('#admU'); if (el) el.innerHTML = `<div class="empty">Não foi possível carregar: ${esc(e.message || e)}</div>`; }
}
async function admGerar() {
  const dias = +((document.querySelector('#admDias .on') || {}).dataset || {}).adias || 30, qtd = Math.min(20, Math.max(1, +$('#admQtd').value || 1)), cli = $('#admCli').value.trim();
  const out = $('#admNovas'); out.innerHTML = '<p class="msg">Gerando…</p>';
  try {
    const ks = await C.adm.gerar(qtd, dias, cli);
    out.innerHTML = `<div class="admNew"><p class="og" style="margin:12px 0 8px">${ks.length} chave${ks.length > 1 ? 's' : ''} de ${dias} dias${cli ? ' · ' + esc(cli) : ''}:</p>${ks.map(k => `<code>${esc(k)}</code>`).join('')}
    <div class="btns mt"><button class="btn" data-act="acopy">Copiar</button><button class="btn pri" data-act="ashare" data-dias="${dias}">Enviar (WhatsApp…)</button></div></div>`;
    $('#admCli').value = ''; admCarregar();
  } catch (e) { out.innerHTML = `<p class="msg">${esc(e.message || e)}</p>`; }
}
async function admAcao(fn, ok) { try { await fn(); toast(ok); admCarregar(); } catch (e) { toast(e.message || String(e)); } }
function openPassAdm(id, email) {
  $('#accPn').innerHTML = `<div class="grab"><h2 style="font-size:20px;margin-top:10px">Senha provisória</h2><span class="sp"></span><button class="ib" data-act="dclose" aria-label="Fechar">${SVG(IC.x)}</button></div>
  <p class="og" style="margin:0 0 6px">${esc(email)} — informe a nova senha e passe para o usuário. Ele pode trocá-la depois em Mais › Alterar senha.</p>
  <input type="hidden" id="upId" value="${esc(id)}">
  <label class="lf"><span>Nova senha (mín. 8 caracteres)</span><input id="up1" type="text" autocomplete="off" minlength="8"></label>
  <button class="btn pri full mt" data-act="upsave">Definir senha</button><p class="msg" id="upM" role="status"></p>`;
  $('#acc').classList.add('op'); history.pushState({ v: S.view, sheet: 'acc' }, '', location.hash);
}
async function savePassAdm() {
  const p = $('#up1').value, m = $('#upM'); if (p.length < 8) { m.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
  m.textContent = 'Salvando…';
  try { await C.adm.redefinirSenha($('#upId').value, p); closeSheets(); toast('Senha provisória definida'); }
  catch (e) { m.textContent = e.message || String(e); }
}

/* ---------- eventos ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target.closest('[data-tab],[data-go],[data-k],[data-act],[data-grp],[data-day],[data-jump],[data-org],[data-url],[data-st],[data-vn],[data-f],[data-h],[data-s],[data-close],[data-adias],[data-kwdel],[data-item],[data-pick],[data-pre]');
  if (!t) return;
  const d = t.dataset;
  if (d.close !== undefined) { closeSheets(); return; }
  if (d.tab) { closeSheets(); go(d.tab); return; }
  if (d.go) { go(d.go); return; }
  if (d.grp !== undefined) { S.grp = d.grp; store.set('pp-grp', S.grp); S.Q.uf = ''; render(); return; }
  if (d.day || d.jump) {
    const k = d.day || d.jump; if (d.day) go('agenda');
    const el = document.getElementById('d' + k); if (el) el.scrollIntoView({ block: 'start', behavior: d.jump ? 'smooth' : 'auto' }); else toast('Sem processos nesse dia');
    return;
  }
  if (d.org) { S.Q = { ...S.Q, q: d.org, uf: '', mod: '', st: '', fav: false }; go('processos'); return; }
  if (d.url) { N.openUrl(d.url); return; }
  if (d.st) { const on = !t.classList.contains('on'); $('#dst').querySelectorAll('button').forEach(b => b.classList.remove('on')); if (on) t.classList.add('on'); setEd({ st: on ? d.st : '' }); return; }
  if (d.vn) { const on = !t.classList.contains('on'); $('#dvn').querySelectorAll('button').forEach(b => b.classList.remove('on')); if (on) t.classList.add('on'); setEd({ vn: on ? d.vn : '' }); return; }
  if (d.f) { doExport(d.f); return; }
  if (d.h) { const h = +d.h; CFG.hrs = CFG.hrs.includes(h) ? CFG.hrs.filter(x => x !== h) : [...CFG.hrs, h].sort((a, b) => b - a); t.classList.toggle('on'); saveCfg(); return; }
  if (d.s) { const s = d.s; CFG.sts = CFG.sts.includes(s) ? CFG.sts.filter(x => x !== s) : [...CFG.sts, s]; t.classList.toggle('on'); saveCfg(); return; }
  if (d.item) { openItem(d.item); return; }
  if (d.pick !== undefined) { const i = d.pick === '' ? null : +d.pick; await PR.escolher(S.itK, i); MC.delete(S.itK); openItem(S.itK, ($('#itQ') || {}).value || ''); S.dirty = true; return; }
  if (d.pre) { const [a, b] = d.pre.split('|'); aplicaPer(a, b); return; }
  if (d.k) { closeSheets(true); openDet(d.k); return; }
  if (d.kwdel !== undefined) { const l = [...kwList()], [x] = l.splice(+d.kwdel, 1); kwDefinir(l); if (x) toast(`“${x}” removida`); return; }
  if (d.adias) { document.querySelectorAll('#admDias button').forEach(x => x.classList.toggle('on', x === t)); return; }
  const a = d.act;
  if (a.startsWith('v:')) { go(a.slice(2)); return; }
  switch (a) {
    case 'fav': S.Q.fav = !S.Q.fav; renderList(); break;
    case 'past': S.Q.past = !S.Q.past; renderList(); break;
    case 'clear': S.Q = { q: '', uf: '', mod: '', st: '', fav: false, past: false, sort: S.Q.sort, de: '', ate: '' }; render(); break;
    case 'per': openPer(); break;
    case 'perok': aplicaPer($('#qDe').value, $('#qAte').value); break;
    case 'perclr': aplicaPer('', ''); break;
    case 'pclr': perEmpDefinir('', ''); break;
    case 'kwimp': $('#fKw').click(); break;
    case 'kwexp': kwExportar(); break;
    case 'kwclr': if (confirm(`Remover as ${kwList().length} palavras-chave?`)) { kwDefinir([]); toast('Palavras-chave removidas'); } break;
    case 'plimp': $('#fPl').click(); break;
    case 'plok': { const lin = PR.linhasDe(PLimp.abas[PLimp.a], PLimp.map); const r = await PR.importar(PLimp.nome, lin); PLc = await PR.planilha(); MC.clear(); closeSheets(); render(true); toast(`${nfmt(r.n)} produtos ${r.substituiu ? 'atualizados' : 'importados'} na NOSSA PLANILHA`); carregarItens(true); break; }
    case 'plrm': { const f = PLc.fontes.find(x => x.id === d.id); if (f && confirm(`Remover “${f.nome}” da NOSSA PLANILHA?`)) { await PR.removerFonte(d.id); PLc = await PR.planilha(); MC.clear(); render(true); toast('Arquivo removido'); } break; }
    case 'pexp': exportarCruzamento(); break;
    case 'pload': carregarItens(); break;
    case 'pf': S.P.f = d.v; S.P.lim = 60; render(true); break;
    case 'pk': S.P.k = null; render(true); break;
    case 'pqx': S.P.q = ''; render(true); break;
    case 'pmais': S.P.lim += 60; render(true); break;
    case 'ditens': { const k = S.det; closeSheets(true); S.P = { ...S.P, k, f: 'todos', q: '', lim: 400 }; go('produtos'); carregarItens(); break; }
    case 'qx': S.Q.q = ''; render(); break;
    case 'dclose': closeSheets(); break;
    case 'dfav': { const k = S.det; if (FAV[k]) delete FAV[k]; else FAV[k] = 1; store.set('pp-fav', FAV); if (NUVEM) C.pushFav(k, !!FAV[k]); t.classList.toggle('on'); S.dirty = true; scheduleSoon(); toast(FAV[k] ? 'Adicionado aos favoritos' : 'Removido dos favoritos'); break; }
    case 'dshare': {
      const r = D.find(x => key(x) === S.det); if (!r) break;
      const txt = `${r.n} — ${r.org} (${r.uf})\nEncerra: ${fd(r.df)} às ${ft(r.df)}\nModalidade: ${r.mod} · Portal: ${r.pt}\nValor estimado: ${r.val ? brl(r.val) : '—'}\nObjeto: ${r.obj}`;
      const res = await N.shareText(`${r.n} — ${r.org}`, txt, r.lp || undefined); if (res === 'copied') toast('Resumo copiado'); break;
    }
    case 'import': $('#fXlsx').click(); break;
    case 'export': openExp(); break;
    case 'copy': copyTable(); break;
    case 'backup': backup(); break;
    case 'restore': $('#fJson').click(); break;
    case 'reset':
      if (confirm('Voltar aos dados originais do app? A planilha importada será descartada (as marcações continuam).')) { store.del('pp-data'); BASE = window.PREGOES_DATA || []; compor(); meta = { ...META0 }; scheduleSoon(); go('painel'); toast('Dados originais restaurados'); }
      break;
    case 'ntest': if (!N.notif.available) { toast('Disponível no app instalado no Android'); break; } if (await N.notif.ensurePermission()) { await N.notif.test(); toast('Notificação de teste em 3 segundos'); } else toast('Permita as notificações nas configurações do Android'); break;
    case 'tcopy': { const tx = `TERMOS DE LICENÇA DE USO — ${APP.nome.toUpperCase()}\nVersão ${APP.termosV} · ${APP.termosData}\n\n` + TERMOS.map(([a, b], i) => `${i + 1}. ${a}. ${b}`).join('\n\n') + `\n\n${AVISO}\n\n© 2026 ${APP.titular}. Todos os direitos reservados.`; toast(await N.copy(tx) ? 'Termos copiados' : 'Não foi possível copiar'); break; }
    case 'taccept': tosAccept(); break;
    case 'tread': $('#tos').classList.remove('op'); go('sobre'); break;
    case 'csync': C.load(true); toast('Sincronizando…'); break;
    case 'ecnpj': consultarCnpj(); break;
    case 'esave': salvarEmpresa(); break;
    case 'kwadd': kwAdicionar(); break;
    case 'kwbusca': pesquisarOport(); atualizaProg(); break;
    case 'cpass': openPass(); break;
    case 'crenew': openRenew(); break;
    case 'cdel': openExcluir(); break;
    case 'cdelok': doExcluir(); break;
    case 'cdelplay': C.pag.cancelar(); break;
    case 'cnome': openNome(); break;
    case 'nsave': saveNome(); break;
    case 'rsave': saveRenew(); break;
    case 'agerar': admGerar(); break;
    case 'acopy': { const ks = [...document.querySelectorAll('#admNovas code')].map(e => e.textContent); toast(await N.copy(ks.join('\n')) ? 'Chave copiada' : 'Não foi possível copiar'); break; }
    case 'ashare': { const ks = [...document.querySelectorAll('#admNovas code')].map(e => e.textContent); await N.shareText('Chave do Painel de Pregões', msgChave(ks, +t.dataset.dias)); break; }
    case 'acancel': if (confirm(`Cancelar a chave ${t.dataset.chave}? Ela não poderá mais ser usada.`)) admAcao(() => C.adm.cancelar(t.dataset.chave), 'Chave cancelada'); break;
    case 'ublock': admAcao(() => C.adm.alterar(t.dataset.id, { ativo: t.dataset.on !== '1' }), t.dataset.on === '1' ? 'Usuário bloqueado' : 'Usuário desbloqueado'); break;
    case 'uteam': admAcao(() => C.adm.alterar(t.dataset.id, { espaco: t.dataset.on === '1' ? t.dataset.id : C.perfil.espaco }), t.dataset.on === '1' ? 'Tirado da equipe (marcações próprias)' : 'Adicionado à equipe (compartilha as marcações)'); break;
    case 'umais': { const base = t.dataset.ate && new Date(t.dataset.ate) > new Date() ? new Date(t.dataset.ate) : new Date(); base.setDate(base.getDate() + (+t.dataset.dias)); admAcao(() => C.adm.alterar(t.dataset.id, { valido_ate: base.toISOString() }), `Validade estendida até ${base.toLocaleDateString('pt-BR')}`); break; }
    case 'uilim': if (confirm('Deixar este usuário sem data de vencimento (equipe interna)?')) admAcao(() => C.adm.alterar(t.dataset.id, { valido_ate: null }), 'Sem vencimento'); break;
    case 'upass': openPassAdm(t.dataset.id, t.dataset.email); break;
    case 'upsave': savePassAdm(); break;
    case 'pixok': if (confirm(`Confirmar que R$ ${Number(t.dataset.valor).toFixed(2).replace('.', ',')} de ${t.dataset.quem} caiu no PicPay e liberar o acesso?`)) admAcao(() => C.adm.pixDecidir(t.dataset.id, true), 'Pix aprovado. Acesso liberado'); break;
    case 'pixno': if (confirm('Recusar este pedido de Pix? O cliente não terá o acesso estendido.')) admAcao(() => C.adm.pixDecidir(t.dataset.id, false), 'Pedido recusado'); break;
    case 'acopy1': toast(await N.copy(t.dataset.chave) ? 'Chave copiada' : 'Não foi possível copiar'); break;
    case 'psave': savePass(); break;
    case 'cout':
      if (confirm('Sair da conta neste aparelho? As marcações continuam salvas na nuvem.')) {
        await C.signOut();
        limparLocal();
        closeSheets(); go('painel'); scheduleSoon();
        C.showLogin(entrouNaNuvem);
      }
      break;
  }
});
document.addEventListener('input', ev => {
  const id = ev.target.id;
  if (id === 'q') { S.Q.q = ev.target.value; clearTimeout(S._qt); S._qt = setTimeout(renderList, 120); return; }
  if (id === 'pq') { S.P.q = ev.target.value; clearTimeout(S._pt); S._pt = setTimeout(() => { S.P.lim = 60; render(true); const e = $('#pq'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }, 250); return; }
  if (id === 'itQ') { const v = ev.target.value; clearTimeout(S._iq); S._iq = setTimeout(() => { openItem(S.itK, v); const e = $('#itQ'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }, 250); return; }
  if (id === 'eCnpj') { const v = fmtCnpj(ev.target.value); if (v !== ev.target.value) ev.target.value = v; return; }
  if (id === 'dob') { const v = ev.target.value; clearTimeout(S._ot); S._ot = setTimeout(() => setEd({ obs: v }), 400); }
});
document.addEventListener('change', async ev => {
  const id = ev.target.id, v = ev.target.value;
  const map = { fuf: 'uf', fmod: 'mod', fst: 'st', fsort: 'sort' };
  if (map[id]) { S.Q[map[id]] = v || (id === 'fsort' ? 'df' : ''); renderList(); return; }
  if (id === 'cOn') { CFG.on = ev.target.checked; saveCfg(); if (CFG.on && N.notif.available) { const ok = await N.notif.ensurePermission(); if (!ok) { CFG.on = false; ev.target.checked = false; store.set('pp-cfg', CFG); toast('Permita as notificações nas configurações do Android'); } } setTimeout(() => render(true), 900); return; }
  if (id === 'cFav') { CFG.fav = ev.target.checked; saveCfg(); return; }
  if (id === 'pDe' || id === 'pAte') { perEmpDefinir($('#pDe').value, $('#pAte').value); return; }
  if (id === 'fKw' && ev.target.files.length) { await kwImportar(ev.target.files[0]); ev.target.value = ''; return; }
  if (id === 'fPl' && ev.target.files.length) { await plArquivo(ev.target.files[0]); ev.target.value = ''; return; }
  if (id === 'plAba') { PLimp.a = +v; PLimp.map = { ...PLimp.abas[PLimp.a].map }; openPlMap(); return; }
  if (ev.target.dataset && ev.target.dataset.plk) { const k = ev.target.dataset.plk; if (v === '') delete PLimp.map[k]; else PLimp.map[k] = +v; openPlMap(); return; }
  if (id === 'kwEq') { CFG.kwEquipe = ev.target.checked; saveCfg(); compor(); render(true); return; }
  if (id === 'cEx') { CFG.exact = ev.target.checked; saveCfg(); if (CFG.exact && N.notif.available && !(await N.notif.exactGranted())) { toast('Ative “Alarmes e lembretes” para o app'); N.notif.openExactSettings(); } return; }
  if (id === 'fXlsx' && ev.target.files.length) { await importFiles([...ev.target.files]); ev.target.value = ''; return; }
  if (id === 'fJson' && ev.target.files.length) { await restore(ev.target.files[0]); ev.target.value = ''; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); if (e.key === 'Enter' && ['q', 'pq', 'itQ'].includes(e.target.id)) e.target.blur(); if (e.key === 'Enter' && e.target.id === 'kwIn') { e.preventDefault(); kwAdicionar(); } if (e.key === 'Enter' && e.target.id === 'eCnpj') { e.preventDefault(); consultarCnpj(); } });

function back() {
  if (closeSheets()) return true;
  if (SUB.includes(S.view)) { go('mais', { noHist: true }); return true; }
  if (S.view !== 'painel') { go('painel', { noHist: true }); return true; }
  return false;
}
window.addEventListener('popstate', e => {
  if (document.querySelector('.sheet.op')) { closeSheets(true); return; }
  const v = (e.state && e.state.v) || location.hash.slice(1) || 'painel';
  if (v !== S.view) go(v, { noHist: true });
});
N.onBack(back);
N.notif.onTap(k => { if (!D.find(x => key(x) === k)) return; go('agenda', { noHist: true }); setTimeout(() => openDet(k), 80); });

/* relógio */
function tick() {
  const h = $('#heroCd');
  if (h) { const { r } = nextOne(); if (r) { const ms = msLeft(r); h.textContent = cdTxt(ms); h.className = 'cd ' + cdCls(ms); } }
  const c = $('#detCd'), r = S.det && D.find(x => key(x) === S.det);
  if (c && r) { const ms = msLeft(r); c.className = 'cdl ' + cdCls(ms); c.querySelector('b').textContent = cdTxt(ms); }
  dot();
}
setInterval(tick, 30000);
N.onResume(() => { if (!document.querySelector('.sheet.op')) render(true); else tick(); if (NUVEM) C.resume(); if (NUVEM && C.user && opVelho()) pesquisarOport(true); });

/* início */
Promise.all([PR.planilha(), PR.escolhas(), PR.cacheItens()]).then(([p]) => { PLc = p; MC.clear(); if (S.view === 'produtos') { render(true); carregarItens(true); } });
const h0 = location.hash.slice(1); if (V[h0]) S.view = h0;
history.replaceState({ v: S.view }, '', '#' + S.view);
render();
setTimeout(tosShow, 350);
scheduleSoon();
if (NUVEM) C.init(cloudHooks).then(u => { if (u) entrouNaNuvem(); else C.showLogin(entrouNaNuvem); render(true); });
window.__PP = { S, go, openDet, openItem, get PLc() { return PLc; }, filt, reminderList, get D() { return D; }, get ED() { return ED; }, get FAV() { return FAV; } };
})();
