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
3. Se o Backloggd ou o AOTY derem erro na leitura, abra o menu Special e use "Verificar Backloggd" ou "Verificar AOTY": o site abre na janela do app para passar da verificação do Cloudflare. Depois use o botão voltar do celular.
4. O botão voltar fecha a configuração, depois volta ao Início e, no Início, sai do app.

## O que ainda não foi testado
- O APK em si e o app rodando num aparelho real (aqui só foi possível testar o `www` num navegador com tela de celular simulada).
- As leituras nativas do Capacitor (CapacitorHttp e CapacitorCookies) com Cloudflare no Backloggd e no AOTY. O Letterboxd lê por RSS e deve funcionar sem verificação. Se der erro, o registro em Special → Detalhes mostra a mensagem; me mande essa linha.
- O Preferences do Capacitor no lugar do localStorage (o código usa o localStorage se o plugin não existir).
