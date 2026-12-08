# Centro de Mídia no celular (Android)

Mesmo código da extensão (`../comum`), embrulhado com o Capacitor. Sem servidor: tudo fica no aparelho (Preferences do Capacitor).

## O que você precisa instalar (uma vez)
- Node.js 22 ou mais novo
- Android Studio (versão Otter 2025.2.1 ou mais nova) com um SDK do Android instalado; o Capacitor 8 compila com o JDK 21 (o que vem no Android Studio serve)
- Python 3 (só para o `montar_app.py`)

## Gerar o APK
Dentro da pasta `app`:

```
npm install
python3 montar_app.py
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

- No Windows, use `gradlew.bat assembleDebug` no lugar de `./gradlew assembleDebug`.
- `npx cap add android` só na primeira vez (cria a pasta `android/`, que deve ficar no seu repositório).
- O APK sai em `android/app/build/outputs/apk/debug/app-debug.apk`.
- Para instalar: copie o APK para o celular e abra (permita "instalar apps desconhecidos"), ou use `adb install -r app-debug.apk`.
- Alternativa: `npx cap open android` abre o projeto no Android Studio e você roda pelo botão de executar.

## Sem Android Studio: gerar o APK no GitHub
O arquivo `.github/workflows/apk.yml` (na raiz do repositório, ao lado de `comum/` e `app/`) faz o GitHub montar o APK para você.

1. Suba o projeto inteiro no GitHub (inclusive `.github/`).
2. Abra a aba **Actions**, escolha **Gerar APK** e clique em **Run workflow**. O APK aparece em **Artifacts** (dentro de um zip), depois de uns minutos.
3. Para ter um link direto de download no celular, crie uma tag: `git tag app-v1.0.0` e `git push --tags`. O APK vira um **Release**, e você baixa o `app-debug.apk` pelo navegador do celular.
4. Para atualizar o app sem desinstalar, gere uma chave fixa uma vez e guarde no segredo `DEBUG_KEYSTORE_BASE64` (Settings > Secrets and variables > Actions):

```
keytool -genkey -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
base64 -w0 debug.keystore
```

Sem esse segredo cada APK sai com uma chave nova, e o Android recusa instalar por cima do antigo: é preciso desinstalar antes (os dados do app somem).

O fluxo não foi testado aqui (sem acesso ao GitHub); se algum passo falhar, o log da aba Actions mostra qual.

## Atualizar depois de mudar o código
Edite só `../comum` (e `ponte.js` / `app.css` aqui), depois:

```
python3 montar_app.py
npx cap sync android
cd android && ./gradlew assembleDebug
```

## Primeiro uso no celular
1. Em cada aba (Letterboxd, Backloggd, AOTY), cole o link público do seu perfil. No app não existe o script que descobre o perfil sozinho.
2. Na aba Amigos, use "Importar seguindo" e marque quem entra no feed.
3. **Backloggd e AOTY:** o app lê essas duas páginas abrindo cada uma num WebView escondido (um navegador de verdade, com os cookies do app), porque o Cloudflare não deixa ler por requisição comum. Uma página por vez, então a primeira leitura de muitos amigos demora. Se o Cloudflare pedir uma verificação interativa e a leitura der "tempo esgotado", abra o menu Special e use "Verificar Backloggd" ou "Verificar AOTY": o site abre na janela do app, você passa da verificação e volta pelo botão voltar do celular.
4. **Tela cheia:** as barras de status e de navegação do sistema ficam escondidas (puxe da borda para vê-las). Special → "Tela cheia: ligar/desligar" muda isso.
5. **Barra de abas embaixo:** Início, Letterboxd, Backloggd, AOTY, Amigos, Desejados e Configurações ficam na barra de baixo (ela rola de lado). A barra de ações (Detalhes, Atualizar, Configurar) fica logo acima.
6. O botão voltar fecha a configuração, depois volta ao Início e, no Início, sai do app.

## Código nativo (pasta `nativo/`)
`PaginaOculta.java` (leitura pelo WebView e tela cheia) e `MainActivity.java` (registra o plugin). O `montar_app.py` copia os dois para dentro do projeto Android quando a pasta `android/` já existe (o fluxo do GitHub faz isso sozinho).

## O que ainda não foi testado
- O APK em si e o app rodando num aparelho real (aqui só foi possível testar o `www` num navegador com tela de celular simulada).
- A leitura do Backloggd e do AOTY pelo WebView escondido, e a tela cheia, num aparelho real. O código Java nunca foi compilado aqui (sem Android SDK). Se o fluxo do GitHub falhar no passo "Gerar o APK", o log mostra o erro de compilação; me mande as linhas. O Letterboxd lê por RSS pela leitura nativa do Capacitor.
- O Preferences do Capacitor no lugar do localStorage (o código usa o localStorage se o plugin não existir).
