# Builds the animation review page from index.html: the app's data and animation engine, plus tools/review-ui.js.
# Usage: python3 tools/build-review.py OUT.html   (republish OUT.html to the review artifact after moves change)
import sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
app = (root / "index.html").read_text()
ui = (root / "tools" / "review-ui.js").read_text()
head = app[:app.index("/* ---------------- views ---------------- */")]  # everything up to the app's own screens
head = head.replace("<title>At-Home Workout Library</title>", "<title>Animation Review</title>", 1)
css = """<style>
/* review page: one column of large animation cards; same dark look as the app */
.rv-head{padding:18px 0 8px}
.rv-head h1{margin:0;font:700 28px/1.1 var(--display);letter-spacing:.04em;text-transform:uppercase;text-wrap:balance}
.rv-sub{color:var(--muted);margin:8px 0 12px;max-width:62ch}
.rv-prog{height:6px;border-radius:3px;background:var(--line);overflow:hidden}.rv-prog i{display:block;height:100%;background:var(--accent)}
.rv-count{color:var(--muted);font-size:13px;margin:8px 0 12px}.rv-count b{color:var(--fg)}
.rv-bar{display:flex;flex-wrap:wrap;gap:8px;position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--bg);padding:8px 0;border-bottom:1px solid var(--line)}
.seg{display:flex;flex-wrap:wrap;gap:6px}
.seg button{font:600 12px/1 var(--body);letter-spacing:.04em;border:1px solid var(--line);background:none;color:var(--muted);padding:9px 10px;border-radius:4px;cursor:pointer;min-height:36px}
.seg button[aria-pressed="true"]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.rv-list{display:grid;gap:14px;padding:14px 0 48px}
@media (min-width:700px){.rv-list{grid-template-columns:1fr 1fr}}
.rv-card{background:var(--surface);border:1px solid var(--line);border-radius:8px;overflow:hidden;min-width:0}
.rv-card.good{border-color:#2a9d6c}.rv-card.fix{border-color:var(--accent)}
.rv-card .tile{border-radius:0}
.rv-body{padding:12px 14px 14px}
.rv-body h2{margin:0;font:600 17px/1.3 var(--body)}
.rv-meta,.rv-also{color:var(--muted);font-size:12.5px;margin:4px 0 0}.rv-meta code{font-size:11.5px}
.rv-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.rv-acts button{min-height:44px;border-radius:6px;border:1px solid var(--line);background:none;color:var(--fg);font:600 14px var(--body);cursor:pointer}
.rv-acts .good[aria-pressed="true"]{background:#2a9d6c;border-color:#2a9d6c;color:#fff}
.rv-acts .fix[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--ink)}
.rv-lbl{display:block;margin:12px 0 4px;color:var(--muted);font:600 11px/1 var(--body);letter-spacing:.08em;text-transform:uppercase}
.rv-body textarea{width:100%;min-height:52px;resize:vertical;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);font:15px/1.4 var(--body);padding:8px 10px}
.rv-body button:focus-visible,.seg button:focus-visible,.rv-body textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.rv-empty{color:var(--muted);padding:24px 0}
.rv-pair{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:var(--line)}
.rv-pair figure{margin:0;background:var(--surface)}.rv-pair figcaption{text-align:center;font:600 11px/1 var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:6px 0 8px}
.rv-card.alt{border-color:#2a9d6c}
.rv-why{font-size:13.5px;line-height:1.45;margin:10px 0 0}.rv-why a{color:var(--accent)}
.rv-nw{width:100%;margin-top:8px;min-height:40px;border-radius:6px;border:1px dashed var(--line);background:none;color:var(--muted);font:600 13px var(--body);cursor:pointer}
.rv-nw[aria-pressed="true"]{border-color:var(--accent);color:var(--fg)}
@media (min-width:700px){.rv-card.cmp{grid-column:1/-1}}
</style>
"""
script_start = head.index("<script>")
out = head[:script_start] + css + head[script_start:] + ui + "</script>\n"
pathlib.Path(sys.argv[1]).write_text(out)
print("wrote", sys.argv[1], len(out), "bytes")
