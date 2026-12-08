/* centro de midia - ponte do app (capacitor)
 * carrega antes do sync.js. a extensao guarda tudo em browser.storage; no app o mesmo codigo usa este
 * "browser" de mentira, que guarda no Preferences do capacitor (ou no localStorage, se nao houver plugin). */

(function () {
  var prefixo = "hub:";
  var ouvintes = [];
  var pref = null;
  var fila_oculta = Promise.resolve();
  var cap = window.Capacitor;
  if (cap && cap.Plugins && cap.Plugins.Preferences) pref = cap.Plugins.Preferences;
  document.documentElement.classList.add("app");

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

  function plugin_nativo () {
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PaginaOculta) return window.Capacitor.Plugins.PaginaOculta;
    return null;
  }

  /* o backloggd e o album of the year ficam atras do cloudflare: so um navegador de verdade passa. o plugin nativo abre
   * a pagina num WebView escondido e devolve o html. uma pagina por vez, para nao abrir varios WebViews juntos. */
  window.leitor_do_app = {
    serve: function (url) {
      return plugin_nativo() !== null && /^https:\/\/([a-z0-9-]+\.)?(backloggd\.com|albumoftheyear\.org)\//.test(url);
    },
    ler: function (url) {
      var tarefa = fila_oculta.then(function () {
        return plugin_nativo().ler({ url: url, tempo: 40000 });
      }).then(function (r) {
        return r.html;
      });
      fila_oculta = tarefa.catch(function () {});
      return tarefa;
    }
  };

  /* tela cheia: esconde a barra de status e a de navegacao (puxe da borda para vê-las); a escolha fica salva */
  function tela_cheia_ligada () {
    return localStorage.getItem(prefixo + "tela_cheia") != "0";
  }

  function aplicar_tela_cheia () {
    var p = plugin_nativo();
    if (p) p.telaCheia({ ligada: tela_cheia_ligada() }).catch(function () {});
  }

  /* o cloudflare pode pedir uma verificacao interativa. abrir o site na propria janela do app guarda o cookie de
   * verificacao. o botao voltar do celular volta para o hub. */
  window.menu_extra = [
    ["Tela cheia: ligar/desligar", function () {
      localStorage.setItem(prefixo + "tela_cheia", tela_cheia_ligada() ? "0" : "1");
      aplicar_tela_cheia();
    }],
    ["Verificar Backloggd", function () {
      location.href = "https://backloggd.com/";
    }],
    ["Verificar AOTY", function () {
      location.href = "https://www.albumoftheyear.org/";
    }]
  ];

  document.addEventListener("DOMContentLoaded", function () {
    var app = cap && cap.Plugins && cap.Plugins.App;
    aplicar_tela_cheia();
    if (!app) return;
    /* botao voltar: fecha a janela de configuracoes, volta ao inicio e, no inicio, sai do app */
    app.addListener("backButton", function (info) {
      if (typeof voltar_do_app == "function" && voltar_do_app()) return;
      if (info && info.canGoBack) history.back();
      else app.exitApp();
    });
  });
})();
