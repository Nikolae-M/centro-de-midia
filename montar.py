# monta as pastas firefox/ e opera/ a partir de comum/ e manifests/
# edite so em comum/ e em manifests/: as pastas firefox/ e opera/ sao apagadas e refeitas a cada vez
# uso: python3 montar.py

import os
import shutil

os.chdir(os.path.dirname(os.path.abspath(__file__)))

navegadores = ["firefox", "opera"]

for nav in navegadores:
    if os.path.isdir(nav):
        shutil.rmtree(nav)
    shutil.copytree("comum", nav)
    shutil.copy(os.path.join("manifests", nav + ".json"), os.path.join(nav, "manifest.json"))
    print("montado:", nav)
