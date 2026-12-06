/* centro de midia - ponte do app (capacitor)
 * carrega antes do sync.js. a extensao guarda tudo em browser.storage; no app o mesmo codigo usa este
 * "browser" de mentira, que guarda no Preferences do capacitor (ou no localStorage, se nao houver plugin). */

(function () {
  var prefixo = "hub:";
  var ouvintes = [];
  var pref = null;
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences) {
    pref = window.Capacitor.Plugins.Preferences;
  }

  async function ler (chave) {
    var texto, r;
    if (pref) {
      r = await pref.get({ key: prefixo + chave });
      texto = r.value;
    } else {
      texto = localStorage.getItem(prefixo + chave);
    }
    if (texto === null || texto === undefined) return undefined;
    try {
      return JSON.parse(texto);
    } catch (erro) {
      return undefined;
    }
  }

  async function guardar (chave, valor) {
    var texto = JSON.stringify(valor);
    if (pref) await pref.set({ key: prefixo + chave, value: texto });
    else localStorage.setItem(prefixo + chave, texto);
  }

  window.browser = {
    storage: {
      local: {
        get: async function (chave) {
          var obj = {};
          var valor = await ler(chave);
          if (valor !== undefined) obj[chave] = valor;
          return obj;
        },
        set: async function (obj) {
          var mudou = {};
          var chave, i;
          for (chave in obj) {
            mudou[chave] = { oldValue: await ler(chave), newValue: obj[chave] };
            await guardar(chave, obj[chave]);
          }
          for (i = 0; i < ouvintes.length; i++) ouvintes[i](mudou, "local");
        }
      },
      onChanged: {
        addListener: function (funcao) {
          ouvintes.push(funcao);
        }
      }
    }
  };

  /* o cloudflare do backloggd e do album of the year pede uma verificacao de navegador. abrir o site na propria janela do
   * app guarda o cookie de verificacao, que as leituras do hub passam a usar. o botao voltar do celular volta para o hub. */
  window.menu_extra = [
    ["Verificar Backloggd", function () {
      location.href = "https://backloggd.com/";
    }],
    ["Verificar AOTY", function () {
      location.href = "https://www.albumoftheyear.org/";
    }]
  ];

  /* botao voltar: fecha a janela de configuracoes, volta ao inicio e, no inicio, sai do app */
  document.addEventListener("DOMContentLoaded", function () {
    var app = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (!app) return;
    app.addListener("backButton", function (info) {
      if (typeof voltar_do_app == "function" && voltar_do_app()) return;
      if (info && info.canGoBack) history.back();
      else app.exitApp();
    });
  });
})();
