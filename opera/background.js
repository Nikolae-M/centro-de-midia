/* clicar no icone da extensao abre o hub em uma aba */
var api = chrome;
if (typeof browser !== "undefined") {
  api = browser;
}

api.action.onClicked.addListener(function () {
  api.tabs.create({ url: api.runtime.getURL("hub.html") });
});
