"""Structural checks for the public foundation; no network or dependencies."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "explore"
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.ids = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            assert a["id"] not in self.ids, a["id"]
            self.ids.add(a["id"])
        for key in ("href", "src"):
            if key in a: self.urls.append(a[key])
def main():
    p = Links()
    p.feed((BASE / "index.html").read_text(encoding="utf-8"))
    for url in p.urls:
        u = urlsplit(url)
        assert not u.scheme and not u.netloc, url
        if not u.path:
            assert not u.fragment or u.fragment in p.ids, url
            continue
        target = (BASE / u.path).resolve()
        assert target.is_relative_to(ROOT), url
        if target.is_dir(): target /= "index.html"
        assert target.is_file(), url
    registry = json.loads((BASE / "component-registry.json").read_text())
    assert registry["schema_version"] == 1
    assert registry["approved_imports"] == [], "New imports require reviewed validator update"
    for component in registry["components"]:
        assert component["status"] == "existing-public-use"
        for key in ("path", "provenance"):
            if key in component:
                path = (ROOT / component[key]).resolve()
                assert path.is_relative_to(ROOT) and path.is_file(), path
    print("PASS: local routes, unique IDs, registry and fail-closed import gate")
if __name__ == "__main__": main()
