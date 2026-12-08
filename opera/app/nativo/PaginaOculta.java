package app.nikolae.centrodemidia;

import android.annotation.SuppressLint;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;
import org.json.JSONTokener;

/* plugin do centro de midia:
 * - ler: abre a pagina num WebView escondido (navegador de verdade, com os cookies do app) e devolve o html pronto.
 *   serve para o backloggd e o album of the year, que o cloudflare nao deixa ler por requisicao comum.
 * - telaCheia: esconde (ou mostra) a barra de status e a de navegacao do sistema. */
@CapacitorPlugin(name = "PaginaOculta")
public class PaginaOculta extends Plugin {

  @PluginMethod
  public void ler(final PluginCall call) {
    final String url = call.getString("url");
    final int tempo = call.getInt("tempo", 40000);
    if (url == null || url.isEmpty()) {
      call.reject("sem endereço");
      return;
    }
    getActivity().runOnUiThread(new Runnable() {
      @Override
      public void run() {
        iniciar(call, url, tempo);
      }
    });
  }

  @PluginMethod
  public void telaCheia(final PluginCall call) {
    final boolean ligada = call.getBoolean("ligada", true);
    getActivity().runOnUiThread(new Runnable() {
      @Override
      public void run() {
        if (Build.VERSION.SDK_INT >= 28) {
          WindowManager.LayoutParams p = getActivity().getWindow().getAttributes();
          p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
          getActivity().getWindow().setAttributes(p);
        }
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(
          getActivity().getWindow(), getActivity().getWindow().getDecorView());
        if (ligada) {
          c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
          c.hide(WindowInsetsCompat.Type.systemBars());
        } else {
          c.show(WindowInsetsCompat.Type.systemBars());
        }
        call.resolve();
      }
    });
  }

  /* a pagina ainda e a tela de verificacao do cloudflare? */
  private boolean desafio(String titulo) {
    String t = titulo.toLowerCase();
    return t.contains("just a moment") || t.contains("um momento") || t.contains("attention required")
      || t.contains("verifying") || t.contains("checking your browser");
  }

  private void limpar(WebView web) {
    try {
      web.stopLoading();
      ViewGroup pai = (ViewGroup) web.getParent();
      if (pai != null) pai.removeView(web);
      web.destroy();
    } catch (Exception e) {
      /* ja foi removido */
    }
  }

  @SuppressLint("SetJavaScriptEnabled")
  private void iniciar(final PluginCall call, String url, final int tempo) {
    final WebView web = new WebView(getActivity());
    final Handler maos = new Handler(Looper.getMainLooper());
    final long inicio = System.currentTimeMillis();
    final boolean[] pronto = { false };
    final Runnable[] ciclo = new Runnable[1];
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setBlockNetworkImage(true);
    CookieManager.getInstance().setAcceptCookie(true);
    CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
    web.setWebViewClient(new WebViewClient());
    web.setAlpha(0f);
    getActivity().addContentView(web, new FrameLayout.LayoutParams(1, 1));

    ciclo[0] = new Runnable() {
      @Override
      public void run() {
        if (pronto[0]) return;
        web.evaluateJavascript(
          "(function(){return JSON.stringify({t:document.title,r:document.readyState,h:document.documentElement.outerHTML});})()",
          new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String valor) {
              String titulo = "";
              if (pronto[0]) return;
              try {
                Object bruto = new JSONTokener(valor).nextValue();
                if (bruto instanceof String) {
                  JSONObject o = new JSONObject((String) bruto);
                  String estadoDaPagina = o.optString("r", "");
                  String html = o.optString("h", "");
                  titulo = o.optString("t", "");
                  if (!desafio(titulo) && html.length() > 2000
                      && (estadoDaPagina.equals("complete") || estadoDaPagina.equals("interactive"))) {
                    JSObject res = new JSObject();
                    res.put("html", html);
                    res.put("titulo", titulo);
                    pronto[0] = true;
                    limpar(web);
                    call.resolve(res);
                    return;
                  }
                }
              } catch (Exception e) {
                /* tenta de novo no proximo ciclo */
              }
              if (System.currentTimeMillis() - inicio > tempo) {
                pronto[0] = true;
                limpar(web);
                call.reject("tempo esgotado: o site não liberou a página (título: " + titulo
                  + "). Tente Special > Verificar.");
                return;
              }
              maos.postDelayed(ciclo[0], 1000);
            }
          });
      }
    };
    web.loadUrl(url);
    maos.postDelayed(ciclo[0], 1500);
  }
}
