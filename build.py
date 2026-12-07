# 把 src/ 合并成单文件 index.html：python3 build.py
import pathlib
s = pathlib.Path(__file__).parent / "src"
t = (s / "template.html").read_text()
js = "".join(f"<script>\n{(s / f).read_text()}\n</script>\n" for f in ["data.js", "engine.js", "meta.js", "analysis.js", "app.js"])
(s.parent / "index.html").write_text(t.replace("<!--SCRIPTS-->", js))
print("built index.html")
