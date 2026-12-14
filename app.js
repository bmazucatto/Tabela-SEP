import { criarStore } from "./store.js";
import { SEED_JOGOS, SEED_TABELA } from "./seed.js";

const CORES = { palmeiras: ["#006437", "#fff"], flamengo: ["#c8102e", "#111"], cruzeiro: ["#0033a0", "#fff"], chapecoense: ["#00843d", "#fff"],
  estudiantes: ["#d71920", "#fff"], coritiba: ["#00563f", "#fff"], gremio: ["#0d80bf", "#111"], corinthians: ["#111", "#fff"], "sao-paulo": ["#d9001b", "#fff"],
  santos: ["#111", "#fff"], fluminense: ["#7a0f2f", "#fff"], botafogo: ["#111", "#fff"], vasco: ["#111", "#fff"], internacional: ["#c8102e", "#fff"],
  bahia: ["#0b4ea2", "#fff"], "atletico-mg": ["#111", "#fff"], "athletico-pr": ["#c8102e", "#111"], bragantino: ["#e5e5e5", "#c8102e"], mirassol: ["#f5c400", "#0a6b2f"],
  vitoria: ["#c8102e", "#111"], remo: ["#0a2a6b", "#fff"], juventus: ["#7a1f3d", "#fff"], "sao-bernardo": ["#f5c400", "#111"], capivariano: ["#e30613", "#fff"],
  novorizontino: ["#f5c400", "#111"], primavera: ["#0a4ea2", "#fff"], "botafogo-sp": ["#d9001b", "#fff"], ferroviaria: ["#7a0f2f", "#fff"], portuguesa: ["#d9001b", "#0a6b2f"],
  noroeste: ["#d9001b", "#fff"], guarani: ["#0a6b2f", "#fff"], "boca-juniors": ["#0a2a6b", "#f5c400"] };
const QUEM = ["pai", "filho"];
const S = { partidas: {}, palp: {}, times: {}, cfg: { pai: "Pai", filho: "Filho" }, tabelaFixa: null, dados: { campeonatos: [] },
  view: "inicio", albumDe: null, camp: null, rod: {}, soPal: false, tcamp: null, rcomp: "Todos", ok: false, store: null };
let eu = ler("verdao-eu") || "pai";
let instalar = null;

function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const slug = n => String(n || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "time";
const nome = q => S.cfg[q] || (q === "pai" ? "Pai" : "Filho");
const inicio = j => new Date((j.data || "2100-01-01") + "T" + (j.hora || "00:00") + ":00-03:00");
const fechado = j => !!j.fim || Date.now() >= inicio(j).getTime();
const temPlacar = j => j.gc != null && j.gf != null;
const ehPal = n => slug(n) === "palmeiras";
const isPal = j => ehPal(j.casa) || ehPal(j.fora);
const palLado = j => ehPal(j.casa) ? "casa" : "fora";
const outro = l => l === "casa" ? "fora" : "casa";
const adv = j => palLado(j) === "casa" ? j.fora : j.casa;
const gp = j => palLado(j) === "casa" ? j.gc : j.gf;
const ga = j => palLado(j) === "casa" ? j.gf : j.gc;
const ordenar = l => l.sort((a, b) => (inicio(a) - inicio(b)) || ((a.ordem || 0) - (b.ordem || 0)) || String(a.casa).localeCompare(b.casa));
const todas = () => ordenar(Object.values(S.partidas));
const doPal = () => todas().filter(isPal);
const pendente = j => !j.fim && inicio(j).getTime() > Date.now() - 4 * 36e5; // ainda vai acontecer ou está acontecendo
const campDe = id => S.dados.campeonatos.find(c => c.id === id) || { id, nome: id || "Outros", formato: "mata", temporada: 0 };
const campNome = j => campDe(j.camp).nome;
function fmt(j, curto) {
  if (!j.data) return "data a definir";
  const d = inicio(j);
  const dia = d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: curto ? "2-digit" : "short", timeZone: "America/Sao_Paulo" }).replace(".", "");
  return dia + (j.hora ? " · " + j.hora : "");
}
function falta(j) {
  const ms = inicio(j) - Date.now(); if (ms <= 0) return "";
  const h = Math.floor(ms / 36e5), d = Math.floor(h / 24);
  if (d >= 2) return `faltam ${d} dias`; if (d === 1) return "é amanhã"; if (h >= 1) return `faltam ${h}h`; return "começa já já";
}
function crest(n, cls = "") {
  const s = slug(n), t = S.times[s];
  if (t && t.img && /^data:image\//.test(t.img)) return `<span class="crest has ${cls}"><img alt="" src="${esc(t.img)}"></span>`;
  const c = CORES[s] || ["#6b7a72", "#fff"];
  const ini = String(n || "?").split(/[\s-]+/).filter(Boolean).map(w => w[0]).join("").slice(0, 3).toUpperCase();
  return `<span class="crest ${cls}" style="background:${c[0]};color:${c[1]}">${esc(ini)}</span>`;
}
const resultado = j => !temPlacar(j) || !isPal(j) ? null : gp(j) > ga(j) ? "V" : gp(j) < ga(j) ? "D" : "E";
function mesmoNome(a, b) { const x = slug(a), y = slug(b); if (!x || !y || x === "time" || y === "time") return false; return x === y || (x.length >= 4 && y.includes(x)) || (y.length >= 4 && x.includes(y)); }

/* ---------- pontuação do bolão (palpite guardado do ponto de vista do Palmeiras: gp × ga) ---------- */
function pontos(j, p) {
  if (!j.fim || !p || p.gp == null || !temPlacar(j) || !isPal(j)) return null;
  let pt = 0, exato = false, art = false;
  if (p.gp === gp(j) && p.ga === ga(j)) { pt = 3; exato = true; }
  else if (Math.sign(p.gp - p.ga) === Math.sign(gp(j) - ga(j))) pt = 1;
  if (p.autor && (j.gols || []).some(g => g.lado === palLado(j) && !g.contra && mesmoNome(g.autor, p.autor))) { pt += 2; art = true; }
  return { pt, exato, art };
}
function resumoBolao(camp) {
  const r = {}; QUEM.forEach(q => r[q] = { tot: 0, exatos: 0, art: 0, palp: 0, seq: 0, melhorSeq: 0, final: false });
  for (const j of doPal()) {
    if (camp !== "Todos" && j.camp !== camp) continue;
    for (const q of QUEM) {
      const p = S.palp[j.id + "_" + q]; if (p && p.gp != null) r[q].palp++;
      const x = pontos(j, p); if (!x) { if (j.fim) r[q].seq = 0; continue; }
      const o = r[q]; o.tot += x.pt; if (x.exato) o.exatos++; if (x.art) o.art++;
      if (x.pt > 0) { o.seq++; o.melhorSeq = Math.max(o.melhorSeq, o.seq); if (/final/i.test(j.fase || "")) o.final = true; } else o.seq = 0;
    }
  }
  return r;
}
const CONQ = [
  ["1", "Na mosca", "Acertou um placar exato", o => o.exatos >= 1],
  ["3", "Vidente", "Três placares exatos", o => o.exatos >= 3],
  ["S", "Embalado", "Pontuou três jogos seguidos", o => o.melhorSeq >= 3],
  ["G", "Faro de gol", "Acertou quem marcou", o => o.art >= 1],
  ["F", "Dia de final", "Pontuou numa final", o => o.final],
  ["10", "Fiel torcedor", "Deu palpite em 10 jogos", o => o.palp >= 10]
];

/* ---------- classificação calculada pelos placares ---------- */
const pts = l => l.v * 3 + l.e;
const ordenarTabela = l => [...l].sort((a, b) => (pts(b) - pts(a)) || (b.v - a.v) || ((b.gp - b.gc) - (a.gp - a.gc)) || (b.gp - a.gp) || a.t.localeCompare(b.t));
function classificacao(c) {
  if (c.tabelaFixa) return S.tabelaFixa ? ordenarTabela(S.tabelaFixa.linhas) : [];
  const linhas = {}; const lin = t => linhas[t] = linhas[t] || { t, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0 };
  (c.times || []).forEach(lin);
  for (const j of Object.values(S.partidas)) {
    if (j.camp !== c.id || !j.fim || !temPlacar(j)) continue;
    const a = lin(j.casa), b = lin(j.fora); a.j++; b.j++; a.gp += j.gc; a.gc += j.gf; b.gp += j.gf; b.gc += j.gc;
    if (j.gc > j.gf) { a.v++; b.d++; } else if (j.gc < j.gf) { b.v++; a.d++; } else { a.e++; b.e++; }
  }
  return ordenarTabela(Object.values(linhas));
}

/* ---------- telas ---------- */
const ICON = {
  inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  jogos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>',
  bolao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/></svg>',
  tabela: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.5M3.5 12h.5M3.5 18h.5"/></svg>',
  craques: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 5h-5L8 10z"/></svg>'
};
const ICONQ = {
  alvo: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ff5d4e"/><circle cx="20" cy="20" r="11.5" fill="#fff"/><circle cx="20" cy="20" r="6" fill="#ff5d4e"/></svg>',
  olho: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="14" fill="#7b5cff"/><circle cx="15" cy="17" r="4" fill="#fff" opacity=".7"/><rect x="9" y="33" width="22" height="5" rx="2.5" fill="#3a2300"/></svg>',
  fogo: '<svg viewBox="0 0 40 40"><path d="M20 3c2 7 11 11 11 21a11 11 0 0 1-22 0c0-6 4-9 5-13 2 3 2 5 4 6 1-5 0-10 2-14z" fill="#ff7a2e"/><path d="M20 20c1 3 5 5 5 9a5 5 0 0 1-10 0c0-3 3-5 5-9z" fill="#ffd24a"/></svg>',
  bola: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#fff" stroke="#0d2a1b" stroke-width="2.5"/><path d="m20 13 6 4.5-2.3 7h-7.4l-2.3-7z" fill="#0d2a1b"/></svg>',
  taca: '<svg viewBox="0 0 40 40"><path d="M11 5h18v9a9 9 0 0 1-18 0z" fill="#00753f"/><path d="M11 8H5a6 6 0 0 0 6 7M29 8h6a6 6 0 0 1-6 7" stroke="#00753f" stroke-width="3" fill="none"/><path d="M17 23h6v6h-6zM12 31h16v5H12z" fill="#00753f"/></svg>',
  coracao: '<svg viewBox="0 0 40 40"><path d="M20 35S5 26 5 15a8 8 0 0 1 15-4 8 8 0 0 1 15 4c0 11-15 20-15 20z" fill="#00753f"/><path d="M14 13h4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>'
};
const NOMES = { inicio: "Início", jogos: "Jogos", bolao: "Bolão", tabela: "Tabela", craques: "Craques" };
const CONQ_ICON = ["alvo", "olho", "fogo", "bola", "taca", "coracao"];
const avatar = q => `<span class="av" style="background:var(--${q})">${esc((nome(q)[0] || "?").toUpperCase())}</span>`;
function renderNav() { $("nav").innerHTML = Object.keys(NOMES).map(v => `<button class="navb ${S.view === v ? "on" : ""}" data-v="${v}">${ICON[v]}<span>${NOMES[v]}</span></button>`).join(""); }
function renderWho() { $("who").innerHTML = QUEM.map(q => `<button data-eu="${q}" class="${q === eu ? "on" : ""}" aria-label="Sou ${esc(nome(q))}">${avatar(q)}</button>`).join(""); }
const secao = (t, extra = "") => `<div class="sec"><h2>${t}</h2>${extra}</div>`;
const chipsCamp = (ids, atual, chave, extra = []) => `<div class="chips">${extra.map(([v, n]) => `<button data-${chave}="${esc(v)}" class="${v === atual ? "on" : ""}">${esc(n)}</button>`).join("")}${ids.map(id => `<button data-${chave}="${esc(id)}" class="${id === atual ? "on" : ""}">${esc(campDe(id).nome)}</button>`).join("")}</div>`;
function campsComJogos(filtro = () => true) {
  const ids = [...new Set(todas().filter(filtro).map(j => j.camp))];
  const ordemCamp = id => { const c = campDe(id); const prox = todas().find(j => j.camp === id && !j.fim); return [-(c.temporada || 0), prox ? inicio(prox).getTime() : 9e15]; };
  return ids.sort((a, b) => { const x = ordemCamp(a), y = ordemCamp(b); return (x[0] - y[0]) || (x[1] - y[1]); });
}

function heroJogo(j) {
  if (!j) return `<div class="fig hero"><div class="fita">Álbum vazio</div><div class="vazio">Nenhum jogo do Palmeiras ainda.</div></div>`;
  const aoVivo = pendente(j) && Date.now() >= inicio(j).getTime();
  const fita = aoVivo ? `<div class="fita live">Ao vivo</div>` : j.fim ? `<div class="fita">Último jogo</div>` : `<div class="fita">Próximo jogo</div>`;
  const pl = temPlacar(j) ? `${j.gc}<i>×</i>${j.gf}` : `<span class="q">?</span><i>×</i><span class="q">?</span>`;
  const pc = palLado(j) === "casa";
  const palp = q => { const p = S.palp[j.id + "_" + q];
    return p && p.gp != null ? `<div class="palp ok">${avatar(q)}<div><b>${pc ? p.gp : p.ga} × ${pc ? p.ga : p.gp}</b>${p.autor ? `<small>gol de ${esc(p.autor)}</small>` : `<small>${esc(nome(q))}</small>`}</div></div>`
      : `<div class="palp">${avatar(q)}<div><b>?</b><small>${esc(nome(q))} não palpitou</small></div></div>`; };
  const meu = S.palp[j.id + "_" + eu];
  const botao = aoVivo ? "Atualizar placar" : j.fim ? "Ver o jogo" : meu && meu.gp != null ? "Mudar meu palpite" : "Dar meu palpite";
  return `<div class="fig hero">${fita}
    <div class="comp">${esc(campNome(j))}${j.fase ? " · " + esc(j.fase) : ""}</div>
    <div class="vs"><div class="team">${crest(j.casa)}${esc(j.casa)}</div><div class="placar">${pl}</div><div class="team">${crest(j.fora)}${esc(j.fora)}</div></div>
    <div class="info"><span class="pill">${esc(fmt(j))}</span>${j.local ? `<span class="pill">${esc(j.local)}</span>` : ""}${!aoVivo && pendente(j) && j.data ? `<span class="pill hot">${falta(j)}</span>` : ""}</div>
    <div class="palps">${palp("pai")}${palp("filho")}</div>
    <button class="cta" data-abrir="${esc(j.id)}">${botao}</button></div>`;
}
function cardJogo(j) {
  const r = j.fim ? resultado(j) : null;
  const p = S.palp[j.id + "_" + eu], x = pontos(j, p);
  const sub = x ? `<span class="pts">${esc(nome(eu))} +${x.pt}</span>` : !j.fim && !fechado(j) && !(p && p.gp != null) ? `<span class="falta">Falta seu palpite</span>` : "";
  return `<button class="fig card" data-abrir="${esc(j.id)}">${r ? `<span class="selo ${r}">${r === "V" ? "VITÓRIA" : r === "E" ? "EMPATE" : "DERROTA"}</span>` : ""}
    ${crest(adv(j), "m")}<span class="vs2">${esc(j.casa)} × ${esc(j.fora)}</span>
    <span class="sc">${temPlacar(j) ? `${j.gc} × ${j.gf}` : "– × –"}</span>
    <span class="dt">${esc(campNome(j))}${j.fase ? " · " + esc(j.fase) : ""}<br>${esc(fmt(j, true))}</span>${sub}</button>`;
}
function linhaJogo(j) {
  const pal = isPal(j), pl = temPlacar(j);
  const placar = pl ? `<span class="${j.fim ? "" : "parcial"}">${j.gc}</span><i>×</i><span class="${j.fim ? "" : "parcial"}">${j.gf}</span>` : `<i>×</i>`;
  const pen = j.penc != null && j.penf != null ? `<span class="pen">pênaltis ${j.penc} × ${j.penf}</span>` : "";
  return `<button class="lin ${pal ? "pal" : ""}" data-abrir="${esc(j.id)}">
    <span class="t1">${esc(j.casa)}${crest(j.casa, "xs")}</span><span class="pl">${placar}</span><span class="t2">${crest(j.fora, "xs")}${esc(j.fora)}</span>
    <span class="meta">${esc(fmt(j, true))}${j.local ? " · " + esc(j.local) : ""}${pen ? " · " : ""}${pen}${!j.fim && pl ? " · em andamento" : ""}</span></button>`;
}
function dueloHtml(r) {
  const lid = r.pai.tot === r.filho.tot ? null : r.pai.tot > r.filho.tot ? "pai" : "filho";
  const lado = q => `<div class="lado">${avatar(q)}<span>${esc(nome(q))}</span>${lid === q ? `<span class="coroa">Na frente</span>` : ""}</div>`;
  return `<div class="fig duelo">${lado("pai")}<div><div style="display:flex;gap:10px;justify-content:center"><span class="n">${r.pai.tot}</span><span class="n" style="color:#c9d6cf">×</span><span class="n">${r.filho.tot}</span></div><div class="meio">${lid ? "pontos no bolão" : "empatados no bolão"}</div></div>${lado("filho")}</div>`;
}
function renderInicio() {
  const l = doPal(); const prox = l.find(pendente) || l.filter(j => j.fim).at(-1) || l.at(-1);
  const ult = l.filter(j => j.fim).reverse().slice(0, 6);
  const depois = l.filter(j => pendente(j) && j !== prox).slice(0, 6);
  $("view").innerHTML = heroJogo(prox) +
    secao("Duelo do bolão", `<button data-v="bolao">Ver tudo</button>`) + dueloHtml(resumoBolao("Todos")) +
    (depois.length ? secao("Próximos do Verdão", `<button data-v="jogos">Ver rodadas</button>`) + `<div class="rolo">${depois.map(cardJogo).join("")}</div>` : "") +
    (ult.length ? secao("Últimos jogos") + `<div class="rolo">${ult.map(cardJogo).join("")}</div>` : "") +
    `<p class="note" style="text-align:center">${S.dados.atualizado ? `Rodadas carregadas em ${esc(S.dados.atualizado.split("-").reverse().join("/"))}.` : ""}</p>`;
}
function rodadasDe(campId) {
  const m = new Map();
  for (const j of todas().filter(x => x.camp === campId)) { const k = (j.ordem ?? 0) + "|" + (j.fase || ""); if (!m.has(k)) m.set(k, { ordem: j.ordem ?? 0, fase: j.fase || "Jogos", jogos: [] }); m.get(k).jogos.push(j); }
  return [...m.values()].sort((a, b) => (a.ordem - b.ordem) || a.fase.localeCompare(b.fase));
}
function renderJogos() {
  const ids = campsComJogos();
  if (!ids.length) { $("view").innerHTML = `<div class="fig vazio" style="margin-top:16px">Nenhum jogo carregado ainda.</div>`; return; }
  if (!ids.includes(S.camp)) S.camp = ids[0];
  const c = campDe(S.camp), rods = rodadasDe(S.camp);
  let i = S.rod[S.camp];
  if (i == null || i >= rods.length) { i = rods.findIndex(r => r.jogos.some(j => !j.fim)); if (i < 0) i = rods.length - 1; S.rod[S.camp] = i; }
  const r = rods[i];
  let jogos = [...r.jogos].sort((x, y) => isPal(y) - isPal(x)); if (S.soPal) jogos = jogos.filter(isPal);
  const datas = [...new Set(r.jogos.map(j => j.data).filter(Boolean))].sort();
  const per = datas.length ? (datas.length > 1 ? `${datas[0].slice(8)}/${datas[0].slice(5, 7)} a ${datas.at(-1).slice(8)}/${datas.at(-1).slice(5, 7)}` : `${datas[0].slice(8)}/${datas[0].slice(5, 7)}`) : "";
  const feitos = r.jogos.filter(j => j.fim).length;
  $("view").innerHTML = chipsCamp(ids, S.camp, "camp") +
    `<div class="rodnav"><button data-rodmov="-1" ${i === 0 ? "disabled" : ""} aria-label="Rodada anterior">‹</button>
     <div><b>${esc(r.fase)}</b><span>${per}${per ? " · " : ""}${feitos} de ${r.jogos.length} com placar</span></div>
     <button data-rodmov="1" ${i === rods.length - 1 ? "disabled" : ""} aria-label="Próxima rodada">›</button></div>` +
    (c.formato === "pontos" && r.jogos.length > 2 ? `<div class="chips" style="margin-top:0"><button data-sopal="0" class="${S.soPal ? "" : "on"}">Todos os jogos</button><button data-sopal="1" class="${S.soPal ? "on" : ""}">Só o Palmeiras</button></div>` : "") +
    `<div class="fig lista2">${jogos.map(linhaJogo).join("") || `<div class="vazio">Nenhum jogo do Palmeiras nesta rodada.</div>`}</div>
     <p class="note">Toque num jogo para lançar o placar. ${c.formato === "pontos" ? "A classificação se atualiza sozinha." : ""}</p>`;
}
function renderBolao() {
  const ids = campsComJogos(j => isPal(j) && j.fim);
  if (S.rcomp !== "Todos" && !ids.includes(S.rcomp)) S.rcomp = "Todos";
  const r = resumoBolao(S.rcomp);
  const linhas = doPal().filter(j => j.fim && (S.rcomp === "Todos" || j.camp === S.rcomp)).reverse();
  const pal = (j, q) => { const p = S.palp[j.id + "_" + q], x = pontos(j, p); return p && p.gp != null ? `${esc(nome(q))}: Palmeiras ${p.gp}×${p.ga}${p.autor ? ", " + esc(p.autor) : ""} <b style="color:var(--g)">+${x ? x.pt : 0}</b>` : `${esc(nome(q))}: sem palpite`; };
  const quemAlbum = S.albumDe || eu, o = r[quemAlbum];
  const ganhas = CONQ.filter(c => c[3](o)).length;
  $("view").innerHTML = chipsCamp(ids, S.rcomp, "rcomp", [["Todos", "Todos"]]) + `<div style="margin-top:14px">${dueloHtml(r)}</div>
    <p class="note">Placar exato vale 3. Acertar quem vence ou o empate vale 1. Acertar quem marca pelo Verdão vale mais 2. O bolão vale para os jogos do Palmeiras.</p>` +
    secao("Álbum de conquistas", `<span>${ganhas} de ${CONQ.length}</span>`) +
    `<div class="seg2">${QUEM.map(q => `<button data-album="${q}" class="${q === quemAlbum ? "on" : ""}">${avatar(q)}${esc(nome(q))}</button>`).join("")}</div>
    <div class="album">${CONQ.map((c, i) => c[3](o) ? `<div class="slot on">${ICONQ[CONQ_ICON[i]]}<b>${c[1]}</b><span>${c[2]}</span></div>` : `<div class="slot off"><b class="d" style="font-size:26px">${i + 1}</b><b>${c[1]}</b><span>${c[2]}</span></div>`).join("")}</div>` +
    secao("Jogo a jogo") + (linhas.length ? `<div class="fig lista">${linhas.map(j => `<div class="row">${crest(adv(j), "s")}<div class="tx"><b>${esc(j.casa)} ${j.gc} × ${j.gf} ${esc(j.fora)}</b><span class="mini">${pal(j, "pai")}</span><span class="mini">${pal(j, "filho")}</span></div></div>`).join("")}</div>`
      : `<div class="fig vazio">Os pontos aparecem quando um jogo do Palmeiras é marcado como encerrado.</div>`);
}
function renderTabela() {
  const ids = campsComJogos().filter(id => campDe(id).formato === "pontos");
  const todosIds = campsComJogos();
  if (!todosIds.includes(S.tcamp)) S.tcamp = ids[0] || todosIds[0];
  if (!S.tcamp) { $("view").innerHTML = `<div class="fig vazio" style="margin-top:16px">Nenhum campeonato carregado.</div>`; return; }
  const c = campDe(S.tcamp);
  let corpo = "";
  if (c.formato === "pontos") {
    const l = classificacao(c), n = l.length;
    const zona = pos => (c.zonas || []).find(z => pos >= z.de && pos <= z.ate);
    corpo = `<div class="fig" style="overflow:hidden;margin-top:14px"><table class="tbl"><thead><tr><th>#</th><th>TIME</th><th>P</th><th>J</th><th>V</th><th>SG</th></tr></thead><tbody>
      ${l.map((x, i) => { const z = zona(i + 1); return `<tr class="${ehPal(x.t) ? "pal" : ""}" ${c.tabelaFixa ? `data-linha="${esc(x.t)}"` : ""}><td><span class="pos ${z ? "z" + z.cor : ""}">${i + 1}</span></td><td><span class="tnome">${crest(x.t, "xs")}${esc(x.t)}</span></td><td class="p">${pts(x)}</td><td>${x.j}</td><td>${x.v}</td><td>${x.gp - x.gc > 0 ? "+" : ""}${x.gp - x.gc}</td></tr>`; }).join("")}
      </tbody></table></div>
      <p class="note">${(c.zonas || []).map(z => `<span class="pos z${z.cor}" style="display:inline-grid;width:14px;height:14px;vertical-align:-2px"></span> ${esc(z.rotulo)}`).join(" &nbsp; ")}</p>
      <p class="note">${c.tabelaFixa ? `Tabela final guardada em ${esc(S.tabelaFixa ? S.tabelaFixa.atualizado : "")}. Toque num time para corrigir.` : "Calculada pelos placares que vocês lançaram."}</p>`;
  } else {
    corpo = rodadasDe(c.id).map(r => secao(esc(r.fase)) + `<div class="fig lista2">${r.jogos.map(linhaJogo).join("")}</div>`).join("");
  }
  $("view").innerHTML = chipsCamp(todosIds, S.tcamp, "tcamp") + corpo;
}
function renderCraques() {
  const g = {}, a = {}, c = {}; let total = 0;
  for (const j of doPal()) {
    const pl = palLado(j);
    for (const x of (j.gols || [])) if (x.lado === pl) { total++; if (!x.contra) { const k = x.autor || "Sem nome"; g[k] = (g[k] || 0) + 1; if (x.assist) a[x.assist] = (a[x.assist] || 0) + 1; } }
    for (const x of (j.cartoes || [])) if (x.lado === pl && x.jogador) { const k = x.jogador; c[k] = c[k] || { am: 0, vm: 0 }; c[k][x.cor === "vermelho" ? "vm" : "am"]++; }
  }
  const ini = n => n.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const cards = (o, un) => { const l = Object.entries(o).sort((x, y) => y[1] - x[1]);
    return l.length ? `<div class="grid">${l.map(([n, q], i) => `<div class="fig craque ${i === 0 ? "top" : ""}"><div class="foto">${esc(ini(n))}</div><b>${esc(n)}</b><span class="n">${q}</span><small>${q === 1 ? un : un + "s"}</small></div>`).join("")}</div>` : ""; };
  const cl = Object.entries(c).sort((x, y) => (y[1].vm * 2 + y[1].am) - (x[1].vm * 2 + x[1].am));
  $("view").innerHTML = secao("Artilheiros do Verdão", `<span>${total} gol${total === 1 ? "" : "s"}</span>`) + (cards(g, "gol") || `<div class="fig vazio">Lance os gols nos jogos do Palmeiras para encher o álbum de craques.</div>`) +
    secao("Garçons") + (cards(a, "assistência") || `<div class="fig vazio">Nenhuma assistência ainda. Ela entra junto com o gol.</div>`) +
    secao("Cartões") + (cl.length ? `<div class="fig lista">${cl.map(([n, v]) => `<div class="row"><div class="tx"><b>${esc(n)}</b></div>${"<span class=\"cart\" style=\"background:#ffd31a\"></span>".repeat(v.am)}${"<span class=\"cart\" style=\"background:#ff4b3e\"></span>".repeat(v.vm)}</div>`).join("")}</div>` : `<div class="fig vazio">Nenhum cartão lançado.</div>`);
}
function render() {
  renderWho(); renderNav();
  $("fab") && $("fab").remove();
  if (!S.ok) return;
  ({ inicio: renderInicio, jogos: renderJogos, bolao: renderBolao, tabela: renderTabela, craques: renderCraques })[S.view]();
  if (S.view === "jogos") document.body.insertAdjacentHTML("beforeend", `<button class="fab" id="fab" data-novo="1" aria-label="Novo jogo">+</button>`);
}

/* ---------- editor de jogo ---------- */
let ed = null, aba = "placar";
function abrir(id) {
  const j = S.partidas[id];
  ed = j ? JSON.parse(JSON.stringify(j)) : { id: "j" + Date.now().toString(36), camp: S.camp || "amistosos", fase: "", ordem: 0, data: new Date().toISOString().slice(0, 10), hora: "", casa: "Palmeiras", fora: "", local: "", gc: null, gf: null, gols: [], cartoes: [], fim: false, novo: true };
  ed.gols = ed.gols || []; ed.cartoes = ed.cartoes || [];
  ed._aberto = !j || !fechado(j);
  ed._p = {}; for (const q of QUEM) ed._p[q] = Object.assign({ gp: null, ga: null, autor: "" }, S.palp[ed.id + "_" + q] || {});
  aba = !j ? "ficha" : isPal(j) && !fechado(j) ? "palpites" : "placar";
  desenha(); $("sheet").classList.add("open");
}
const nomeLado = (j, l) => (l === "casa" ? j.casa : j.fora) || (l === "casa" ? "Mandante" : "Visitante");
function desenha() {
  const j = ed, trav = !j._aberto, pal = isPal(j);
  const abas = [["placar", "Placar"], ["gols", "Lances"], ...(pal ? [["palpites", "Palpites"]] : []), ["ficha", "Ficha"]];
  if (!abas.some(a => a[0] === aba)) aba = "placar";
  let corpo = "";
  if (aba === "placar") corpo = `
   <div class="g2" style="margin-top:12px">${[["gc", "casa"], ["gf", "fora"]].map(([k, l]) => `<div class="step"><b>${esc(nomeLado(j, l))}</b><button data-pl="${k}" data-d="-1" aria-label="Tirar gol">−</button><div class="n">${j[k] ?? 0}</div><button data-pl="${k}" data-d="1" class="mais" aria-label="Somar gol">+</button></div>`).join("")}</div>
   <p class="pnote">Os botões + e − só mexem no placar. Para registrar quem fez, use “Lances”.</p>
   <label class="toggle"><input type="checkbox" data-f="fim" ${j.fim ? "checked" : ""}> Jogo encerrado (conta na classificação${pal ? " e no bolão" : ""})</label>
   <label>Pênaltis, se houver (${esc(nomeLado(j, "casa"))} × ${esc(nomeLado(j, "fora"))})</label>
   <div class="g2"><input inputmode="numeric" type="number" min="0" data-f="penc" value="${esc(j.penc ?? "")}"><input inputmode="numeric" type="number" min="0" data-f="penf" value="${esc(j.penf ?? "")}"></div>`;
  if (aba === "gols") { const opt = (g, v, t) => `<option value="${v}" ${(g.contra ? "contra-" : "") + g.lado === v ? "selected" : ""}>${esc(t)}</option>`;
    corpo = `
   <h2 class="d" style="font-size:18px">Gols</h2>
   ${j.gols.map((g, i) => `<div class="item"><div class="g3"><input inputmode="numeric" placeholder="Min" data-g="${i}" data-k="min" value="${esc(g.min ?? "")}"><input placeholder="Quem fez" data-g="${i}" data-k="autor" value="${esc(g.autor || "")}"><button class="x" data-rg="${i}" aria-label="Apagar gol">✕</button></div>
     <div class="g2" style="margin-top:8px"><input placeholder="Assistência" data-g="${i}" data-k="assist" value="${esc(g.assist || "")}"><select data-g="${i}" data-k="tipo">
     ${opt(g, "casa", "Gol do " + nomeLado(j, "casa"))}${opt(g, "fora", "Gol do " + nomeLado(j, "fora"))}${opt(g, "contra-casa", "Contra, a favor do " + nomeLado(j, "casa"))}${opt(g, "contra-fora", "Contra, a favor do " + nomeLado(j, "fora"))}</select></div></div>`).join("") || `<p class="pnote">Nenhum gol lançado.</p>`}
   <div class="g2"><button class="cta g" data-ag="casa" style="font-size:15px">+ Gol do ${esc(nomeLado(j, "casa"))}</button><button class="cta g" data-ag="fora" style="font-size:15px">+ Gol do ${esc(nomeLado(j, "fora"))}</button></div>
   <h2 class="d" style="font-size:18px">Cartões</h2>
   ${j.cartoes.map((c, i) => `<div class="item"><div class="g3"><input inputmode="numeric" placeholder="Min" data-c="${i}" data-k="min" value="${esc(c.min ?? "")}"><input placeholder="Jogador" data-c="${i}" data-k="jogador" value="${esc(c.jogador || "")}"><button class="x" data-rc="${i}" aria-label="Apagar cartão">✕</button></div>
     <div class="g2" style="margin-top:8px"><select data-c="${i}" data-k="cor"><option value="amarelo" ${c.cor !== "vermelho" ? "selected" : ""}>Amarelo</option><option value="vermelho" ${c.cor === "vermelho" ? "selected" : ""}>Vermelho</option></select>
     <select data-c="${i}" data-k="lado"><option value="casa" ${c.lado !== "fora" ? "selected" : ""}>${esc(nomeLado(j, "casa"))}</option><option value="fora" ${c.lado === "fora" ? "selected" : ""}>${esc(nomeLado(j, "fora"))}</option></select></div></div>`).join("") || `<p class="pnote">Nenhum cartão lançado.</p>`}
   <button class="btn2" data-ac="1">+ Cartão</button>`; }
  if (aba === "palpites") { const pc = palLado(j) === "casa";
    const campo = (q, lado) => { const k = (lado === palLado(j)) ? "gp" : "ga"; return `<input inputmode="numeric" type="number" min="0" aria-label="Gols do ${esc(nomeLado(j, lado))}" placeholder="${esc(nomeLado(j, lado))}" data-pq="${q}" data-k="${k}" value="${j._p[q][k] ?? ""}" ${trav ? "disabled" : ""}>`; };
    corpo = `
   ${trav ? `<p class="pnote" style="margin-top:12px">Palpites fechados: o jogo já começou.</p>` : `<p class="pnote" style="margin-top:12px">${esc(nomeLado(j, "casa"))} × ${esc(nomeLado(j, "fora"))}. Acertar quem marca pelo Verdão vale 2 pontos a mais.</p>`}
   ${QUEM.map(q => `<div class="item"><b style="display:flex;align-items:center;gap:8px"><span class="av" style="width:30px;height:30px;font-size:14px;border:0;background:var(--${q})">${esc((nome(q)[0] || "?").toUpperCase())}</span>${esc(nome(q))}</b>
     <div class="g2" style="margin-top:6px">${campo(q, "casa")}${campo(q, "fora")}</div>
     <input style="margin-top:8px" placeholder="Quem marca pelo Verdão" data-pq="${q}" data-k="autor" value="${esc(j._p[q].autor || "")}" ${trav ? "disabled" : ""}>
     ${j.fim && pontos(j, S.palp[j.id + "_" + q]) ? `<p class="pnote">Fez ${pontos(j, S.palp[j.id + "_" + q]).pt} ponto(s) neste jogo.</p>` : ""}</div>`).join("")}`; }
  if (aba === "ficha") { const camps = [...new Set([...S.dados.campeonatos.map(c => c.id), j.camp, "amistosos"])];
    corpo = `
   <div class="g2"><div><label>Mandante</label><input data-f="casa" value="${esc(j.casa)}" autocomplete="off"></div><div><label>Visitante</label><input data-f="fora" value="${esc(j.fora)}" autocomplete="off"></div></div>
   <div class="g2"><div><label>Campeonato</label><select data-f="camp">${camps.map(c => `<option value="${esc(c)}" ${c === j.camp ? "selected" : ""}>${esc(c === "amistosos" ? "Amistosos" : campDe(c).nome)}</option>`).join("")}</select></div>
   <div><label>Rodada ou fase</label><input data-f="fase" value="${esc(j.fase || "")}"></div></div>
   <div class="g2"><div><label>Data</label><input type="date" data-f="data" value="${esc(j.data)}"></div><div><label>Horário</label><input type="time" data-f="hora" value="${esc(j.hora || "")}"></div></div>
   <label>Estádio</label><input data-f="local" value="${esc(j.local || "")}">
   <div class="g2"><div><label>Público</label><input inputmode="numeric" data-f="publico" value="${esc(j.publico || "")}"></div><div><label>Árbitro</label><input data-f="arbitro" value="${esc(j.arbitro || "")}"></div></div>
   ${pal ? `<label>Escalação do Palmeiras</label><textarea data-f="escalacao" placeholder="Um jogador por linha">${esc(j.escalacao || "")}</textarea>` : ""}
   <label>Anotações</label><textarea data-f="obs" style="min-height:70px">${esc(j.obs || "")}</textarea>
   ${j.novo ? "" : `<button class="btn2 danger" data-apagar="1">Apagar este jogo</button>`}`; }
  $("panel").innerHTML = `<div class="ph"><h2>${j.novo ? "Novo jogo" : esc(j.casa) + " × " + esc(j.fora)}</h2><button class="x2" data-fechar="1" aria-label="Fechar">✕</button></div>
   ${j.novo ? "" : `<p class="pnote" style="margin:0 0 4px">${esc(campNome(j))}${j.fase ? " · " + esc(j.fase) : ""} · ${esc(fmt(j))}</p>`}
   <div class="seg">${abas.map(([k, n]) => `<button data-aba="${k}" class="${aba === k ? "on" : ""}">${n}</button>`).join("")}</div>
   ${corpo}<button class="cta g" data-salvar="1" style="margin-top:16px">Salvar</button><p class="pnote aviso" id="aviso"></p>`;
}
function lerCampos() {
  const p = $("panel");
  p.querySelectorAll("[data-f]").forEach(e => { const k = e.dataset.f; ed[k] = e.type === "checkbox" ? e.checked : (k === "penc" || k === "penf") ? (e.value === "" ? null : +e.value) : e.value.trim(); });
  p.querySelectorAll("[data-g]").forEach(e => { const g = ed.gols[+e.dataset.g], k = e.dataset.k; if (k === "tipo") { g.contra = e.value.startsWith("contra"); g.lado = e.value.endsWith("fora") ? "fora" : "casa"; } else g[k] = e.value.trim(); });
  p.querySelectorAll("[data-c]").forEach(e => { ed.cartoes[+e.dataset.c][e.dataset.k] = e.value.trim(); });
  p.querySelectorAll("[data-pq]").forEach(e => { const k = e.dataset.k; ed._p[e.dataset.pq][k] = k === "autor" ? e.value.trim() : e.value === "" ? null : Math.max(0, parseInt(e.value, 10) || 0); });
}
async function salvar() {
  lerCampos();
  if (!ed.casa || !ed.fora) { aba = "ficha"; desenha(); $("aviso").textContent = "Escreva os dois times."; return; }
  const { _p, novo, _aberto, ...doc } = ed;
  doc.gols = doc.gols.map(g => ({ min: g.min || "", autor: g.autor || "", assist: g.assist || "", lado: g.lado === "fora" ? "fora" : "casa", contra: !!g.contra }));
  doc.cartoes = doc.cartoes.map(c => ({ min: c.min || "", jogador: c.jogador || "", cor: c.cor || "amarelo", lado: c.lado === "fora" ? "fora" : "casa" }));
  try {
    $("aviso").textContent = "Salvando…";
    const antigo = S.partidas[doc.id];
    if (JSON.stringify(antigo) !== JSON.stringify(doc)) await S.store.gravar("partidas", doc.id, doc);
    if (_aberto && isPal(doc)) for (const q of QUEM) {
      const p = _p[q], v = S.palp[doc.id + "_" + q] || {};
      if (p.gp != null && p.ga != null && (p.gp !== v.gp || p.ga !== v.ga || (p.autor || "") !== (v.autor || "")))
        await S.store.gravar("palpites", doc.id + "_" + q, { jogo: doc.id, quem: q, gp: p.gp, ga: p.ga, autor: p.autor || "" });
    }
    if (novo) { S.camp = doc.camp; S.rod[doc.camp] = null; }
    fechar();
  } catch (e) { $("aviso").textContent = "Não foi possível salvar agora. Confira a internet e tente de novo."; }
}
const fechar = () => { $("sheet").classList.remove("open"); ed = null; };

const todosTimes = () => [...new Set(["Palmeiras", ...Object.values(S.partidas).flatMap(j => [j.casa, j.fora]), ...S.dados.campeonatos.flatMap(c => c.times || []), ...(S.tabelaFixa ? S.tabelaFixa.linhas.map(l => l.t) : [])])].filter(Boolean).sort((a, b) => a.localeCompare(b));
function comemorar(quem) {
  const el = $("gol"); $("golquem").textContent = quem || "Palmeiras";
  el.classList.add("on"); try { navigator.vibrate && navigator.vibrate([120, 60, 120, 60, 300]); } catch (e) {}
  const cv = $("confete"), cx = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ps = calmo ? [] : Array.from({ length: 140 }, () => ({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * .5, vy: 2 + Math.random() * 4, vx: -1.5 + Math.random() * 3, r: 4 + Math.random() * 6, c: ["#f2c230", "#fff", "#34c07a", "#006437"][Math.floor(Math.random() * 4)], a: Math.random() * 6 }));
  const t0 = performance.now();
  const passo = t => { cx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.y += p.vy; p.x += p.vx; p.a += .1; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); }
    if (t - t0 < 2200) requestAnimationFrame(passo); else { el.classList.remove("on"); cx.clearRect(0, 0, cv.width, cv.height); } };
  requestAnimationFrame(passo);
}

/* ---------- ajustes e escudos ---------- */

/* ---------- ajustes e escudos ---------- */
function config() {
  const times = todosTimes();
  $("panel").innerHTML = `<div class="ph"><h2>Ajustes</h2><button class="x2" data-fechar="1" aria-label="Fechar">✕</button></div>
   <div class="g2"><div><label>Jogador 1</label><input id="n-pai" value="${esc(nome("pai"))}"></div><div><label>Jogador 2</label><input id="n-filho" value="${esc(nome("filho"))}"></div></div>
   <button class="cta g" data-snomes="1">Salvar nomes</button>
   <button class="btn2" data-sinc="1" style="margin-top:10px">Buscar rodadas novas agora</button>
   ${instalar ? `<button class="cta" data-instalar="1">Instalar o aplicativo</button>` : ""}
   <h2>Escudos</h2>
   <label class="cta g" style="display:block;text-align:center;cursor:pointer;margin-top:0;font-size:17px;line-height:1.2">Enviar vários escudos de uma vez<input type="file" accept="image/*" multiple data-lote="1" style="display:none"></label>
   <p class="pnote">Dê a cada imagem o nome do time, como “flamengo.png” ou “gremio.png”. O aplicativo liga cada imagem ao time certo. Para trocar um só, toque no time.</p>
   ${times.map(t => `<label class="row2" style="color:var(--ink);margin:0 0 6px">${crest(t, "s")}<span style="flex:1">${esc(t)}</span><span class="pnote">Trocar</span><input type="file" accept="image/*" data-escudo="${esc(t)}" style="display:none"></label>`).join("")}
   <p class="pnote">${S.store.modo === "demo" ? "Modo de demonstração: os dados ficam só neste aparelho." : "Os dados estão sincronizados entre os celulares."}</p>
   ${S.store.modo === "firebase" ? `<p class="pnote">Conectado como ${esc(S.store.email())}.</p><button class="btn2" data-sair="1">Sair</button>` : ""}
   <p class="pnote aviso" id="aviso"></p>`;
  $("sheet").classList.add("open");
}
function editarLinha(t) {
  const l = S.tabelaFixa && S.tabelaFixa.linhas.find(x => x.t === t); if (!l) return;
  const campos = [["j", "Jogos"], ["v", "Vitórias"], ["e", "Empates"], ["d", "Derrotas"], ["gp", "Gols pró"], ["gc", "Gols contra"]];
  $("panel").innerHTML = `<div class="ph"><h2>${esc(t)}</h2><button class="x2" data-fechar="1" aria-label="Fechar">✕</button></div>
   <div class="g2">${campos.map(([k, n]) => `<div><label>${n}</label><input inputmode="numeric" type="number" min="0" data-lin="${k}" value="${l[k]}"></div>`).join("")}</div>
   <button class="cta g" data-slinha="${esc(t)}" style="margin-top:16px">Salvar</button><p class="pnote aviso" id="aviso"></p>`;
  $("sheet").classList.add("open");
}
function reduzir(file) {
  return new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"); const k = Math.min(128 / im.width, 128 / im.height); const w = im.width * k, h = im.height * k; x.drawImage(im, (128 - w) / 2, (128 - h) / 2, w, h); ok(c.toDataURL("image/png")); };
    im.onerror = erro; im.src = r.result; }; r.onerror = erro; r.readAsDataURL(file); });
}

/* ---------- eventos ---------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("button,tr[data-linha]"); if (!t || t.disabled) return; const d = t.dataset;
  if (d.eu) { eu = d.eu; guardar("verdao-eu", eu); render(); }
  else if (d.v) { S.view = d.v; scrollTo({ top: 0 }); render(); }
  else if (d.camp) { S.camp = d.camp; render(); }
  else if (d.rodmov) { S.rod[S.camp] = (S.rod[S.camp] || 0) + (+d.rodmov); render(); }
  else if (d.sopal) { S.soPal = d.sopal === "1"; render(); }
  else if (d.tcamp) { S.tcamp = d.tcamp; render(); }
  else if (d.rcomp) { S.rcomp = d.rcomp; render(); }
  else if (d.album) { S.albumDe = d.album; render(); }
  else if (d.abrir) abrir(d.abrir);
  else if (d.novo) abrir(null);
  else if (d.config) config();
  else if (d.fechar) fechar();
  else if (d.linha) editarLinha(d.linha);
  else if (d.aba) { lerCampos(); aba = d.aba; desenha(); }
  else if (d.pl) { lerCampos(); ed[d.pl] = Math.max(0, (ed[d.pl] ?? 0) + (+d.d)); if (ed.gc == null) ed.gc = 0; if (ed.gf == null) ed.gf = 0; desenha(); }
  else if (d.ag) { lerCampos(); ed.gols.push({ min: "", autor: "", assist: "", lado: d.ag, contra: false }); const k = d.ag === "casa" ? "gc" : "gf"; ed[k] = (ed[k] ?? 0) + 1; if (ed.gc == null) ed.gc = 0; if (ed.gf == null) ed.gf = 0; desenha();
    if (ehPal(d.ag === "casa" ? ed.casa : ed.fora)) comemorar(`${ed.casa} ${ed.gc} × ${ed.gf} ${ed.fora}`); }
  else if (d.rg != null) { lerCampos(); const g = ed.gols.splice(+d.rg, 1)[0]; const lado = g.contra ? g.lado : g.lado; const k = lado === "casa" ? "gc" : "gf"; ed[k] = Math.max(0, (ed[k] ?? 0) - 1); desenha(); }
  else if (d.ac) { lerCampos(); ed.cartoes.push({ min: "", jogador: "", cor: "amarelo", lado: isPal(ed) ? palLado(ed) : "casa" }); desenha(); }
  else if (d.rc != null) { lerCampos(); ed.cartoes.splice(+d.rc, 1); desenha(); }
  else if (d.salvar) salvar();
  else if (d.apagar) {
    if (d.certo) { try { await S.store.apagar("partidas", ed.id); for (const q of QUEM) await S.store.apagar("palpites", ed.id + "_" + q); fechar(); } catch (x) { $("aviso").textContent = "Não foi possível apagar agora."; } }
    else { t.dataset.certo = "1"; t.textContent = "Toque de novo para confirmar"; }
  }
  else if (d.snomes) { try { await gravarConfig({ pai: $("n-pai").value.trim() || "Pai", filho: $("n-filho").value.trim() || "Filho" }); $("aviso").textContent = "Nomes salvos."; } catch (x) { $("aviso").textContent = "Não foi possível salvar agora."; } }
  else if (d.sinc) { $("aviso").textContent = "Buscando…"; const n = await sincronizar(true); $("aviso").textContent = n == null ? "Não consegui buscar agora. Confira a internet." : n ? `${n} jogo${n === 1 ? "" : "s"} novo${n === 1 ? "" : "s"} ou atualizado${n === 1 ? "" : "s"}.` : "Já está tudo em dia."; }
  else if (d.slinha) { const linhas = S.tabelaFixa.linhas.map(l => { if (l.t !== d.slinha) return l; const n = { ...l }; $("panel").querySelectorAll("[data-lin]").forEach(i => n[i.dataset.lin] = Math.max(0, parseInt(i.value, 10) || 0)); return n; });
    try { await S.store.gravar("tabela", "brasileirao", { ...S.tabelaFixa, linhas, atualizado: new Date().toLocaleDateString("pt-BR") }); fechar(); } catch (x) { $("aviso").textContent = "Não foi possível salvar agora."; } }
  else if (d.instalar && instalar) { instalar.prompt(); instalar = null; fechar(); }
  else if (d.sair) { await S.store.sair(); location.reload(); }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.lote && t.files.length) {
    const times = todosTimes(); const ok = [], sem = [];
    $("aviso").textContent = "Enviando escudos…";
    for (const f of t.files) {
      const base = f.name.replace(/\.[^.]+$/, "");
      const time = times.find(n => slug(n) === slug(base)) || times.find(n => mesmoNome(n, base));
      if (!time) { sem.push(f.name); continue; }
      try { await S.store.gravar("times", slug(time), { nome: time, img: await reduzir(f) }); ok.push(time); } catch (x) { sem.push(f.name); }
    }
    config();
    $("aviso").textContent = `${ok.length} escudo${ok.length === 1 ? "" : "s"} salvo${ok.length === 1 ? "" : "s"}.` + (sem.length ? ` Não reconheci: ${sem.join(", ")}. Renomeie com o nome do time e envie de novo.` : "");
    return;
  }
  if (!t.dataset.escudo || !t.files[0]) return;
  try { $("aviso").textContent = "Enviando escudo…"; const img = await reduzir(t.files[0]); await S.store.gravar("times", slug(t.dataset.escudo), { nome: t.dataset.escudo, img }); $("aviso").textContent = "Escudo salvo."; setTimeout(() => { if ($("n-pai")) config(); }, 300); }
  catch (x) { $("aviso").textContent = "Não consegui usar essa imagem."; }
});
$("sheet").addEventListener("click", e => { if (e.target.id === "sheet") fechar(); });
addEventListener("beforeinstallprompt", e => { e.preventDefault(); instalar = e; });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- entrada, migração e rodadas ---------- */
function telaEntrar(cfg, msg) {
  $("view").innerHTML = `<div class="fig login"><div class="d" style="font-size:22px;text-align:center;line-height:1.15">Entrar no álbum<br>da família</div>
   <p class="pnote" style="text-align:center">Use a sua conta do Google. Cada um entra com a própria conta.</p>
   <button class="cta g" id="l-ok">Entrar com o Google</button><p class="pnote" id="l-msg" style="text-align:center">${esc(msg || "")}</p></div>`;
  $("l-ok").onclick = async () => { $("l-msg").textContent = "Abrindo o Google…";
    try { if (await S.store.entrar()) entrou(cfg); }
    catch (x) { $("l-msg").textContent = "Não deu para entrar. Tente de novo."; } };
}
function entrou(cfg) {
  const em = S.store.email(), mapa = (cfg && cfg.emails) || {};
  const quem = QUEM.find(q => mapa[q] && mapa[q].toLowerCase() === em);
  if (S.store.modo === "firebase" && !quem) { S.store.sair(); telaEntrar(cfg, `A conta ${em} não faz parte do álbum. Entre com a conta do pai ou do filho.`); return; }
  if (quem) { eu = quem; guardar("verdao-eu", eu); }
  iniciarDados();
}
async function lerConfig() { const c = await S.store.lerTudo("config"); return c.geral || {}; }
async function gravarConfig(mudancas) { const atual = await lerConfig(); await S.store.gravar("config", "geral", { ...atual, ...mudancas }); }
const CAMP2026 = { "Brasileirão": "brasileirao-2026", "Libertadores": "libertadores-2026", "Copa do Brasil": "copa-do-brasil-2026" };
function converterAntigo(j) { // jogo do formato antigo (visto do Palmeiras) para o formato de partida
  const pc = j.mando !== "fora", lp = pc ? "casa" : "fora", la = pc ? "fora" : "casa";
  const n = { id: j.id, camp: CAMP2026[j.comp] || slug(j.comp || "amistosos") + "-2026", fase: j.fase || "", ordem: parseInt(String(j.fase || "").replace(/\D/g, ""), 10) || 0,
    data: j.data || "", hora: j.hora || "", local: j.local || "", casa: pc ? "Palmeiras" : j.adv, fora: pc ? j.adv : "Palmeiras",
    gc: pc ? j.gp ?? null : j.ga ?? null, gf: pc ? j.ga ?? null : j.gp ?? null, fim: !!j.fim,
    gols: (j.gols || []).map(g => ({ min: g.min || "", autor: g.autor || "", assist: g.assist || "", lado: g.lado === "pal" ? lp : la, contra: !!g.contra })),
    cartoes: (j.cartoes || []).map(c => ({ min: c.min || "", jogador: c.jogador || "", cor: c.cor || "amarelo", lado: c.lado === "adv" ? la : lp })) };
  if (j.penp != null || j.pena != null) { n.penc = pc ? j.penp ?? null : j.pena ?? null; n.penf = pc ? j.pena ?? null : j.penp ?? null; }
  for (const k of ["publico", "arbitro", "escalacao", "obs"]) if (j[k]) n[k] = j[k];
  return n;
}
async function preparar() {
  let cfg = await lerConfig();
  if (!cfg.semeado) { // primeira abertura: dados de 2026
    for (const j of SEED_JOGOS) await S.store.gravar("partidas", j.id, converterAntigo(j));
    await S.store.gravar("tabela", "brasileirao", SEED_TABELA);
    await gravarConfig({ pai: cfg.pai || "Pai", filho: cfg.filho || "Filho", semeado: true, migradoV2: true }); cfg = await lerConfig();
  }
  if (!cfg.migradoV2) { // quem já usava a versão anterior: copia os jogos para o formato novo
    const antigos = await S.store.lerTudo("jogos"), atuais = await S.store.lerTudo("partidas");
    await Promise.all(Object.entries(antigos).map(([id, j]) => atuais[id] ? null : S.store.gravar("partidas", id, converterAntigo({ ...j, id }))));
    await gravarConfig({ migradoV2: true });
  }
}
async function carregarDados() {
  try { const r = await fetch("dados.json", { cache: "no-store" }); if (!r.ok) throw 0; S.dados = await r.json(); return S.dados; } catch (e) { return null; }
}
async function sincronizar(forcar) { // traz rodadas novas do arquivo de dados sem mexer nos placares já lançados
  const d = await carregarDados(); if (!d) return null;
  const cfg = await lerConfig();
  if (!forcar && (cfg.dadosVersao || 0) >= d.versao) { render(); return 0; }
  const atuais = await S.store.lerTudo("partidas"); let n = 0; const ops = [];
  for (const p of d.partidas) {
    const ex = atuais[p.id];
    if (!ex) { ops.push(S.store.gravar("partidas", p.id, { gc: null, gf: null, fim: false, gols: [], cartoes: [], ...p })); n++; continue; }
    if (ex.fim) continue;
    const campos = ["camp", "fase", "ordem", "data", "hora", "local", "casa", "fora"];
    if (campos.some(k => (p[k] ?? "") !== (ex[k] ?? ""))) { const novo = { ...ex }; campos.forEach(k => novo[k] = p[k] ?? ""); ops.push(S.store.gravar("partidas", p.id, novo)); n++; }
  }
  for (let i = 0; i < ops.length; i += 20) await Promise.all(ops.slice(i, i + 20));
  await gravarConfig({ dadosVersao: d.versao });
  render(); return n;
}
async function iniciarDados() {
  $("view").innerHTML = `<div class="fig hero"><div class="vazio">Carregando os jogos…</div></div>`;
  await carregarDados();
  try { await preparar(); } catch (e) {}
  try { // escudos incluídos no pacote: grava os que ainda não existem
    const { ESCUDOS } = await import("./escudos.js"); const atuais = await S.store.lerTudo("times");
    for (const [k, img] of Object.entries(ESCUDOS)) if (!atuais[k]) await S.store.gravar("times", k, { nome: k, img });
  } catch (e) {}
  const tm = setTimeout(() => { if (!S.ok) $("view").innerHTML = `<div class="fig hero"><div class="vazio">Os dados ainda não chegaram. Confira a internet do celular.</div></div>`; }, 10000);
  const erro = () => { $("view").innerHTML = `<div class="fig hero"><div class="vazio">Sem acesso aos dados. Saia e entre de novo nos Ajustes.</div></div>`; };
  S.store.ouvir("partidas", o => { for (const k in o) o[k].id = k; S.partidas = o; S.ok = true; clearTimeout(tm); render(); }, erro);
  S.store.ouvir("palpites", o => { S.palp = o; render(); });
  S.store.ouvir("times", o => { S.times = o; render(); });
  S.store.ouvir("tabela", o => { S.tabelaFixa = o.brasileirao || null; render(); });
  S.store.ouvir("config", o => { if (o.geral) S.cfg = { ...S.cfg, ...o.geral }; render(); });
  try { await sincronizar(false); } catch (e) {}
}
(async () => {
  render();
  const cfg = window.VERDAO_CONFIG || {};
  try { S.store = await criarStore(cfg); }
  catch (e) { $("view").innerHTML = `<div class="fig hero"><div class="vazio">Não consegui abrir os dados. Confira a internet e abra de novo.</div></div>`; return; }
  if (S.store.precisaEntrar()) telaEntrar(cfg); else entrou(cfg);
})();
