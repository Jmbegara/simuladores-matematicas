"""Copia de distribución desde un checkout local de JMB."""
import sys, shutil, runpy
from pathlib import Path
src=Path(sys.argv[1])/'modo-aula'
dst=Path(__file__).resolve().parents[1]/'modo-aula'
files=['modo-aula.js','jornada.js','LICENSE','Plantilla_alumnado.xlsx','README.md','pruebas/test.js']
if not all((src/f).is_file() for f in files):
    raise SystemExit('Fuente incompleta')
for f in files:
    shutil.copyfile(src/f,dst/f)
runpy.run_path(str(Path(__file__).with_name('build.py')))
