/* media hub - dados salvos
 * unico lugar que le e grava o que fica salvo (config, perfis, cache2, amigos e cache_amigos).
 * tudo fica so no navegador, sem servidor. este arquivo carrega antes do hub.js e do ui.js. */

var api;
if (typeof browser !== "undefined") {
  api = browser;
} else {
  api = chrome;
}

/* le um valor guardado no navegador; se nao existir devolve o padrao */
async function ler_salvo (chave, padrao) {
  var obj;
  obj = await api.storage.local.get(chave);
  if (obj[chave] === undefined) return padrao;
  return obj[chave];
}

/* guarda um valor no navegador */
function gravar (chave, valor) {
  var obj = {};
  obj[chave] = valor;
  return api.storage.local.set(obj);
}

/* versao 0.8: tira o skoob e o que era so dele (ordem e filtro da estante) do que ficou guardado */
async function limpar_skoob_antigo () {
  var perfis = await ler_salvo("perfis", {});
  var caches = await ler_salvo("cache2", {});
  var config = await ler_salvo("config", {});
  var mudou_config = false;
  if (perfis.skoob !== undefined) {
    delete perfis.skoob;
    await gravar("perfis", perfis);
  }
  if (caches.skoob !== undefined || caches.skoob_desejos !== undefined) {
    delete caches.skoob;
    delete caches.skoob_desejos;
    await gravar("cache2", caches);
  }
  if (config.sites && config.sites.skoob !== undefined) {
    delete config.sites.skoob;
    mudou_config = true;
  }
  if (config.ordem !== undefined || config.filtro !== undefined) {
    delete config.ordem;
    delete config.filtro;
    mudou_config = true;
  }
  if (mudou_config) await gravar("config", config);
}
