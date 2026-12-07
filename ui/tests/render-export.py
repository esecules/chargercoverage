import json
import re
from pathlib import Path
from urllib.parse import quote

from jinja2 import Environment, FileSystemLoader, select_autoescape

out = Path(__file__).resolve().parents[1] / "out"
env = Environment(loader=FileSystemLoader(out), autoescape=select_autoescape(("html", "xml")))
name = 'A & B/<script>"'
encoded = quote(name, safe="")
for page in ("closest", "reachability"):
    template = env.get_template(f"{page}.html")
    for network in (None, name):
        summary = f'{name} <script>"' if network else None
        html = template.render(network=network, network_info=summary)
        data = json.loads(re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html).group(1))
        assert data["props"]["pageProps"]["network"] == network
        assert data["props"]["pageProps"]["networkInfo"] == summary
        assert "{%" not in html and "{{" not in html
        if network:
            assert "A &amp; B/&lt;script&gt;&#34;" in html
            assert f"/network/{encoded}/{page}.html" in html
            assert name not in html
        else:
            assert f"https://chargercoverage.com/{page}.html" in html

for page in ("index.html", "sitemap.xml"):
    html = env.get_template(page).render(networks=[name])
    assert f"/network/{encoded}/reachability.html" in html
    assert "{%" not in html and "{{" not in html
print("Jinja export rendering passed")