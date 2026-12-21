from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(9000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 go=p.goto; click=p.click; js=p.evaluate
 url='http://127.0.0.1:8765/'
 go(url)
 click('#journey');click('.cards a')
 f=p.frame_locator('#laboratory iframe')
 f.locator('#home').click()
 assert not p.is_visible('#laboratory')
 go(url+'temas/3-2-algebra/division/index.html')
 click('#end');assert '8x − 3' in p.inner_text('#results')
 go(url+'Division-JMB.html')
 click('#ruff');click('#try')
 for i in range(8):click('#next')
 assert '2x² − x + 2' in p.inner_text('#results')
 for width in [320,390,768,1366,1920]:
  p.set_viewport_size({'width':width,'height':900})
  assert js('document.documentElement.scrollWidth<=innerWidth'),width
  p.screenshot(path='/tmp/jmb%d.png'%width)
 click('#tabs button:nth-child(5)');p.select_option('#styleSel',label='Clásico');click('#save')
 click('#tabs button:nth-child(1)');click('#full');p.wait_for_function('!!document.fullscreenElement');click('#full')
 click('#tabs button:nth-child(3)');click('#gstart')
 p.fill('#q','x');click('#help');p.keyboard.press('Escape');assert p.input_value('#q')=='x'
 p.fill('#q',js('plain(set[0].Q)'));p.fill('#r',js('plain(set[0].R)'));click('#check')
 assert p.is_visible('#fb .ok')
 click('#quit');click('#enabled');js("quiz.aula.setStudents(['T01','T02'])")
 click('#gstart');assert p.is_disabled('#check')
 click('#quickDraw');assert p.is_visible('#mount .overlay')
 p.wait_for_function('!quiz.aula.isDrawing()')
 assert p.is_enabled('#check')
 p.fill('#q','0');p.fill('#r','0');click('#check')
 p.wait_for_selector('dialog.aulaProjection')
 p.screenshot(path='/tmp/jmba.png')
 js("document.querySelector('#response').requestSubmit()")
 assert js('quiz.aula.state.events.length')==1
 click('.aulaButtons button:last-child');p.wait_for_selector('#check:disabled')
 click('#tabs button:nth-child(4)');click('#template');click('#sstart')
 first=p.inner_text('.task:first-of-type')
 p.pdf(path='/tmp/ficha.pdf',prefer_css_page_size=True)
 click('#toggle');assert first.split('\n')[0] in p.inner_text('.task:first-of-type')
 p.pdf(path='/tmp/sol.pdf',prefer_css_page_size=True)
 assert not errors,errors
 print('OK portal, navegación, vistas, pantalla completa, juego, aula, ayuda, impresión')
