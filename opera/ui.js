/* media hub - interface (usa as funcoes do hub.js) */

var tamanhos = [[30, 44], [44, 64], [60, 88], [84, 122]];
var nomes_tamanho = ["pequeno", "médio", "grande", "enorme"];
var paginas = [["home", "Início"], ["letterboxd", "Letterboxd"], ["backloggd", "Backloggd"], ["aoty", "AOTY"], ["amigos", "Amigos"], ["desejados", "Desejados"], ["config", "Configurações"]];
var n_clip = 0;
var estado = { pagina: "home", dados: {}, log: [], config: null, config_aberta: false,
               amigos: { lista: { letterboxd: [], backloggd: [], aoty: [] }, caches: {}, estaveis: {}, vistos: [], vistos_mapa: {}, vistos_sessao: {}, vistos_validos: false, importando: "", carregando: false, refazer: false, pendente: false, avisos: {}, msg: {} } };
var ouvintes = [];
var menu_aberto = "";
var icones = {
  amigos: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20v-2a5 5 0 0110 0v2M15 14.5a4 4 0 016 3.5v2"/>',
  desejados: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  aoty: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v2"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  letterboxd: '<rect x="3" y="5" width="18" height="14"/><path d="M7 5v14M17 5v14M3 9h4M3 13h4M17 9h4M17 13h4"/>',
  backloggd: '<path d="M6 8h12a4 4 0 014 4v3a2 2 0 01-3.5 1.3L16 14H8l-2.5 2.3A2 2 0 012 15v-3a4 4 0 014-4zM8 10v3M6.5 11.5h3M16 11h1M18 12.5h1"/>',
  disco: '<rect x="3" y="8" width="18" height="9"/><path d="M6 13h6M17 12.5h.01"/>',
  pasta: '<path d="M3 6h7l2 2h9v11H3z"/>',
  doc: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'
};

function pegar (id) {
  return document.getElementById(id);
}

function emitir () {
  var i;
  for (i = 0; i < ouvintes.length; i++) ouvintes[i]();
}

function anotar (msg) {
  estado.log.unshift(new Date().toTimeString().slice(0, 5) + "  " + msg);
  if (estado.log.length > 30) estado.log.length = 30;
}

function icone (nome, tam) {
  var e = criar("span");
  e.style.display = "contents";
  e.innerHTML = '<svg viewBox="0 0 24 24" width="' + tam + '" height="' + tam + '" fill="none" stroke="currentColor" stroke-width="1">' + icones[nome] + "</svg>";
  return e;
}

/* ---------- configuracoes ---------- */

function config_site_padrao () {
  return { posteres: true, tamanho: 2, posteres_coloridos: false, links_coloridos: true, cores: true,
           estrelas: false, linhas: true, na_home: 6, na_aba: 20, na_desejos: 12 };
}

function config_padrao () {
  var c = { tema: "claro", tag_estilo: "icone", cartaz_bordas: true, cartaz_sem_sublinhado: false, sublinhado: true, fundo_pontilhado: true, amigos_por_pessoa: 5, amigos_no_feed: 30, amigos_na_home: 5, amigos_filtro_site: "", amigos_filtro_pessoa: "", amigos_com_meus: false, sites: {} };
  var i;
  for (i = 0; i < lista_sites.length; i++) c.sites[lista_sites[i]] = config_site_padrao();
  return c;
}

async function carregar_config () {
  var salva = await ler_salvo("config", {});
  var c = config_padrao();
  var herdadas = ["tamanho", "posteres_coloridos", "links_coloridos"];
  var globais = ["tema", "tag_estilo", "cartaz_bordas", "cartaz_sem_sublinhado", "sublinhado", "fundo_pontilhado", "amigos_por_pessoa", "amigos_no_feed", "amigos_na_home", "amigos_filtro_site", "amigos_filtro_pessoa", "amigos_com_meus"];
  var i, j, p, chave;
  for (i = 0; i < globais.length; i++) {
    if (salva[globais[i]] !== undefined) c[globais[i]] = salva[globais[i]];
  }
  for (i = 0; i < lista_sites.length; i++) {
    p = lista_sites[i];
    for (j = 0; j < herdadas.length; j++) {
      if (salva[herdadas[j]] !== undefined) c.sites[p][herdadas[j]] = salva[herdadas[j]];
    }
    if (salva.sites && salva.sites[p]) {
      for (chave in salva.sites[p]) c.sites[p][chave] = salva.sites[p][chave];
    }
  }
  estado.config = c;
}

function alternar_classe (classe, ligado) {
  if (ligado) document.body.classList.add(classe);
  else document.body.classList.remove(classe);
}

/* so o fundo e global; o resto vale por site e e aplicado em cada linha */
function aplicar_config () {
  alternar_classe("sem-fundo", !estado.config.fundo_pontilhado);
  alternar_classe("sem-sublinhado", !estado.config.sublinhado);
  document.documentElement.setAttribute("data-tema", estado.config.tema);
  if (estado.config.cartaz_sem_sublinhado) document.documentElement.setAttribute("data-sem-sublinhado-cartaz", "on");
  else document.documentElement.removeAttribute("data-sem-sublinhado-cartaz");
  if (estado.config.cartaz_bordas) document.documentElement.setAttribute("data-bordas", "on");
  else document.documentElement.setAttribute("data-bordas", "off");
}

function salvar_config () {
  gravar("config", estado.config);
  aplicar_config();
  emitir();
}

/* ---------- controles ---------- */

function botao (texto, ao_clicar) {
  var b = criar("button", "btn", texto);
  b.onclick = ao_clicar;
  return b;
}

function bolinha (cor) {
  return criar("span", "dot " + cor);
}

function caixa (marcado, ao_mudar) {
  var c = criar("input");
  c.type = "checkbox";
  c.checked = marcado;
  c.onchange = function () {
    ao_mudar(c.checked);
  };
  return c;
}

function radio (grupo, marcado, ao_mudar) {
  var r = criar("input");
  r.type = "radio";
  r.name = grupo;
  r.checked = marcado;
  r.onchange = function () {
    if (r.checked) ao_mudar();
  };
  return r;
}

function com_texto (controle, texto) {
  var l = criar("label", "opc");
  l.appendChild(controle);
  l.appendChild(document.createTextNode(texto));
  return l;
}

function seletor (valores, nomes, atual, ao_mudar) {
  var s = criar("select");
  var o, i;
  for (i = 0; i < valores.length; i++) {
    o = criar("option", "", nomes[i]);
    o.value = valores[i];
    s.appendChild(o);
  }
  s.value = atual;
  s.onchange = function () {
    ao_mudar(s.value);
  };
  return s;
}

function contador (min, max, passo, atual, ao_mudar) {
  var c = criar("div", "step");
  var valor = criar("b", "", String(atual));
  var par = criar("div");
  var mais = criar("button");
  var menos = criar("button");
  mais.onclick = function () {
    if (atual + passo <= max) atual = atual + passo;
    else atual = max;
    valor.textContent = String(atual);
    ao_mudar(atual);
  };
  menos.onclick = function () {
    if (atual - passo >= min) atual = atual - passo;
    else atual = min;
    valor.textContent = String(atual);
    ao_mudar(atual);
  };
  par.appendChild(mais);
  par.appendChild(menos);
  c.appendChild(valor);
  c.appendChild(par);
  return c;
}

/* linha de configuracao: rotulo + area de controles (linha.ctl) */
function linha (rotulo) {
  var l = criar("div", "row cx");
  var c = criar("div", "ctl");
  if (rotulo != "") l.appendChild(criar("label", "", rotulo));
  l.appendChild(c);
  l.ctl = c;
  return l;
}

function secao (titulo) {
  var s = criar("section");
  s.appendChild(criar("h2", "", titulo));
  return s;
}

/* ---------- dados ---------- */

async function carregar (fonte, forcar) {
  var plataforma = fontes[fonte].plataforma;
  var nome = sites[plataforma].nome;
  var perfis = await ler_salvo("perfis", {});
  var caches = await ler_salvo("cache2", {});
  var perfil = perfis[plataforma];
  var cache = caches[fonte];
  var d = { status: "carregando", itens: null, resumo: "", aviso: "", perfil: perfil };
  var r;
  estado.dados[fonte] = d;

  if (cache) {
    d.itens = cache.itens;
    d.resumo = cache.resumo;
    d.salvo_em = cache.salvo_em;
    d.status = "ok";
  }
  if (!perfil) {
    if (!cache) d.status = "sem_perfil";
    emitir();
    return;
  }
  emitir();
  if (cache && !forcar && cache.salvo_em && Date.now() - cache.salvo_em < 600000) return;
  try {
    r = await fontes[fonte].ler(perfil);
    if (r.itens.length == 0) throw new Error("nenhum item");
    if (cache) herdar_capas(r.itens, cache.itens);
    d.itens = r.itens;
    d.resumo = r.resumo;
    d.status = "ok";
    d.aviso = "";
    r.salvo_em = Date.now();
    d.salvo_em = r.salvo_em;
    caches = await ler_salvo("cache2", {});
    caches[fonte] = r;
    await gravar("cache2", caches);
    anotar(nome + " (" + fonte + "): ok (" + r.itens.length + ")");
  } catch (erro) {
    if (cache) d.status = "cache_antigo";
    else d.status = "erro";
    d.aviso = erro.message;
    anotar(nome + " (" + fonte + "): " + erro.message);
  }
  emitir();
}

function atualizar_tudo (forcar) {
  var i;
  for (i = 0; i < lista_fontes.length; i++) carregar(lista_fontes[i], forcar);
  if (estado.pagina == "amigos" || forcar) carregar_feed_amigos(forcar);
}

/* itens da fonte, na ordem em que vieram do site */
function itens_da_pagina (fonte) {
  var d = estado.dados[fonte];
  if (!d || !d.itens) return [];
  return d.itens;
}

/* ---------- pecas da tela ---------- */

/* estrela de 1 bit: cheia, meia (metade esquerda cheia) ou vazia; usa as cores do tema */
function desenho_estrela (tipo) {
  var forma = "M12 2l3 7 7 .6-5.3 4.7 1.7 7.2L12 17.8 6.6 21.5l1.7-7.2L3 9.6 10 9z";
  var cabeca = '<svg viewBox="0 0 24 24" width="14" height="14" style="stroke:var(--k);stroke-width:1.4;stroke-linejoin:miter">';
  var id;
  if (tipo == "cheia") return cabeca + '<path d="' + forma + '" style="fill:var(--k)"/></svg>';
  if (tipo == "vazia") return cabeca + '<path d="' + forma + '" style="fill:var(--w)"/></svg>';
  n_clip = n_clip + 1;
  id = "meia" + n_clip;
  return cabeca + '<path d="' + forma + '" style="fill:var(--w)"/><clipPath id="' + id + '"><rect x="0" y="0" width="12" height="24"/></clipPath><path d="' + forma + '" style="fill:var(--k)" clip-path="url(#' + id + ')"/></svg>';
}

/* nota de 0 a 5 desenhada com estrelas */
function estrelas (nota) {
  var e = criar("span", "estrelas");
  var i, tipo, caixa_svg;
  e.title = nota + " / 5";
  for (i = 1; i <= 5; i++) {
    if (nota >= i) tipo = "cheia";
    else if (nota >= i - 0.5) tipo = "meia";
    else tipo = "vazia";
    caixa_svg = criar("span");
    caixa_svg.innerHTML = desenho_estrela(tipo);
    e.appendChild(caixa_svg.firstChild);
  }
  return e;
}

function selo (item, plataforma) {
  var s = criar("span", "bd");
  var cfg = estado.config.sites[plataforma];
  var partes = [];
  var escala = item.escala || 5;
  if (item.data) partes.push(item.data);
  if (item.situacao) partes.push(item.situacao);
  if (item.nota && !cfg.estrelas) partes.push(item.nota + " / " + escala);
  s.textContent = partes.join(" · ");
  if (item.nota && cfg.estrelas) s.appendChild(estrelas(Math.round(item.nota / escala * 10) / 2));
  return s;
}

var fila_capas = [];
var ativas_capas = 0;

/* mantem as capas ja resolvidas quando a lista e baixada de novo */
function herdar_capas (novos, antigos) {
  var por_url = {};
  var i;
  for (i = 0; i < antigos.length; i++) por_url[antigos[i].url] = antigos[i];
  for (i = 0; i < novos.length; i++) {
    if (por_url[novos[i].url] && por_url[novos[i].url].capa_nivel) {
      novos[i].capa = por_url[novos[i].url].capa;
      novos[i].capa_nivel = por_url[novos[i].url].capa_nivel;
    }
  }
}

/* grava a capa nova em todos os caches que tem esse item */
async function guardar_capa (item) {
  var caches = await ler_salvo("cache2", {});
  var mudou = false;
  var chave, i, lista;
  for (chave in caches) {
    lista = caches[chave].itens;
    if (!lista) continue;
    for (i = 0; i < lista.length; i++) {
      if (lista[i].url == item.url) {
        lista[i].capa = item.capa;
        lista[i].capa_nivel = item.capa_nivel;
        mudou = true;
      }
    }
  }
  if (mudou) await gravar("cache2", caches);
}

/* tenta os jeitos de achar a capa, um por vez, ate um dar certo */
async function buscar_capa (item, plataforma) {
  var nivel = item.capa_nivel || 0;
  var total = niveis_de_capa(plataforma);
  var nova = "";
  while (nivel < total && nova == "") {
    try {
      nova = await resolver_capa(item, plataforma, nivel);
    } catch (e) {
      nova = "";
    }
    nivel = nivel + 1;
    if (nova == item.capa) nova = "";
  }
  item.capa_nivel = nivel;
  item.capa = nova;
  item.na_fila = false;
  await guardar_capa(item);
  emitir();
}

function rodar_fila_capas () {
  var par;
  var depois = function () {
    ativas_capas = ativas_capas - 1;
    rodar_fila_capas();
  };
  while (ativas_capas < 3 && fila_capas.length > 0) {
    par = fila_capas.shift();
    ativas_capas = ativas_capas + 1;
    buscar_capa(par[0], par[1]).then(depois, depois);
  }
}

/* pede uma capa melhor para o item (no maximo 3 pedidos ao mesmo tempo) */
function pedir_capa (item, plataforma) {
  if (item.na_fila) return;
  if ((item.capa_nivel || 0) >= niveis_de_capa(plataforma)) return;
  item.na_fila = true;
  fila_capas.push([item, plataforma]);
  rodar_fila_capas();
}

/* uma linha da lista; tamanho, cores e linhas vem da configuracao do site */
function linha_do_item (item, plataforma, com_tag) {
  var l = criar("div", "row it");
  l.setAttribute("data-plataforma", plataforma);
  var cfg = estado.config.sites[plataforma];
  var t = tamanhos[cfg.tamanho - 1];
  var alt = t[1];
  var img, a, capa_link, caixa_t, sub;
  if (plataforma == "aoty") alt = t[0];
  l.style.setProperty("--pw", t[0] + "px");
  l.style.setProperty("--ph", alt + "px");
  if (!cfg.cores) l.classList.add("mono");
  if (!cfg.links_coloridos) l.classList.add("sem-link");
  if (cfg.posteres_coloridos) l.classList.add("pos-cor");
  if (!cfg.linhas) l.classList.add("sem-linhas");
  if (cfg.posteres) {
    capa_link = criar("a", "capa");
    capa_link.href = item.url;
    capa_link.target = "_blank";
    capa_link.setAttribute("aria-label", item.titulo);
    if (item.capa) {
      img = criar("img");
      img.referrerPolicy = "no-referrer";
      img.alt = "";
      img.onerror = function () {
        this.replaceWith(criar("span", "ph"));
        pedir_capa(item, plataforma);
      };
      img.src = item.capa;
      capa_link.appendChild(img);
    } else {
      capa_link.appendChild(criar("span", "ph"));
      pedir_capa(item, plataforma);
    }
    l.appendChild(capa_link);
  }
  a = criar("a", "", item.titulo);
  a.href = item.url;
  a.target = "_blank";
  caixa_t = criar("div", "t");
  caixa_t.appendChild(a);
  if (com_tag && estado.config.tag_estilo == "icone") {
    sub = criar("div", "subt");
    sub.title = sites[plataforma].tipo;
    sub.appendChild(icone(plataforma, 14));
    caixa_t.appendChild(sub);
  }
  l.appendChild(caixa_t);
  if (com_tag && estado.config.tag_estilo != "icone") l.appendChild(criar("span", "tag", sites[plataforma].tipo));
  l.appendChild(selo(item, plataforma));
  return l;
}

function mensagem_do_estado (plataforma, d) {
  if (d.status == "sem_perfil") return "Perfil não detectado. Cole o link público do seu perfil no " + sites[plataforma].nome + ".";
  if (d.status == "erro") return d.aviso;
  return "Carregando…";
}

/* campo para colar o link do perfil (aceita qualquer link do site: perfil, watchlist, ratings...) */
function linha_perfil (plataforma) {
  var l = linha("Perfil");
  var campo = criar("input");
  campo.type = "text";
  campo.placeholder = "Link do seu perfil no " + sites[plataforma].nome;
  l.ctl.appendChild(campo);
  l.ctl.appendChild(botao("Usar link", async function () {
    var link = normalizar_perfil(plataforma, campo.value.trim());
    var perfis;
    if (link == "") return;
    perfis = await ler_salvo("perfis", {});
    perfis[plataforma] = link;
    await gravar("perfis", perfis);
  }));
  return l;
}

/* lista de uma fonte (atividade ou desejos); chave_limite: na_aba ou na_desejos */
function lista_da_fonte (fonte, chave_limite) {
  var plataforma = fontes[fonte].plataforma;
  var caixa_lista = criar("div", "lista");
  var desenhar = function () {
    var d = estado.dados[fonte] || { status: "carregando" };
    var limite = estado.config.sites[plataforma][chave_limite];
    var itens, i;
    caixa_lista.replaceChildren();
    if (!d.itens) {
      caixa_lista.appendChild(criar("p", "msg", mensagem_do_estado(plataforma, d)));
      if ((d.status == "sem_perfil" || d.status == "erro") && fonte == plataforma) caixa_lista.appendChild(linha_perfil(plataforma));
      return;
    }
    if (fonte != plataforma) caixa_lista.appendChild(criar("p", "msg", d.resumo + quando(d.salvo_em)));
    itens = itens_da_pagina(fonte);
    if (itens.length == 0) caixa_lista.appendChild(criar("p", "msg", "Nenhum item."));
    for (i = 0; i < itens.length && i < limite; i++) {
      caixa_lista.appendChild(linha_do_item(itens[i], plataforma, false));
    }
    if (d.aviso != "") caixa_lista.appendChild(criar("p", "msg", "Aviso: " + d.aviso));
  };
  ouvintes.push(desenhar);
  desenhar();
  return caixa_lista;
}

/* texto curto: ha quanto tempo os dados foram salvos */
function quando (t) {
  var min;
  if (!t) return "";
  min = Math.floor((Date.now() - t) / 60000);
  if (min < 1) return " · salvo agora";
  if (min < 60) return " · salvo há " + min + " min";
  return " · salvo há " + Math.floor(min / 60) + " h";
}

function linha_de_status (plataforma) {
  var caixa_status = criar("div");
  var desenhar = function () {
    var d = estado.dados[plataforma] || { status: "carregando", resumo: "" };
    var nomes = { ok: "Conectado", cache_antigo: "Mostrando cache", carregando: "Carregando", sem_perfil: "Perfil não detectado", erro: "Erro" };
    var l = linha("Status");
    var cor = "o";
    var info = criar("span", "bd");
    if (d.status == "ok") cor = "b";
    if (d.status == "carregando") cor = "";
    info.appendChild(bolinha(cor));
    info.appendChild(document.createTextNode(nomes[d.status] + (d.resumo != "" ? " · " + d.resumo : "") + quando(d.salvo_em)));
    l.ctl.appendChild(info);
    l.ctl.appendChild(botao("Atualizar", function () {
      carregar(plataforma, true);
    }));
    caixa_status.replaceChildren(l);
  };
  ouvintes.push(desenhar);
  desenhar();
  return caixa_status;
}

/* ---------- configuracoes na tela ---------- */

/* esquece o link e os dados salvos de um site */
async function esquecer (plataforma) {
  var perfis = await ler_salvo("perfis", {});
  var caches = await ler_salvo("cache2", {});
  delete perfis[plataforma];
  delete caches[plataforma];
  delete caches[plataforma + "_desejos"];
  await gravar("cache2", caches);
  await gravar("perfis", perfis);
}

/* link do perfil salvo: da para trocar ou esquecer */
function linha_do_perfil (plataforma) {
  var l = linha("Link do perfil");
  var campo = criar("input");
  var d = estado.dados[plataforma];
  campo.type = "text";
  campo.placeholder = "Cole um link seu no " + sites[plataforma].nome;
  if (d && d.perfil) campo.value = d.perfil;
  l.ctl.appendChild(campo);
  l.ctl.appendChild(botao("Salvar", async function () {
    var link = normalizar_perfil(plataforma, campo.value.trim());
    var perfis;
    if (link == "") return;
    perfis = await ler_salvo("perfis", {});
    perfis[plataforma] = link;
    await gravar("perfis", perfis);
  }));
  l.ctl.appendChild(botao("Esquecer", function () {
    esquecer(plataforma);
    campo.value = "";
  }));
  return l;
}

/* stepper de um limite (na_home, na_aba ou na_desejos) de um site */
function linha_de_limite (rotulo, cfg, chave, min, max, passo) {
  var l = linha(rotulo);
  l.ctl.appendChild(contador(min, max, passo, cfg[chave], function (v) {
    cfg[chave] = v;
    salvar_config();
  }));
  return l;
}

/* true se a opcao esta ligada em todos os sites da lista */
function todos_com (alvos, chave) {
  var i;
  for (i = 0; i < alvos.length; i++) {
    if (!estado.config.sites[alvos[i]][chave]) return false;
  }
  return true;
}

/* muda uma opcao em todos os sites da lista */
function definir_em (alvos, chave, valor) {
  var i;
  for (i = 0; i < alvos.length; i++) estado.config.sites[alvos[i]][chave] = valor;
  salvar_config();
}

function linha_de_limite_em (rotulo, alvos, chave, min, max, passo) {
  var l = linha(rotulo);
  l.ctl.appendChild(contador(min, max, passo, estado.config.sites[alvos[0]][chave], function (v) {
    definir_em(alvos, chave, v);
  }));
  return l;
}

function opcao_em (alvos, chave, texto) {
  return com_texto(caixa(todos_com(alvos, chave), function (v) { definir_em(alvos, chave, v); }), texto);
}

/* opcoes de personalizacao: para um site (alvos com 1 item) ou para todos de uma vez */
function bloco_de_opcoes (alvos) {
  var c = estado.config;
  var cfg = c.sites[alvos[0]];
  var unico = (alvos.length == 1);
  var bloco = criar("div");
  var nome_img = "Pôsteres e capas";
  var d, l, desliza, rotulo_tam;
  if (unico && alvos[0] == "aoty") nome_img = "Capas";
  if (unico && alvos[0] != "aoty") nome_img = "Pôsteres";
  if (unico) {
    d = estado.dados[alvos[0]];
    if (d && d.perfil) bloco.appendChild(linha_de_status(alvos[0]));
    bloco.appendChild(linha_do_perfil(alvos[0]));
  }

  l = linha(nome_img);
  l.ctl.appendChild(opcao_em(alvos, "posteres", "Mostrar"));
  l.ctl.appendChild(opcao_em(alvos, "posteres_coloridos", "Coloridos"));
  bloco.appendChild(l);

  l = linha("Tamanho");
  desliza = criar("input");
  desliza.type = "range";
  desliza.min = "1";
  desliza.max = "4";
  desliza.step = "1";
  desliza.value = String(cfg.tamanho);
  rotulo_tam = criar("span", "chrome", nomes_tamanho[cfg.tamanho - 1]);
  desliza.oninput = function () {
    rotulo_tam.textContent = nomes_tamanho[Number(desliza.value) - 1];
    definir_em(alvos, "tamanho", Number(desliza.value));
  };
  l.ctl.appendChild(desliza);
  l.ctl.appendChild(rotulo_tam);
  bloco.appendChild(l);

  l = linha("Cores");
  l.ctl.appendChild(opcao_em(alvos, "links_coloridos", "Links azuis"));
  l.ctl.appendChild(opcao_em(alvos, "cores", "Status coloridos"));
  bloco.appendChild(l);

  l = linha("Itens");
  l.ctl.appendChild(opcao_em(alvos, "linhas", "Linhas entre itens"));
  l.ctl.appendChild(opcao_em(alvos, "estrelas", "Notas em estrelas"));
  bloco.appendChild(l);

  bloco.appendChild(linha_de_limite_em("Itens no Início", alvos, "na_home", 0, 20, 1));
  bloco.appendChild(linha_de_limite_em("Itens na aba", alvos, "na_aba", 5, 60, 5));
  if (!(unico && alvos[0] == "aoty")) bloco.appendChild(linha_de_limite_em("Itens em Desejados", alvos, "na_desejos", 5, 60, 5));

  return bloco;
}

function bloco_do_site (plataforma) {
  return bloco_de_opcoes([plataforma]);
}

/* configuracoes que a janela lateral mostra para cada pagina (null = nenhuma) */
function bloco_da_pagina (id) {
  var c = estado.config;
  var bloco = criar("div");
  var chave = "na_home";
  var i, p;
  if (id == "config") return null;
  if (id == "amigos") {
    bloco.appendChild(linha_de_limite("Itens por pessoa", c, "amigos_por_pessoa", 1, 10, 1));
    bloco.appendChild(linha_de_limite("Itens no feed", c, "amigos_no_feed", 5, 100, 5));
    return bloco;
  }
  if (id != "home" && id != "desejados") return bloco_do_site(id);
  if (id == "desejados") chave = "na_desejos";
  for (i = 0; i < lista_sites.length; i++) {
    p = lista_sites[i];
    if (id == "desejados" && p == "aoty") continue;
    bloco.appendChild(linha_de_limite(sites[p].nome, c.sites[p], chave, 0, 60, 1));
  }
  if (id == "home") {
    bloco.appendChild(linha_de_limite("Amigos", c, "amigos_na_home", 0, 20, 1));
    bloco.appendChild(linha_tag_estilo());
  }
  return bloco;
}

/* como mostrar o tipo do item na lista do Inicio: icone abaixo do titulo ou caixa de texto */
function linha_tag_estilo () {
  var c = estado.config;
  var l = linha("Tipo do item");
  l.ctl.appendChild(com_texto(radio("tag", c.tag_estilo == "icone", function () { c.tag_estilo = "icone"; salvar_config(); }), "Ícone abaixo do título"));
  l.ctl.appendChild(com_texto(radio("tag", c.tag_estilo == "caixa", function () { c.tag_estilo = "caixa"; salvar_config(); }), "Caixa de texto"));
  return l;
}

function nome_da_pagina (id) {
  var i;
  for (i = 0; i < paginas.length; i++) {
    if (paginas[i][0] == id) return paginas[i][1];
  }
  return id;
}

/* mostra, esconde ou atualiza a janela de configuracoes ao lado da principal */
function atualizar_painel_config () {
  var janela = pegar("janela_config");
  var corpo = pegar("corpo_config");
  var bloco = bloco_da_pagina(estado.pagina);
  if (!estado.config_aberta || bloco === null) {
    janela.style.display = "none";
    pegar("desktop").classList.remove("com-config");
    return;
  }
  corpo.replaceChildren();
  corpo.appendChild(bloco);
  pegar("titulo_config").textContent = "Configurações · " + nome_da_pagina(estado.pagina);
  janela.style.display = "flex";
  pegar("desktop").classList.add("com-config");
}

function alternar_config () {
  estado.config_aberta = !estado.config_aberta;
  atualizar_painel_config();
}

/* ---------- paginas ---------- */

function montar_inicio (painel) {
  var resumo = criar("div");
  var recentes = criar("div", "lista");
  var amigos = criar("div", "lista");
  var bloco_amigos = secao("Amigos");
  var s, ver_todos;
  var desenhar = function () {
    var i, j, p, d, l, info, cor, itens, feed;
    feed = feed_dos_amigos({ filtrar: false, com_meus: false, limite: estado.config.amigos_na_home });
    bloco_amigos.style.display = feed.length == 0 ? "none" : "";
    amigos.replaceChildren();
    for (i = 0; i < feed.length; i++) amigos.appendChild(linha_de_amigo(feed[i]));
    resumo.replaceChildren();
    recentes.replaceChildren();
    for (i = 0; i < lista_sites.length; i++) {
      p = lista_sites[i];
      d = estado.dados[p] || { status: "carregando", resumo: "" };
      l = linha(sites[p].nome);
      if (!estado.config.sites[p].cores) l.classList.add("mono");
      cor = "o";
      if (d.status == "ok") cor = "b";
      if (d.status == "carregando") cor = "";
      info = criar("span", "bd");
      info.appendChild(bolinha(cor));
      info.appendChild(document.createTextNode(d.resumo != "" ? d.resumo : "sem dados"));
      l.ctl.appendChild(info);
      l.ctl.appendChild(botao("Abrir", function () {
        ir_para(this);
      }.bind(p)));
      resumo.appendChild(l);
      itens = itens_da_pagina(p);
      for (j = 0; j < estado.config.sites[p].na_home && j < itens.length; j++) {
        recentes.appendChild(linha_do_item(itens[j], p, true));
      }
    }
  };
  ouvintes.push(desenhar);
  desenhar();

  ver_todos = linha("");
  ver_todos.ctl.appendChild(botao("Ver todos", function () {
    ir_para("amigos");
  }));
  bloco_amigos.appendChild(amigos);
  bloco_amigos.appendChild(ver_todos);
  painel.appendChild(bloco_amigos);
  s = secao("Recentes");
  s.appendChild(recentes);
  painel.appendChild(s);
  s = secao("Resumo");
  s.appendChild(resumo);
  painel.appendChild(s);
}

function montar_config (painel) {
  var s = secao("Temas");
  var l = linha("Tema");
  var c = estado.config;
  var i;
  l.ctl.appendChild(com_texto(radio("tema", c.tema == "claro", function () { c.tema = "claro"; salvar_config(); }), "Claro"));
  l.ctl.appendChild(com_texto(radio("tema", c.tema == "escuro", function () { c.tema = "escuro"; salvar_config(); }), "Escuro"));
  l.ctl.appendChild(com_texto(radio("tema", c.tema == "cartaz", function () { c.tema = "cartaz"; salvar_config(); }), "Cartaz"));
  s.appendChild(l);
  l = linha("Fundo");
  l.ctl.appendChild(com_texto(caixa(c.fundo_pontilhado, function (v) { c.fundo_pontilhado = v; salvar_config(); }), "Fundo pontilhado"));
  s.appendChild(l);
  l = linha("Nomes dos itens");
  l.ctl.appendChild(com_texto(caixa(c.sublinhado, function (v) { c.sublinhado = v; salvar_config(); }), "Sublinhar os nomes"));
  s.appendChild(l);
  l = linha("Tema Cartaz");
  l.ctl.appendChild(com_texto(caixa(c.cartaz_bordas, function (v) { c.cartaz_bordas = v; salvar_config(); }), "Bordas coloridas nos cartões"));
  l.ctl.appendChild(com_texto(caixa(c.cartaz_sem_sublinhado, function (v) { c.cartaz_sem_sublinhado = v; salvar_config(); }), "Remover sublinhado dos cartazes"));
  s.appendChild(l);
  painel.appendChild(s);

  s = secao_sub("Início", "Lista de recentes");
  s.appendChild(linha_tag_estilo());
  painel.appendChild(s);

  s = secao_sub("Todos os sites", "Muda a opção em todos de uma vez");
  s.appendChild(bloco_de_opcoes(lista_sites));
  painel.appendChild(s);

  for (i = 0; i < lista_sites.length; i++) {
    s = secao(sites[lista_sites[i]].nome);
    s.appendChild(bloco_do_site(lista_sites[i]));
    painel.appendChild(s);
  }
}

/* secao com titulo e subtitulo */
function secao_sub (titulo, subtitulo) {
  var s = secao(titulo);
  s.appendChild(criar("p", "sub", subtitulo));
  return s;
}

function montar_site (painel, plataforma) {
  var titulos = { letterboxd: "Diário recente", backloggd: "Atividade recente", aoty: "Últimas notas" };
  var desejos = { letterboxd: "Watchlist", backloggd: "Wishlist" };
  var s = secao_sub(sites[plataforma].nome, titulos[plataforma]);
  s.appendChild(lista_da_fonte(plataforma, "na_aba"));
  painel.appendChild(s);
  if (desejos[plataforma]) {
    s = secao_sub(sites[plataforma].nome, desejos[plataforma]);
    s.appendChild(lista_da_fonte(plataforma + "_desejos", "na_desejos"));
    painel.appendChild(s);
  }
}

/* aba Desejados: as wishlists de todos os sites juntas */
function montar_desejados (painel) {
  var com_desejos = ["letterboxd", "backloggd"];
  var rotulos = { letterboxd: "Letterboxd Watchlist", backloggd: "Backloggd Wishlist" };
  var i, s;
  for (i = 0; i < com_desejos.length; i++) {
    s = secao(rotulos[com_desejos[i]]);
    s.appendChild(lista_da_fonte(com_desejos[i] + "_desejos", "na_desejos"));
    painel.appendChild(s);
  }
}

/* ---------- amigos: quem a pessoa segue nos sites (feed unico por data) ---------- */

var limite_por_site = 20;
var minutos_cache_amigos = 30;
var itens_guardados_por_amigo = 10;

/* roda as tarefas (funcoes async) com no maximo "limite" ao mesmo tempo */
async function rodar_em_fila (tarefas, limite) {
  var proximo = 0;
  var lista = [];
  var k;
  var trabalhador = async function () {
    var i;
    while (proximo < tarefas.length) {
      i = proximo;
      proximo = proximo + 1;
      await tarefas[i]();
    }
  };
  for (k = 0; k < limite; k++) lista.push(trabalhador());
  await Promise.all(lista);
}

async function carregar_lista_amigos () {
  var salva = await ler_salvo("amigos", {});
  var i, p;
  for (i = 0; i < lista_sites.length; i++) {
    p = lista_sites[i];
    if (salva[p]) estado.amigos.lista[p] = salva[p];
  }
}

function gravar_lista_amigos () {
  return gravar("amigos", estado.amigos.lista);
}

/* pessoas marcadas para entrar no feed, de todos os sites */
function amigos_ativos () {
  var ativos = [];
  var i, j, p, l;
  for (i = 0; i < lista_sites.length; i++) {
    p = lista_sites[i];
    l = estado.amigos.lista[p];
    for (j = 0; j < l.length; j++) {
      if (l[j].ativo) ativos.push({ plataforma: p, nome: l[j].nome, url: l[j].url, avatar: l[j].avatar || "" });
    }
  }
  return ativos;
}

function contar_ativos (plataforma) {
  var l = estado.amigos.lista[plataforma];
  var n = 0;
  var i;
  for (i = 0; i < l.length; i++) {
    if (l[i].ativo) n = n + 1;
  }
  return n;
}

async function carregar_cache_amigos () {
  var a = estado.amigos;
  var i;
  a.caches = await ler_salvo("cache_amigos", {});
  a.vistos = await ler_salvo("amigos_vistos", []);
  a.vistos_mapa = {};
  for (i = 0; i < a.vistos.length; i++) a.vistos_mapa[a.vistos[i]] = true;
}

/* ao entrar na aba: o que ja foi visto antes fica de fora do "novo" (na primeira vez nada e novo) */
function iniciar_sessao_amigos () {
  var a = estado.amigos;
  var chave;
  a.vistos_sessao = {};
  for (chave in a.vistos_mapa) a.vistos_sessao[chave] = true;
  a.vistos_validos = a.vistos.length > 0;
}

/* guarda o que ja apareceu no feed (ate 800 itens) para marcar so o que for novo da proxima vez */
async function registrar_vistos () {
  var a = estado.amigos;
  var lista = entradas_dos_amigos(false);
  var i, chave;
  for (i = 0; i < lista.length; i++) {
    chave = lista[i].url + "|" + lista[i].pessoa;
    if (!a.vistos_mapa[chave]) {
      a.vistos_mapa[chave] = true;
      a.vistos.push(chave);
    }
  }
  if (a.vistos.length > 800) {
    a.vistos = a.vistos.slice(a.vistos.length - 800);
    a.vistos_mapa = {};
    for (i = 0; i < a.vistos.length; i++) a.vistos_mapa[a.vistos[i]] = true;
  }
  await gravar("amigos_vistos", a.vistos);
}

/* atividade de quem esta marcado (e, se pedido, a sua), do mais novo para o mais antigo; sem repetir pessoa + item */
function entradas_dos_amigos (com_meus) {
  var ativos = amigos_ativos();
  var bruto = [];
  var lista = [];
  var repetidos = {};
  var por_pessoa = estado.config.amigos_por_pessoa;
  var i, p, c, chave;
  var juntar = function (itens, plataforma, pessoa, nome, avatar) {
    var j, k, e;
    for (j = 0; j < itens.length && j < por_pessoa; j++) {
      e = {};
      for (k in itens[j]) e[k] = itens[j][k];
      e.plataforma = plataforma;
      e.pessoa = pessoa;
      e.por = nome;
      e.avatar = avatar;
      e.ts = ts_da_data(e.data);
      e.ordem = bruto.length;
      e.origem = itens[j];
      bruto.push(e);
    }
  };
  for (i = 0; i < ativos.length; i++) {
    c = estado.amigos.caches[ativos[i].url];
    if (c && c.itens) juntar(c.itens, ativos[i].plataforma, ativos[i].url, ativos[i].nome, ativos[i].avatar);
  }
  if (com_meus) {
    for (i = 0; i < lista_sites.length; i++) {
      p = lista_sites[i];
      if (estado.dados[p] && estado.dados[p].itens) juntar(estado.dados[p].itens, p, "voce", "você", "");
    }
  }
  bruto.sort(function (x, y) {
    if (x.ts != y.ts) return y.ts - x.ts;
    return x.ordem - y.ordem;
  });
  for (i = 0; i < bruto.length; i++) {
    chave = bruto[i].url + "|" + bruto[i].pessoa;
    if (repetidos[chave]) continue;
    repetidos[chave] = true;
    lista.push(bruto[i]);
  }
  return lista;
}

/* o objeto de cada item do feed e sempre o mesmo entre um desenho e outro: e nele que ficam a capa e o andamento da
 * busca de capa (pedir_capa). se fosse recriado a cada desenho, a busca recomecaria sem parar */
function item_estavel (origem) {
  var e = estado.amigos.estaveis[origem.url];
  var k;
  if (!e) {
    e = { capa: origem.capa };
    estado.amigos.estaveis[origem.url] = e;
  }
  for (k in origem) {
    if (k != "capa" && k != "capa_nivel" && k != "na_fila") e[k] = origem[k];
  }
  return e;
}

/* o feed pronto: filtros (site e pessoa), itens que varias pessoas registraram viram uma linha so, "novo" e limite.
 * opcoes: { filtrar, com_meus, limite } */
function feed_dos_amigos (opcoes) {
  var c = estado.config;
  var a = estado.amigos;
  var bruto = entradas_dos_amigos(opcoes.com_meus);
  var ativos = amigos_ativos();
  var lista = [];
  var onde = {};
  var pessoa_valida = false;
  var i, e, novo, pos, existe, linha_item;
  if (opcoes.filtrar && c.amigos_filtro_pessoa != "") {
    if (c.amigos_filtro_pessoa == "voce" && opcoes.com_meus) pessoa_valida = true;
    for (i = 0; i < ativos.length; i++) {
      if (ativos[i].url == c.amigos_filtro_pessoa) pessoa_valida = true;
    }
  }
  for (i = 0; i < bruto.length; i++) {
    e = bruto[i];
    if (opcoes.filtrar && c.amigos_filtro_site != "" && e.plataforma != c.amigos_filtro_site) continue;
    if (pessoa_valida && e.pessoa != c.amigos_filtro_pessoa) continue;
    novo = a.vistos_validos && !a.vistos_sessao[e.url + "|" + e.pessoa];
    pos = onde[e.url];
    if (pos === undefined) {
      onde[e.url] = lista.length;
      linha_item = item_estavel(e.origem);
      linha_item.plataforma = e.plataforma;
      linha_item.pessoa = e.pessoa;
      linha_item.por = e.por;
      linha_item.ts = e.ts;
      linha_item.pessoas = [{ nome: e.por, url: e.pessoa, avatar: e.avatar }];
      linha_item.novo = novo;
      lista.push(linha_item);
    } else {
      existe = lista[pos];
      existe.pessoas.push({ nome: e.por, url: e.pessoa, avatar: e.avatar });
      if (novo) existe.novo = true;
      existe.nota = 0;
      existe.situacao = "";
    }
  }
  return lista.slice(0, opcoes.limite);
}

/* titulo de cada dia no feed: Hoje, Ontem ou a data por extenso */
function rotulo_do_dia (ts) {
  var agora = new Date();
  var inicio = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).getTime();
  var dias;
  if (ts == 0) return "Sem data";
  dias = Math.round((inicio - ts) / 86400000);
  if (dias <= 0) return "Hoje";
  if (dias == 1) return "Ontem";
  return new Date(ts).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

/* le a atividade recente de cada pessoa marcada (3 por vez, com cache de minutos_cache_amigos) */
async function carregar_feed_amigos (forcar) {
  var ativos = amigos_ativos();
  var tarefas = [];
  var novos = {};
  var i;
  var fazer = function (amigo) {
    return async function () {
      var c = estado.amigos.caches[amigo.url];
      var r;
      if (c && !forcar && c.salvo_em && Date.now() - c.salvo_em < minutos_cache_amigos * 60000) return;
      try {
        r = await fontes[amigo.plataforma].ler(amigo.url);
        estado.amigos.caches[amigo.url] = { itens: r.itens.slice(0, itens_guardados_por_amigo), salvo_em: Date.now() };
        delete estado.amigos.avisos[amigo.url];
        anotar(amigo.nome + " (" + amigo.plataforma + "): ok (" + r.itens.length + ")");
      } catch (erro) {
        estado.amigos.avisos[amigo.url] = amigo.nome + " (" + sites[amigo.plataforma].nome + "): " + erro.message;
        anotar(amigo.nome + " (" + amigo.plataforma + "): " + erro.message);
      }
      emitir();
    };
  };
  if (estado.amigos.carregando) {
    estado.amigos.pendente = estado.amigos.pendente || !!forcar;
    estado.amigos.refazer = true;
    return;
  }
  estado.amigos.carregando = true;
  estado.amigos.caches = await ler_salvo("cache_amigos", {});
  emitir();
  for (i = 0; i < ativos.length; i++) tarefas.push(fazer(ativos[i]));
  await rodar_em_fila(tarefas, 3);
  for (i = 0; i < ativos.length; i++) {
    if (estado.amigos.caches[ativos[i].url]) novos[ativos[i].url] = estado.amigos.caches[ativos[i].url];
  }
  estado.amigos.caches = novos;
  await gravar("cache_amigos", novos);
  await registrar_vistos();
  estado.amigos.carregando = false;
  emitir();
  if (estado.amigos.refazer) {
    forcar = estado.amigos.pendente;
    estado.amigos.refazer = false;
    estado.amigos.pendente = false;
    carregar_feed_amigos(forcar);
  }
}

/* importa a lista de "seguindo" do perfil que a pessoa ja informou; quem estava marcado continua marcado */
async function importar_seguindo (plataforma) {
  var perfis = await ler_salvo("perfis", {});
  var perfil = perfis[plataforma];
  var antigos = estado.amigos.lista[plataforma];
  var marcados = {};
  var novos = [];
  var gente, i;
  if (!perfil) {
    estado.amigos.msg[plataforma] = "Cole primeiro o link do seu perfil na aba " + sites[plataforma].nome + ".";
    emitir();
    return;
  }
  estado.amigos.importando = plataforma;
  estado.amigos.msg[plataforma] = "";
  emitir();
  try {
    gente = await ler_seguindo(plataforma, perfil);
    for (i = 0; i < antigos.length; i++) marcados[antigos[i].url] = antigos[i].ativo;
    for (i = 0; i < gente.length; i++) novos.push({ nome: gente[i].nome, url: gente[i].url, avatar: gente[i].avatar || "", ativo: marcados[gente[i].url] === true });
    estado.amigos.lista[plataforma] = novos;
    await gravar_lista_amigos();
    estado.amigos.msg[plataforma] = gente.length + " pessoas importadas.";
    anotar(sites[plataforma].nome + " (seguindo): " + gente.length + " pessoas");
  } catch (erro) {
    estado.amigos.msg[plataforma] = erro.message;
    anotar(sites[plataforma].nome + " (seguindo): " + erro.message);
  }
  estado.amigos.importando = "";
  emitir();
  if (estado.pagina == "amigos") carregar_feed_amigos(false);
}

function marcar_amigo (plataforma, url, ligado) {
  var l = estado.amigos.lista[plataforma];
  var i;
  for (i = 0; i < l.length; i++) {
    if (l[i].url == url) l[i].ativo = ligado;
  }
  gravar_lista_amigos();
  carregar_feed_amigos(false);
}

function linha_da_pessoa (plataforma, pessoa, refazer) {
  var l = linha(pessoa.nome);
  l.ctl.appendChild(caixa(pessoa.ativo, function (ligado) {
    if (ligado && contar_ativos(plataforma) >= limite_por_site) {
      estado.amigos.msg[plataforma] = "Limite de " + limite_por_site + " pessoas por site no feed.";
      refazer();
      return;
    }
    marcar_amigo(plataforma, pessoa.url, ligado);
    refazer();
  }));
  return l;
}

/* nome da pessoa no feed: clicar nele filtra o feed so por ela */
function link_da_pessoa (pessoa) {
  var a = criar("a", "pessoa", pessoa.nome);
  a.href = "#";
  a.onclick = function (ev) {
    ev.preventDefault();
    estado.config.amigos_filtro_pessoa = pessoa.url;
    salvar_config();
  };
  return a;
}

/* uma linha do feed: o item + "por fulano" (foto, ate 3 nomes, "novo") */
function linha_de_amigo (entrada) {
  var l = linha_do_item(entrada, entrada.plataforma, true);
  var caixa_t = l.querySelector(".t");
  var extra = criar("div", "por");
  var pessoas = entrada.pessoas;
  var i, img;
  if (pessoas[0].avatar && estado.config.tema != "cartaz") {
    img = criar("img");
    img.referrerPolicy = "no-referrer";
    img.alt = "";
    img.onerror = function () {
      this.remove();
    };
    img.src = pessoas[0].avatar;
    extra.appendChild(img);
  }
  extra.appendChild(document.createTextNode("por "));
  for (i = 0; i < pessoas.length && i < 3; i++) {
    if (i > 0) extra.appendChild(document.createTextNode(i == pessoas.length - 1 ? " e " : ", "));
    extra.appendChild(link_da_pessoa(pessoas[i]));
  }
  if (pessoas.length > 3) extra.appendChild(document.createTextNode(" e +" + (pessoas.length - 3)));
  if (entrada.novo) extra.appendChild(criar("span", "tag", "novo"));
  if (caixa_t) caixa_t.appendChild(extra);
  return l;
}

function radio_de_site (valor, rotulo) {
  var c = estado.config;
  return com_texto(radio("filtro_site", c.amigos_filtro_site == valor, function () {
    c.amigos_filtro_site = valor;
    salvar_config();
  }), rotulo);
}

function seletor_de_pessoa () {
  var c = estado.config;
  var seletor = criar("select");
  var ativos = amigos_ativos();
  var i, op;
  ativos.sort(function (x, y) {
    return x.nome.toLowerCase().localeCompare(y.nome.toLowerCase());
  });
  op = criar("option", "", "Todas as pessoas");
  op.value = "";
  seletor.appendChild(op);
  if (c.amigos_com_meus) {
    op = criar("option", "", "Você");
    op.value = "voce";
    seletor.appendChild(op);
  }
  for (i = 0; i < ativos.length; i++) {
    op = criar("option", "", ativos[i].nome + " (" + sites[ativos[i].plataforma].nome + ")");
    op.value = ativos[i].url;
    seletor.appendChild(op);
  }
  seletor.value = c.amigos_filtro_pessoa;
  if (seletor.value != c.amigos_filtro_pessoa) seletor.value = "";
  seletor.onchange = function () {
    c.amigos_filtro_pessoa = seletor.value;
    salvar_config();
  };
  return seletor;
}

function linhas_de_filtros_amigos () {
  var c = estado.config;
  var bloco = criar("div");
  var por_site = linha("Site");
  var por_pessoa = linha("Pessoa");
  var i;
  por_site.ctl.appendChild(radio_de_site("", "Todos"));
  for (i = 0; i < lista_sites.length; i++) por_site.ctl.appendChild(radio_de_site(lista_sites[i], sites[lista_sites[i]].nome));
  por_pessoa.ctl.appendChild(seletor_de_pessoa());
  por_pessoa.ctl.appendChild(com_texto(caixa(c.amigos_com_meus, function (ligado) {
    c.amigos_com_meus = ligado;
    salvar_config();
  }), "Incluir minha atividade"));
  bloco.appendChild(por_site);
  bloco.appendChild(por_pessoa);
  return bloco;
}

function montar_amigos (painel) {
  var caixa_filtros = criar("div");
  var caixa_feed = criar("div", "lista");
  var caixa_gente = criar("div");
  var ultima = "";
  var ultimos_filtros = "";
  var s, l;
  var desenhar_filtros = function () {
    var c = estado.config;
    var assinatura = JSON.stringify([amigos_ativos(), c.amigos_filtro_site, c.amigos_filtro_pessoa, c.amigos_com_meus]);
    if (assinatura == ultimos_filtros) return;
    ultimos_filtros = assinatura;
    caixa_filtros.replaceChildren();
    caixa_filtros.appendChild(linhas_de_filtros_amigos());
  };
  var desenhar_feed = function () {
    var c = estado.config;
    var feed = feed_dos_amigos({ filtrar: true, com_meus: c.amigos_com_meus, limite: c.amigos_no_feed });
    var dia = "";
    var i, rotulo, n, url;
    caixa_feed.replaceChildren();
    if (estado.amigos.carregando) caixa_feed.appendChild(criar("p", "msg", "Carregando amigos…"));
    if (feed.length == 0 && !estado.amigos.carregando) {
      if (amigos_ativos().length == 0 && !c.amigos_com_meus) caixa_feed.appendChild(criar("p", "msg", "Ninguém marcado ainda. Use \"Importar seguindo\" abaixo e marque quem entra no feed."));
      else caixa_feed.appendChild(criar("p", "msg", "Nada para mostrar com esses filtros."));
    }
    for (i = 0; i < feed.length; i++) {
      rotulo = rotulo_do_dia(feed[i].ts);
      if (rotulo != dia) {
        dia = rotulo;
        caixa_feed.appendChild(criar("h3", "dia", rotulo));
      }
      caixa_feed.appendChild(linha_de_amigo(feed[i]));
    }
    n = 0;
    for (url in estado.amigos.avisos) {
      if (n < 5) caixa_feed.appendChild(criar("p", "msg", "Aviso: " + estado.amigos.avisos[url]));
      n = n + 1;
    }
  };
  var desenhar_gente = function () {
    var assinatura = JSON.stringify([estado.amigos.lista, estado.amigos.importando, estado.amigos.msg]);
    var refazer = function () {
      ultima = "";
      desenhar_gente();
    };
    var i, j, p, lista, ordem, bloco, linha_importar;
    if (assinatura == ultima) return;
    ultima = assinatura;
    caixa_gente.replaceChildren();
    for (i = 0; i < lista_sites.length; i++) {
      p = lista_sites[i];
      lista = estado.amigos.lista[p];
      bloco = secao_sub(sites[p].nome, contar_ativos(p) + " de " + limite_por_site + " no feed · " + lista.length + " importados");
      linha_importar = linha("");
      if (estado.amigos.importando == p) {
        linha_importar.ctl.appendChild(criar("span", "msg", "Importando…"));
      } else {
        linha_importar.ctl.appendChild(botao("Importar seguindo", function () {
          importar_seguindo(this);
        }.bind(p)));
      }
      bloco.appendChild(linha_importar);
      if (estado.amigos.msg[p]) bloco.appendChild(criar("p", "msg", estado.amigos.msg[p]));
      ordem = [];
      for (j = 0; j < lista.length; j++) {
        if (lista[j].ativo) ordem.push(lista[j]);
      }
      for (j = 0; j < lista.length; j++) {
        if (!lista[j].ativo) ordem.push(lista[j]);
      }
      for (j = 0; j < ordem.length; j++) bloco.appendChild(linha_da_pessoa(p, ordem[j], refazer));
      caixa_gente.appendChild(bloco);
    }
  };
  ouvintes.push(desenhar_filtros);
  ouvintes.push(desenhar_feed);
  ouvintes.push(desenhar_gente);
  desenhar_filtros();
  desenhar_feed();
  desenhar_gente();

  s = secao("Feed dos amigos");
  s.appendChild(caixa_filtros);
  l = linha("");
  l.ctl.appendChild(botao("Atualizar feed", function () {
    carregar_feed_amigos(true);
  }));
  s.appendChild(l);
  s.appendChild(caixa_feed);
  painel.appendChild(s);
  s = secao("Quem entra no feed");
  s.appendChild(criar("p", "sub", "Lista de quem você segue em cada site (usa o perfil que você já informou). Marque as pessoas que entram no feed."));
  s.appendChild(caixa_gente);
  painel.appendChild(s);
}

/* titulo da janela: o nome da aba (o inicio mostra o nome do app) */
function titulo_da_janela (id) {
  if (id == "home") return "Centro de Mídia";
  if (sites[id]) return sites[id].nome;
  return nome_da_pagina(id);
}

/* no celular a lista de abas rola de lado: deixa a aba ativa no meio, para ela nao ficar cortada */
function centralizar_aba (id) {
  var lateral = pegar("lateral");
  var botoes = lateral.children;
  var i;
  if (lateral.scrollWidth <= lateral.clientWidth) return;
  for (i = 0; i < botoes.length; i++) {
    if (botoes[i].dataset.id == id) lateral.scrollLeft = botoes[i].offsetLeft - (lateral.clientWidth - botoes[i].offsetWidth) / 2;
  }
}

function ir_para_agora (id) {
  var painel = pegar("painel");
  var botoes = pegar("lateral").children;
  var i;
  estado.pagina = id;
  ouvintes = [];
  painel.replaceChildren();
  for (i = 0; i < paginas.length; i++) {
    if (botoes[i].dataset.id == id) botoes[i].classList.add("on");
    else botoes[i].classList.remove("on");
  }
  centralizar_aba(id);
  pegar("titulo").textContent = titulo_da_janela(id);
  if (id == "home") montar_inicio(painel);
  else if (id == "desejados") montar_desejados(painel);
  else if (id == "amigos") {
    iniciar_sessao_amigos();
    montar_amigos(painel);
  }
  else if (id == "config") montar_config(painel);
  else montar_site(painel, id);
  document.documentElement.setAttribute("data-pagina", id);
  painel.scrollTop = 0;
  atualizar_painel_config();
  ajustar_barra();
  if (id == "amigos") carregar_feed_amigos(false);
}

/* troca de pagina; no tema Cartaz usa a View Transitions API (fade + deslocamento) quando o navegador tem (no app nao: pesa no celular) */
function ir_para (id) {
  var transicao;
  if (estado.config && estado.config.tema == "cartaz" && document.startViewTransition && !document.documentElement.classList.contains("app")) {
    transicao = document.startViewTransition(function () {
      ir_para_agora(id);
    });
    transicao.ready.catch(function () {});
    transicao.finished.catch(function () {});
    return;
  }
  ir_para_agora(id);
}

/* botao Configurar: abre/fecha a janela de configuracoes da pagina atual */
function ir_para_config () {
  alternar_config();
}

/* botao voltar do celular: fecha a janela de configuracoes ou volta ao inicio; false se nao havia o que fechar */
function voltar_do_app () {
  if (estado.config_aberta) {
    alternar_config();
    return true;
  }
  if (estado.pagina != "home") {
    ir_para("home");
    return true;
  }
  return false;
}

/* ---------- moldura do app: menus, icones, rodape ---------- */

function alternar_log () {
  var antigo = pegar("caixa_log");
  var caixa_log, i;
  if (antigo) {
    antigo.remove();
    pegar("rodape_cap").textContent = "▸ Detalhes";
    return;
  }
  pegar("rodape_cap").textContent = "▾ Detalhes";
  caixa_log = criar("div", "log");
  caixa_log.id = "caixa_log";
  if (estado.log.length == 0) caixa_log.appendChild(criar("div", "", "Sem eventos ainda."));
  for (i = 0; i < estado.log.length; i++) caixa_log.appendChild(criar("div", "", estado.log[i]));
  pegar("rodape_cap").parentElement.appendChild(caixa_log);
}

function fechar_menu () {
  var aberto = document.querySelector(".dd");
  var marcados = document.querySelectorAll(".m.open");
  var i;
  if (aberto) aberto.remove();
  for (i = 0; i < marcados.length; i++) marcados[i].classList.remove("open");
  menu_aberto = "";
}

async function limpar_cache () {
  await gravar("cache2", {});
  await gravar("cache_amigos", {});
  estado.amigos.caches = {};
  atualizar_tudo();
}

/* devolve uma funcao que abre a pagina pedida (para os menus) */
function abrir_pagina (id) {
  return function () {
    ir_para(id);
  };
}

function montar_moldura () {
  var lateral = pegar("lateral");
  var icones_dir = pegar("icones");
  var barra = pegar("menubar");
  var menus = [
    ["File", [["Atualizar tudo", atualizar_tudo], ["Configurações", ir_para_config]]],
    ["Edit", [["Limpar cache", limpar_cache]]],
    ["View", [["Início", abrir_pagina("home")], ["Desejados", abrir_pagina("desejados")], ["Letterboxd", abrir_pagina("letterboxd")],
              ["Backloggd", abrir_pagina("backloggd")], ["AOTY", abrir_pagina("aoty")], ["Amigos", abrir_pagina("amigos")], ["Configurações", abrir_pagina("config")]]],
    ["Special", [["Detalhes", alternar_log]]]
  ];
  var extras = window.menu_extra || [];
  var atalhos = [["disco", "Atualizar", atualizar_tudo], ["pasta", "Config", ir_para_config], ["doc", "Detalhes", alternar_log]];
  var i, b, m, espaco;

  for (i = 0; i < extras.length; i++) menus[3][1].push(extras[i]);
  for (i = 0; i < paginas.length; i++) {
    b = criar("button", "", paginas[i][1]);
    b.dataset.id = paginas[i][0];
    b.onclick = function () {
      ir_para(this.dataset.id);
    };
    b.prepend(icone(paginas[i][0], 28));
    lateral.appendChild(b);
  }

  for (i = 0; i < atalhos.length; i++) {
    b = criar("button");
    b.onclick = atalhos[i][2];
    b.appendChild(icone(atalhos[i][0], 34));
    b.appendChild(criar("span", "lb", atalhos[i][1]));
    icones_dir.appendChild(b);
  }

  barra.appendChild(icone("home", 16));
  for (i = 0; i < menus.length; i++) {
    m = criar("span", "m", menus[i][0]);
    m.onclick = function (ev) {
      var nome = this.textContent;
      var j, dd, it;
      var itens_menu;
      ev.stopPropagation();
      fechar_menu();
      if (menu_aberto == nome) return;
      menu_aberto = nome;
      this.classList.add("open");
      for (j = 0; j < menus.length; j++) {
        if (menus[j][0] == nome) itens_menu = menus[j][1];
      }
      dd = criar("div", "dd");
      dd.style.left = this.offsetLeft + "px";
      for (j = 0; j < itens_menu.length; j++) {
        it = criar("div", "", itens_menu[j][0]);
        it.onclick = itens_menu[j][1];
        dd.appendChild(it);
      }
      barra.appendChild(dd);
    };
    barra.appendChild(m);
  }
  espaco = criar("span", "sp");
  barra.appendChild(espaco);
  document.addEventListener("click", fechar_menu);

  pegar("b_atualizar").onclick = atualizar_tudo;
  pegar("b_config").onclick = ir_para_config;
  pegar("rodape_cap").onclick = alternar_log;
  pegar("fechar_config").onclick = function () {
    estado.config_aberta = false;
    atualizar_painel_config();
  };
}

/* ---------- barra de rolagem pontilhada (funciona no firefox e no opera) ---------- */

function ajustar_barra () {
  var painel = pegar("painel");
  var trilho = pegar("trilho");
  var polegar = pegar("polegar");
  var visivel = painel.clientHeight;
  var total = painel.scrollHeight;
  var altura, livre;
  if (total <= visivel + 1) {
    polegar.style.display = "none";
    return;
  }
  polegar.style.display = "block";
  altura = Math.max(24, (visivel / total) * trilho.clientHeight);
  livre = total - visivel;
  polegar.style.height = altura + "px";
  polegar.style.top = (painel.scrollTop / livre) * (trilho.clientHeight - altura) + "px";
}

function montar_barra () {
  var painel = pegar("painel");
  var trilho = pegar("trilho");
  var polegar = pegar("polegar");
  painel.addEventListener("scroll", ajustar_barra);
  new ResizeObserver(ajustar_barra).observe(painel);
  new MutationObserver(ajustar_barra).observe(painel, { childList: true, subtree: true });
  pegar("seta_cima").onclick = function () {
    painel.scrollBy(0, -60);
  };
  pegar("seta_baixo").onclick = function () {
    painel.scrollBy(0, 60);
  };
  trilho.onmousedown = function (ev) {
    var dir = 1;
    if (ev.target == polegar) return;
    if (ev.offsetY < polegar.offsetTop) dir = -1;
    painel.scrollBy(0, dir * painel.clientHeight * 0.9);
  };
  polegar.onmousedown = function (ev) {
    var y0 = ev.clientY;
    var s0 = painel.scrollTop;
    var mover = function (m) {
      var livre = trilho.clientHeight - polegar.offsetHeight;
      if (livre < 1) livre = 1;
      painel.scrollTop = s0 + ((m.clientY - y0) / livre) * (painel.scrollHeight - painel.clientHeight);
    };
    var soltar = function () {
      document.removeEventListener("mousemove", mover);
      document.removeEventListener("mouseup", soltar);
    };
    ev.preventDefault();
    document.addEventListener("mousemove", mover);
    document.addEventListener("mouseup", soltar);
  };
}

/* ---------- inicio ---------- */

api.storage.onChanged.addListener(function (mudou) {
  if (mudou.perfis) atualizar_tudo(true);
});

async function iniciar () {
  await limpar_skoob_antigo();
  await carregar_config();
  await carregar_lista_amigos();
  await carregar_cache_amigos();
  aplicar_config();
  montar_moldura();
  montar_barra();
  ir_para("home");
  atualizar_tudo();
}
iniciar();
