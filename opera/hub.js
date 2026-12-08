/* media hub - camada de dados
 * le os dados dos sites (letterboxd, backloggd, aoty) a partir do link do perfil.
 * guardar e ler o que fica salvo e coisa do sync.js (carregado antes deste arquivo).
 * feito para firefox e opera. */

var lista_sites = ["letterboxd", "backloggd", "aoty"];
var sites = {
  letterboxd: { nome: "Letterboxd", tipo: "Filme", padrao: /^\/film\/[^/]+\/?$/ },
  backloggd: { nome: "Backloggd", tipo: "Jogo", padrao: /^\/games\/[^/]+\/?$/ },
  aoty: { nome: "Album of the Year", tipo: "Álbum", padrao: /^\/album\/\d+-[^/]+\.php$/ }
};

/* cria um elemento html com classe e texto (opcionais) */
function criar (tag, classe, texto) {
  var e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

/* baixa uma pagina publica. os cookies do navegador seguem junto porque backloggd e
 * album of the year passam por verificacao (cloudflare) que depende deles; nenhum login e exigido */
async function pegar_texto (url) {
  var resp;
  /* no app, algumas paginas sao lidas por um WebView de verdade (o app define window.leitor_do_app) */
  if (window.leitor_do_app && window.leitor_do_app.serve(url)) return window.leitor_do_app.ler(url);
  resp = await fetch(url, { credentials: "include" });
  if (!resp.ok) throw new Error("erro " + resp.status);
  return resp.text();
}

async function pegar_doc (url) {
  var texto = await pegar_texto(url);
  return new DOMParser().parseFromString(texto, "text/html");
}

/* transforma o final de um caminho em titulo: /games/elden-ring/ -> Elden Ring */
function titulo_do_slug (caminho) {
  var partes = caminho.split("/");
  var ultima = "";
  var i;
  for (i = 0; i < partes.length; i++) {
    if (partes[i] != "") ultima = partes[i];
  }
  ultima = ultima.replace(/-\d+$/, "").replace(/-/g, " ");
  return ultima.charAt(0).toUpperCase() + ultima.slice(1);
}

function caminho_do_link (a, base) {
  try {
    return new URL(a.getAttribute("href"), base).pathname;
  } catch (e) {
    return "";
  }
}

function url_do_srcset (srcset, base) {
  var partes = srcset.split(",");
  var melhor = "";
  var maior = -1;
  var i, dados, url, descritor, tamanho;
  for (i = 0; i < partes.length; i++) {
    dados = partes[i].trim().split(/\s+/);
    url = dados[0];
    if (!url || url.indexOf("data:") == 0 || url.indexOf("empty") >= 0 || !/\.(jpe?g|png|webp|avif|gif)(\?|$)|image|cover|poster|upload|album/i.test(url)) continue;
    descritor = dados[1] || "";
    tamanho = parseFloat(descritor);
    if (isNaN(tamanho)) tamanho = 0;
    if (tamanho >= maior) {
      melhor = url;
      maior = tamanho;
    }
  }
  if (melhor == "") return "";
  return new URL(melhor, base).href;
}

/* procura a imagem de maior resolucao em srcset e usa os atributos lazy como fallback */
function url_da_imagem (img, base) {
  var ordem = ["data-original", "data-srcset", "srcset", "data-src", "data-lazy-src", "src"];
  var nomes = [];
  var i, j, partes, valor, valores;
  if (!img) return "";
  for (i = 0; i < ordem.length; i++) nomes.push(ordem[i]);
  for (i = 0; i < img.attributes.length; i++) {
    if (img.attributes[i].name.indexOf("data-") == 0 && nomes.indexOf(img.attributes[i].name) < 0) nomes.splice(5, 0, img.attributes[i].name);
  }
  for (i = 0; i < nomes.length; i++) {
    valores = img.getAttribute(nomes[i]);
    if (!valores) continue;
    if (/srcset$/i.test(nomes[i])) {
      valor = url_do_srcset(valores, base);
      if (valor != "") return valor;
      continue;
    }
    partes = valores.split(",");
    for (j = 0; j < partes.length; j++) {
      valor = partes[j].trim().split(/\s+/)[0];
      if (valor != "" && valor.indexOf("data:") != 0 && valor.indexOf("empty") < 0 && /\.(jpe?g|png|webp|avif|gif)(\?|$)|image|cover|poster|upload|album/i.test(valor)) {
        return new URL(valor, base).href;
      }
    }
  }
  return "";
}

function url_da_imagem_html (html, base) {
  var doc = new DOMParser().parseFromString(html, "text/html");
  return url_da_imagem(doc.querySelector("img"), base);
}

/* acha a capa do item: dentro do link ou no bloco que so tem esse item */
function capa_do_item (a, base, padrao) {
  var capa = url_da_imagem(a.querySelector("img"), base);
  var el, links, caminho, vistos, qtd, i, j;
  if (capa != "") return capa;
  el = a.parentElement;
  for (i = 0; i < 4 && el; i++) {
    links = el.querySelectorAll("a[href]");
    vistos = {};
    qtd = 0;
    for (j = 0; j < links.length; j++) {
      caminho = caminho_do_link(links[j], base);
      if (padrao.test(caminho) && !vistos[caminho]) {
        vistos[caminho] = true;
        qtd = qtd + 1;
      }
    }
    if (qtd > 1) break;
    capa = url_da_imagem(el.querySelector("img"), base);
    if (capa != "") return capa;
    el = el.parentElement;
  }
  return "";
}

/* monta a lista de itens (titulo, url, capa) a partir dos links da pagina */
function extrair_itens (doc, base, padrao, ancoras) {
  var itens = [];
  var vistos = {};
  var i, a, caminho, texto, img, alt, titulo, pos;
  if (!ancoras) ancoras = doc.querySelectorAll("a[href]");
  for (i = 0; i < ancoras.length; i++) {
    a = ancoras[i];
    caminho = caminho_do_link(a, base);
    if (caminho == "" || !padrao.test(caminho)) continue;
    texto = a.textContent.trim();
    img = a.querySelector("img");
    alt = "";
    if (img) alt = (img.getAttribute("alt") || "").replace(/^(Poster for|Pôster de|Capa de)\s+/i, "").trim();
    titulo = texto;
    if (titulo == "") titulo = alt;
    if (titulo == "" && a.closest("[data-film-name]")) titulo = a.closest("[data-film-name]").getAttribute("data-film-name");
    if (titulo == "") titulo = titulo_do_slug(caminho);
    pos = vistos[caminho];
    if (pos === undefined) {
      vistos[caminho] = itens.length;
      itens.push({ titulo: titulo, url: new URL(a.getAttribute("href"), base).href, capa: capa_do_item(a, base, padrao) });
    } else {
      if (texto != "" && itens[pos].titulo == titulo_do_slug(caminho)) itens[pos].titulo = texto;
      if (itens[pos].capa == "") itens[pos].capa = capa_do_item(a, base, padrao);
    }
  }
  return itens;
}

/* um elemento e "titulo de secao" se nao tem links e o texto bate com re */
function e_titulo (e, re) {
  if (e.querySelector("a[href]")) return false;
  return re.test(e.textContent.trim());
}

/* itens de UMA secao da pagina, do titulo ate o proximo titulo */
function extrair_secao (doc, base, padrao, re_inicio, re_fim) {
  var todos = doc.body.querySelectorAll("*");
  var inicio = -1;
  var ancoras = [];
  var i, e;
  for (i = 0; i < todos.length; i++) {
    if (e_titulo(todos[i], re_inicio)) {
      inicio = i;
      break;
    }
  }
  if (inicio < 0) return null;
  for (i = inicio + 1; i < todos.length; i++) {
    e = todos[i];
    if (todos[inicio].contains(e)) continue;
    if (e_titulo(e, re_fim)) break;
    if (e.tagName == "A" && padrao.test(caminho_do_link(e, base))) ancoras.push(e);
  }
  return extrair_itens(doc, base, padrao, ancoras);
}

function texto_da_tag (item, tag) {
  var e = item.getElementsByTagName(tag)[0];
  if (!e) return "";
  return e.textContent;
}

/* data da entrada do rss do letterboxd em dd/mm/aaaa: usa o dia assistido; se nao tiver, o dia da publicacao */
function data_do_rss (item) {
  var assistido = texto_da_tag(item, "letterboxd:watchedDate");
  var publicado = texto_da_tag(item, "pubDate");
  var casa = assistido.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  var d;
  if (casa) return casa[3] + "/" + casa[2] + "/" + casa[1];
  d = new Date(publicado);
  if (isNaN(d.getTime())) return "";
  return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
}

/* letterboxd: le o rss publico do perfil (diario com notas e posteres) */
async function ler_letterboxd (perfil) {
  var usuario = new URL(perfil).pathname.split("/")[1];
  var texto = await pegar_texto("https://letterboxd.com/" + usuario + "/rss/");
  var xml = new DOMParser().parseFromString(texto, "text/xml");
  var linhas = xml.getElementsByTagName("item");
  var itens = [];
  var soma = 0;
  var qtd = 0;
  var i, nome, ano, nota, desc, capa, media, data;
  for (i = 0; i < linhas.length; i++) {
    nome = texto_da_tag(linhas[i], "letterboxd:filmTitle");
    if (nome == "") continue;
    ano = texto_da_tag(linhas[i], "letterboxd:filmYear");
    if (ano != "") nome = nome + " (" + ano + ")";
    nota = texto_da_tag(linhas[i], "letterboxd:memberRating");
    if (nota != "") {
      nota = Number(nota);
      soma = soma + nota;
      qtd = qtd + 1;
    } else {
      nota = 0;
    }
    capa = "";
    desc = texto_da_tag(linhas[i], "description");
    capa = url_da_imagem_html(desc, "https://letterboxd.com/" + usuario + "/rss/");
    data = data_do_rss(linhas[i]);
    itens.push({ titulo: nome, url: texto_da_tag(linhas[i], "link"), capa: capa, nota: nota, data: data });
  }
  media = "-";
  if (qtd > 0) media = (soma / qtd).toFixed(2);
  return { itens: itens, resumo: itens.length + " entradas recentes · média " + media };
}

var meses_ingles = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* maior bloco que ainda tem so um jogo = o cartao da entrada do diario */
function cartao_do_item (a, base, padrao) {
  var melhor = a;
  var el = a.parentElement;
  var i, j, links, vistos, qtd, caminho;
  for (i = 0; i < 5 && el; i++) {
    links = el.querySelectorAll("a[href]");
    vistos = {};
    qtd = 0;
    for (j = 0; j < links.length; j++) {
      caminho = caminho_do_link(links[j], base);
      if (padrao.test(caminho) && !vistos[caminho]) {
        vistos[caminho] = true;
        qtd = qtd + 1;
      }
    }
    if (qtd > 1) break;
    melhor = el;
    el = el.parentElement;
  }
  return melhor;
}

/* nota em estrelas (0.5 a 5) a partir da largura das estrelas preenchidas */
function nota_do_cartao (cartao) {
  var els = cartao.querySelectorAll('[style*="width"]');
  var i, casa, pct, classes;
  for (i = 0; i < els.length; i++) {
    casa = els[i].getAttribute("style").match(/width:\s*([\d.]+)%/);
    classes = els[i].className + " ";
    if (els[i].parentElement) classes = classes + els[i].parentElement.className;
    if (casa && /star/i.test(classes)) {
      pct = Number(casa[1]);
      if (pct > 0 && pct <= 100) return Math.round(pct / 10) / 2;
    }
  }
  return 0;
}

function situacao_do_cartao (texto) {
  if (/Started\s*\/\s*Finished/i.test(texto)) return "iniciado e finalizado";
  if (/Finished/i.test(texto)) return "finalizado";
  if (/Started/i.test(texto)) return "iniciado";
  return "";
}

/* backloggd: diario de atividade (/journal/activity/), uma entrada por jogo, da mais recente para a mais antiga */
async function ler_backloggd (perfil) {
  var url = perfil.replace(/\/+$/, "") + "/journal/activity/";
  var doc = await pegar_doc(url);
  var todos = doc.body.querySelectorAll("*");
  var padrao = sites.backloggd.padrao;
  var itens = [];
  var vistos = {};
  var mes = "", ano = "", dia = "";
  var i, e, texto, casa, caminho, pos, titulo, img, cartao, quando, n;
  for (i = 0; i < todos.length; i++) {
    e = todos[i];
    if (e.tagName == "A") {
      caminho = caminho_do_link(e, url);
      if (caminho == "" || !padrao.test(caminho)) continue;
      texto = e.textContent.trim();
      titulo = texto;
      img = e.querySelector("img");
      if (titulo == "" && img) titulo = (img.getAttribute("alt") || "").trim();
      if (titulo == "") titulo = titulo_do_slug(caminho);
      pos = vistos[caminho];
      if (pos !== undefined) {
        if (texto != "" && itens[pos].titulo == titulo_do_slug(caminho)) itens[pos].titulo = texto;
        if (itens[pos].capa == "") itens[pos].capa = capa_do_item(e, url, padrao);
        continue;
      }
      cartao = cartao_do_item(e, url, padrao);
      quando = "";
      if (dia != "" && mes != "") quando = dia + "/" + mes + "/" + ano;
      vistos[caminho] = itens.length;
      itens.push({ titulo: titulo, url: new URL(e.getAttribute("href"), url).href, capa: capa_do_item(e, url, padrao),
                   data: quando, situacao: situacao_do_cartao(cartao.textContent), nota: nota_do_cartao(cartao) });
      continue;
    }
    if (e.children.length == 0) {
      texto = e.textContent.trim();
      casa = texto.match(/^(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})$/);
      if (casa) {
        n = meses_ingles.indexOf(casa[1]) + 1;
        mes = String(n);
        if (mes.length == 1) mes = "0" + mes;
        ano = casa[2];
        dia = "";
      } else if (/^\d{1,2}$/.test(texto)) {
        dia = texto;
        if (dia.length == 1) dia = "0" + dia;
      }
    }
  }
  if (itens.length == 0) throw new Error("nenhuma sessão encontrada no diário (o diário precisa ser público)");
  return { itens: itens.slice(0, 60), resumo: itens.length + " sessões recentes" };
}

/* ---------- links dos perfis ---------- */

/* aceita qualquer link do site (perfil, watchlist, ratings...) e devolve o link do perfil; "" se nao servir */
function normalizar_perfil (plataforma, link) {
  var casa;
  if (plataforma == "letterboxd") {
    casa = link.match(/letterboxd\.com\/([^/?#]+)/i);
    if (casa) return "https://letterboxd.com/" + casa[1] + "/";
  }
  if (plataforma == "backloggd") {
    casa = link.match(/backloggd\.com\/u\/([^/?#]+)/i);
    if (casa) return "https://backloggd.com/u/" + casa[1] + "/";
  }
  if (plataforma == "aoty") {
    casa = link.match(/albumoftheyear\.org\/user\/([^/?#]+)/i);
    if (casa) return "https://www.albumoftheyear.org/user/" + casa[1] + "/";
  }
  return "";
}

/* dd/mm/aaaa vira um numero (milissegundos) para ordenar; 0 se nao tiver data */
function ts_da_data (texto) {
  var casa;
  if (!texto) return 0;
  casa = texto.match(/^(\d{1,2})\/(\d{2})\/(\d{4})$/);
  if (!casa) return 0;
  return new Date(Number(casa[3]), Number(casa[2]) - 1, Number(casa[1])).getTime();
}

/* ---------- seguindo: quem a pessoa segue em cada site (paginas publicas) ---------- */

var paginas_max_seguindo = 8;
var caminhos_de_perfil = { letterboxd: /^\/[^/]+\/$/, backloggd: /^\/u\/[^/]+\/?$/, aoty: /^\/user\/[^/]+\/?$/ };

/* foto da pessoa na lista (ou "" se nao achar) */
function avatar_da_ancora (plataforma, a, url) {
  var raiz = a;
  var img, src;
  if (plataforma == "letterboxd") raiz = a.closest(".person-summary") || a;
  if (plataforma == "aoty") raiz = a.closest(".listRow, #userListRow") || a;
  img = raiz.querySelector("img");
  if (!img) return "";
  src = img.getAttribute("src") || img.getAttribute("data-src") || "";
  if (src == "" || src.indexOf("data:") == 0) return "";
  try {
    return new URL(src, url).href;
  } catch (erro) {
    return "";
  }
}

/* pessoas listadas em uma pagina de "seguindo": [{nome, url, avatar}] */
function pessoas_da_pagina (plataforma, doc, url) {
  var gente = [];
  var vistos = {};
  var ancoras, i, a, caminho, link, nome, pos;
  if (plataforma == "letterboxd") ancoras = doc.querySelectorAll(".person-summary a.name");
  else if (plataforma == "aoty") ancoras = doc.querySelectorAll(".listRow.users a[title], #userListRow a[title]");
  else ancoras = doc.querySelectorAll("a[href]");
  for (i = 0; i < ancoras.length; i++) {
    a = ancoras[i];
    caminho = caminho_do_link(a, url);
    if (!caminhos_de_perfil[plataforma].test(caminho)) continue;
    link = normalizar_perfil(plataforma, new URL(a.getAttribute("href"), url).href);
    if (link == "") continue;
    nome = a.textContent.trim();
    if (plataforma == "aoty" && a.getAttribute("title")) nome = a.getAttribute("title").trim();
    if (nome == "") nome = caminho.replace(/\/+$/, "").split("/").pop();
    pos = vistos[link];
    if (pos !== undefined) {
      if (gente[pos].nome == caminho.replace(/\/+$/, "").split("/").pop() && nome != "") gente[pos].nome = nome;
      if (gente[pos].avatar == "") gente[pos].avatar = avatar_da_ancora(plataforma, a, url);
      continue;
    }
    vistos[link] = gente.length;
    gente.push({ nome: nome, url: link, avatar: avatar_da_ancora(plataforma, a, url) });
  }
  return gente;
}

/* links das proximas paginas da lista */
function paginas_seguintes (plataforma, doc, url) {
  var proximas = [];
  var achados, i, href;
  if (plataforma == "aoty") achados = doc.querySelectorAll(".pageSelectRow a[href]");
  else achados = doc.querySelectorAll(".pagination a.next, a[rel=\"next\"]");
  for (i = 0; i < achados.length; i++) {
    href = achados[i].getAttribute("href");
    if (!href || href == "#") continue;
    proximas.push(new URL(href, url).href);
  }
  return proximas;
}

/* baixa a pagina de "seguindo" do perfil e as seguintes (ate paginas_max_seguindo); devolve [{nome, url}] */
async function ler_seguindo (plataforma, perfil) {
  var base = perfil.replace(/\/+$/, "") + "/following/";
  var fila = [base];
  var visitadas = {};
  var n_visitadas = 0;
  var vistos = {};
  var gente = [];
  var dono = normalizar_perfil(plataforma, perfil);
  var url, doc, achados, proximas, i;
  while (fila.length > 0 && n_visitadas < paginas_max_seguindo) {
    url = fila.shift();
    if (visitadas[url]) continue;
    visitadas[url] = true;
    n_visitadas = n_visitadas + 1;
    doc = await pegar_doc(url);
    achados = pessoas_da_pagina(plataforma, doc, url);
    for (i = 0; i < achados.length; i++) {
      if (achados[i].url == dono || vistos[achados[i].url]) continue;
      vistos[achados[i].url] = true;
      gente.push(achados[i]);
    }
    proximas = paginas_seguintes(plataforma, doc, url);
    for (i = 0; i < proximas.length; i++) {
      if (!visitadas[proximas[i]]) fila.push(proximas[i]);
    }
  }
  if (gente.length == 0) throw new Error("ninguém encontrado em " + base + " (a lista precisa ser pública)");
  return gente;
}

/* ---------- album of the year: ultimas notas (/ratings/) ---------- */

var meses_curtos = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

async function ler_aoty (perfil) {
  var url = perfil.replace(/\/+$/, "") + "/ratings/";
  var doc = await pegar_doc(url);
  var padrao = sites.aoty.padrao;
  var ancoras = doc.querySelectorAll("a[href]");
  var itens = [];
  var vistos = {};
  var i, j, a, caminho, img, alt, texto, titulo, pos, cartao, folhas, folha, casa, nota, data, n, mes;
  for (i = 0; i < ancoras.length; i++) {
    a = ancoras[i];
    caminho = caminho_do_link(a, url);
    if (caminho == "" || !padrao.test(caminho)) continue;
    img = a.querySelector("img");
    alt = "";
    if (img) alt = (img.getAttribute("alt") || "").trim();
    texto = a.textContent.trim();
    titulo = titulo_do_slug(caminho);
    if (alt.indexOf(" - ") > 0) titulo = alt;
    else if (texto != "") titulo = texto;
    pos = vistos[caminho];
    if (pos !== undefined) {
      if (itens[pos].capa == "") itens[pos].capa = capa_do_item(a, url, padrao);
      if (alt.indexOf(" - ") > 0) itens[pos].titulo = alt;
      continue;
    }
    /* o cartao do album tem o ano, a nota (0-100) e a data como textos soltos */
    cartao = cartao_do_item(a, url, padrao);
    folhas = cartao.querySelectorAll("*");
    nota = 0;
    data = "";
    for (j = 0; j < folhas.length; j++) {
      if (folhas[j].children.length != 0) continue;
      folha = folhas[j].textContent.trim();
      if (nota == 0 && /^\d{1,3}$/.test(folha) && Number(folha) <= 100) nota = Number(folha);
      casa = folha.match(/^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/);
      if (casa && data == "") {
        n = meses_curtos.indexOf(casa[1]) + 1;
        mes = String(n);
        if (mes.length == 1) mes = "0" + mes;
        data = casa[2] + "/" + mes + "/" + casa[3];
        if (casa[2].length == 1) data = "0" + data;
      }
    }
    vistos[caminho] = itens.length;
    itens.push({ titulo: titulo, url: new URL(a.getAttribute("href"), url).href, capa: capa_do_item(a, url, padrao), data: data, nota: nota, escala: 100 });
  }
  if (itens.length == 0) throw new Error("nenhum álbum encontrado (se o site pediu verificação, abra-o e tente de novo)");
  return { itens: itens.slice(0, 60), resumo: itens.length + " álbuns avaliados recentemente" };
}

/* ---------- desejados ---------- */

/* poster de um filme a partir de um fragmento html (usado quando a pagina so traz blocos vazios) */
async function capa_do_fragmento (url) {
  var texto, capa;
  try {
    texto = await pegar_texto(url);
    capa = url_da_imagem_html(texto, url);
    if (capa != "") return capa;
  } catch (e) {
    return "";
  }
  return "";
}

/* a pagina nova do letterboxd monta os posteres com blocos que tem data-item-slug / data-film-slug */
async function ler_blocos_de_filmes (doc, base) {
  var els = doc.querySelectorAll("[data-item-slug], [data-film-slug]");
  var itens = [];
  var vistos = {};
  var pedidos = [];
  var i, e, slug, nome, link, fragmento;
  for (i = 0; i < els.length; i++) {
    e = els[i];
    slug = e.getAttribute("data-item-slug") || e.getAttribute("data-film-slug");
    if (!slug || vistos[slug]) continue;
    vistos[slug] = true;
    nome = e.getAttribute("data-item-name") || e.getAttribute("data-film-name") || titulo_do_slug("/" + slug + "/");
    link = e.getAttribute("data-item-link") || e.getAttribute("data-target-link") || "/film/" + slug + "/";
    itens.push({ titulo: nome, url: new URL(link, base).href, capa: url_da_imagem(e.querySelector("img"), base) });
    fragmento = e.getAttribute("data-poster-url");
    if (itens[itens.length - 1].capa == "" && fragmento && pedidos.length < 30) pedidos.push([itens.length - 1, new URL(fragmento, base).href]);
  }
  await Promise.all(pedidos.map(async function (p) {
    itens[p[0]].capa = await capa_do_fragmento(p[1]);
  }));
  return itens;
}

/* letterboxd: watchlist. 1) rss (titulo, link e poster de uma vez) 2) pagina com links 3) blocos de dados */
async function ler_watchlist (perfil) {
  var url = perfil.replace(/\/+$/, "") + "/watchlist/";
  var itens = [];
  var doc, texto, xml, linhas, i, nome, ano, desc, capa;
  try {
    texto = await pegar_texto(url + "rss/");
    xml = new DOMParser().parseFromString(texto, "text/xml");
    linhas = xml.getElementsByTagName("item");
    for (i = 0; i < linhas.length; i++) {
      nome = texto_da_tag(linhas[i], "letterboxd:filmTitle");
      if (nome == "") continue;
      ano = texto_da_tag(linhas[i], "letterboxd:filmYear");
      if (ano != "") nome = nome + " (" + ano + ")";
      capa = "";
      desc = texto_da_tag(linhas[i], "description");
      capa = url_da_imagem_html(desc, url);
      itens.push({ titulo: nome, url: texto_da_tag(linhas[i], "link"), capa: capa });
    }
  } catch (erro) {
    itens = [];
  }
  if (itens.length == 0) {
    doc = await pegar_doc(url);
    itens = extrair_itens(doc, url, sites.letterboxd.padrao);
    if (itens.length == 0) itens = await ler_blocos_de_filmes(doc, url);
  }
  if (itens.length == 0) throw new Error("watchlist vazia ou privada (confira se ela é pública)");
  return { itens: itens.slice(0, 60), resumo: itens.length + " filmes na watchlist" };
}

/* backloggd: wishlist (/games/wishlist/); so cartoes com capa (ignora links do menu) */
async function ler_wishlist (perfil) {
  var url = perfil.replace(/\/+$/, "") + "/games/wishlist/";
  var doc = await pegar_doc(url);
  var todos = extrair_itens(doc, url, sites.backloggd.padrao);
  var itens = [];
  var i;
  for (i = 0; i < todos.length; i++) {
    if (todos[i].capa != "") itens.push(todos[i]);
  }
  if (itens.length == 0) itens = todos;
  if (itens.length == 0) throw new Error("wishlist vazia ou privada");
  return { itens: itens.slice(0, 60), resumo: itens.length + " jogos na wishlist" };
}

/* fontes de dados: cada uma tem um site (plataforma) e uma funcao de leitura.
 * todas leem so paginas publicas, a partir do link do perfil (sem login). */
var fontes = {
  letterboxd: { plataforma: "letterboxd", ler: ler_letterboxd },
  backloggd: { plataforma: "backloggd", ler: ler_backloggd },
  aoty: { plataforma: "aoty", ler: ler_aoty },
  letterboxd_desejos: { plataforma: "letterboxd", ler: ler_watchlist },
  backloggd_desejos: { plataforma: "backloggd", ler: ler_wishlist }
};
var lista_fontes = ["letterboxd", "backloggd", "aoty", "letterboxd_desejos", "backloggd_desejos"];

/* ---------- capas: se a imagem da lista falha ou nao existe, busca em outro lugar ---------- */

/* 1) imagem oficial da pagina do item (og:image) */
async function capa_og (url) {
  var texto, casa;
  if (!url) return "";
  texto = await pegar_texto(url);
  /* letterboxd: o poster fica no json-ld da pagina (o og:image costuma ser o fundo largo) */
  if (url.indexOf("letterboxd.com") >= 0) {
    casa = texto.match(/"image"\s*:\s*"(https?:[^"]+)"/);
    if (casa) return casa[1];
  }
  casa = texto.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
  if (!casa) casa = texto.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  if (casa) return casa[1];
  return "";
}

/* 2) itunes (so a imagem do album) */
async function capa_itunes (termo) {
  var j = JSON.parse(await pegar_texto("https://itunes.apple.com/search?media=music&entity=album&limit=1&term=" + encodeURIComponent(termo)));
  if (j.results && j.results.length > 0 && j.results[0].artworkUrl100) return j.results[0].artworkUrl100.replace("100x100bb", "400x400bb");
  return "";
}

/* 3) deezer (so a imagem do album) */
async function capa_deezer (termo) {
  var j = JSON.parse(await pegar_texto("https://api.deezer.com/search/album?limit=1&q=" + encodeURIComponent(termo)));
  if (j.data && j.data.length > 0) return j.data[0].cover_big;
  return "";
}

/* quantos jeitos existem para cada site: album of the year tem 3, os outros so a pagina do item */
function niveis_de_capa (plataforma) {
  if (plataforma == "aoty") return 3;
  return 1;
}

async function resolver_capa (item, plataforma, nivel) {
  var termo = item.titulo.replace(" - ", " ");
  if (nivel == 0) return capa_og(item.url);
  if (plataforma == "aoty" && nivel == 1) return capa_itunes(termo);
  if (plataforma == "aoty" && nivel == 2) return capa_deezer(termo);
  return "";
}
