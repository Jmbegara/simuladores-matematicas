from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=browser.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    for length,count,width in [(6,1,360),(12,6,1280)]:
        p.set_viewport_size(dict(width=width,height=800))
        p.set_content(Path("temas/especiales/navidad/index.html").read_text())
        assert not errors,errors
        p.screenshot(path='/tmp/intro%d.png'%width)
        p.select_option('#count',str(count))
        p.select_option('#length',str(length))
        p.click('.go')
        for i in range(length):
            if p.locator('.panel small').count(): p.click('.go')
            if not p.locator('#hint').count(): p.click('.go')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),i
            p.click('#hint')
            p.click('.go')
            assert p.locator('.right').count()==1
            if i==1:p.click('#rescue')
            else:
                for _ in range(3):p.click('.teams button:first-child')
            p.click('.go')
        assert p.evaluate('lights')==length
        assert p.evaluate('points[0]')==length-1
        assert not errors,errors
        p.close()
        p=browser.new_page()
        p.on('pageerror',lambda e: errors.append(str(e)))
        print(length,'OK')
