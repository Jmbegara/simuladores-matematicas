from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
src=root/'temas/3-2-algebra/division'
html=(src/'index.html').read_text()
def embed(m):
    p=src/m[1]
    code=p.read_text()
    if p.name=='modo-aula.js':
        code='/*'+(p.parent/'LICENSE').read_text()+'*/\n'+code
    return '<script>'+code+'</script>'
html=re.sub(r'<script src="(.*?)"></script>',embed,html)
html=html.replace('<link rel="stylesheet" href="estilo.css">','<style>'+(src/'estilo.css').read_text()+'</style><body data-portable="true">')
(root/'Division-JMB.html').write_text(html)
