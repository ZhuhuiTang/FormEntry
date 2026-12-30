"""Bundle the FormEntry demo into one offline HTML file."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent

def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def build():
    template = read("template.html")
    assets = dict(STYLE="style.css", DEMO_STYLE="demo.css", LIB="fflate.js",
                  ICONS="icons.json", RULES="parser.js", SHEETS="xlsx.js",
                  DEMO="demo.js", LICENSE="NOTICE.txt", FIELDS="fields.json")
    for key, name in assets.items():
        token = f"@@{key}@@"
        assert template.count(token) == 1
        value = read(name)
        if key == "FIELDS":
            value = json.dumps(json.loads(value), ensure_ascii=False)
        template = template.replace(token, value)
    (ROOT / "index.html").write_bytes(template.encode("utf-8"))

if __name__ == "__main__":
    build()
