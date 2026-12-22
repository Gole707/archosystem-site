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
    catalog = json.loads((BASE / "data/elements.json").read_text())
    graph = json.loads((BASE / "data/material-relationships.json").read_text())
    elements = catalog["elements"]
    assert len(elements) == 118 and [e["number"] for e in elements] == list(range(1,119))
    assert len({e["symbol"] for e in elements}) == 118
    assert len({(e["row"],e["column"]) for e in elements}) == 118
    assert all(1 <= e["row"] <= 9 and 1 <= e["column"] <= 18 for e in elements)
    identities = {e["id"] for e in elements}
    nodes = {n["id"]:n for n in graph["nodes"]}
    edges = {e["id"]:e for e in graph["edges"]}
    evidence = {e["id"]:e for e in graph["evidence"]}
    assert len(nodes)==len(graph["nodes"]) and len(edges)==len(graph["edges"]) and len(evidence)==len(graph["evidence"])
    assert len(graph["journeys"]) == 4 and len(edges) == len(evidence) == 16
    used=set()
    for j in graph["journeys"]:
        current=j["element_id"]
        assert current in identities and len(j["path"])==4
        for edge_id in j["path"]:
            edge=edges[edge_id]
            assert edge["from"]==current and edge["to"] in nodes and edge["evidence_id"] in evidence
            ev=evidence[edge["evidence_id"]]
            assert ev["classification"]=="general_material_knowledge" and ev["source_basis"] and ev["interpretation"]
            current=edge["to"]
            used.add(edge_id)
    assert used==set(edges)
    print("PASS: local routes, unique IDs, registry, elemental catalog and relationship integrity")
if __name__ == "__main__": main()
