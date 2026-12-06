/* media hub - script das paginas (letterboxd, backloggd e album of the year)
 * descobre o perfil de quem esta logado, so como comodidade:
 * o hub funciona apenas com o link publico do perfil, sem login */

var api = chrome;
if (typeof browser !== "undefined") {
  api = browser;
}

var site = "letterboxd";
if (location.host.indexOf("backloggd") >= 0) site = "backloggd";
else if (location.host.indexOf("albumoftheyear") >= 0) site = "aoty";

async function ler_salvo (chave, padrao) {
  var obj = await api.storage.local.get(chave);
  if (obj[chave] === undefined) return padrao;
  return obj[chave];
}

function eh_link_de_perfil (a) {
  if (site == "letterboxd") return /^(profile|perfil)$/i.test(a.textContent.trim()) && /^\/[^/]+\/$/.test(a.pathname);
  if (site == "backloggd") return /^\/u\/[^/]+\/?$/.test(a.pathname);
  if (site == "aoty") return /^\/user\/[^/]+\/?$/.test(a.pathname);
  return false;
}

/* procura no menu o link do proprio perfil e guarda */
async function descobrir_perfil () {
  var areas = document.querySelectorAll("header, nav, #header, .navbar, [class*=nav]");
  var i, j, links, limpo, perfis;
  for (i = 0; i < areas.length; i++) {
    links = areas[i].querySelectorAll("a[href]");
    for (j = 0; j < links.length; j++) {
      if (!eh_link_de_perfil(links[j])) continue;
      limpo = links[j].origin + links[j].pathname;
      if (limpo.slice(-1) != "/") limpo = limpo + "/";
      perfis = await ler_salvo("perfis", {});
      if (perfis[site] != limpo) {
        perfis[site] = limpo;
        await api.storage.local.set({ perfis: perfis });
      }
      return;
    }
  }
}
descobrir_perfil();
setTimeout(descobrir_perfil, 2500);
