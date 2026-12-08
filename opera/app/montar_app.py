# monta app/www a partir de comum/ (os mesmos arquivos da extensao)
# uso: dentro da pasta app, python3 montar_app.py
import os
import shutil

aqui = os.path.dirname(os.path.abspath(__file__))
comum = os.path.join(aqui, "..", "comum")
saida = os.path.join(aqui, "www")

if os.path.isdir(saida):
    shutil.rmtree(saida)
os.makedirs(saida)

for nome in ["sync.js", "hub.js", "ui.js"]:
    shutil.copy(os.path.join(comum, nome), os.path.join(saida, nome))
shutil.copy(os.path.join(aqui, "ponte.js"), os.path.join(saida, "ponte.js"))
shutil.copy(os.path.join(aqui, "app.css"), os.path.join(saida, "app.css"))

html = open(os.path.join(comum, "hub.html"), encoding="utf-8").read()
vel = '<meta name="viewport" content="width=device-width, initial-scale=1">'
novo = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
assert html.count(vel) == 1
html = html.replace(vel, novo)
assert html.count("</head>") == 1
html = html.replace("</head>", '<link rel="stylesheet" href="app.css">\n</head>')
assert html.count('<script src="sync.js"></script>') == 1
html = html.replace('<script src="sync.js"></script>', '<script src="ponte.js"></script>\n<script src="sync.js"></script>')
open(os.path.join(saida, "index.html"), "w", encoding="utf-8").write(html)
# plugin nativo (leitura pelo WebView e tela cheia): so se o projeto android ja existir (depois de npx cap add android)
destino = os.path.join(aqui, "android", "app", "src", "main", "java", "app", "nikolae", "centrodemidia")
if os.path.isdir(destino):
    for nome in ["PaginaOculta.java", "MainActivity.java"]:
        shutil.copy(os.path.join(aqui, "nativo", nome), os.path.join(destino, nome))
    print("plugin nativo copiado")
print("montado: www")
