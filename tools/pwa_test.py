from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
    b=pw.chromium.launch();ctx=b.new_context(viewport={'width':1100,'height':800});p=ctx.new_page();errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)[:150]))
    p.goto('http://localhost:8123/');p.wait_for_timeout(2500)
    p.evaluate("""()=>{const g=['Rubis','Cristal','Platine','HeartGold','Noir'];S={};[25,6,150,282,445].forEach((id,i)=>{S[id]=[{id:'e'+i,game:g[i%g.length],ball:'Poké Ball',sex:'Mâle',dt:'2024-0'+(1+i)+'-10T12:00'}]});save();render()}""")
    p.wait_for_timeout(1500)
    print('sw',p.evaluate("navigator.serviceWorker.ready.then(r=>r.active&&r.active.state)"))
    print('manifest',p.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).then(j=>j.name+' '+j.icons.length)"))
    p.evaluate("openDex(445)");p.wait_for_timeout(2500)   # charge animations -> cache
    print('cached',p.evaluate("caches.keys().then(async k=>{const c=await caches.open(k[0]);return [k[0],(await c.keys()).length]})"))
    p.screenshot(path='pwa_online.png')
    ctx.set_offline(True)
    p.reload();p.wait_for_timeout(3000)
    p.evaluate("render()");p.wait_for_timeout(1500)
    n=p.evaluate("[...document.querySelectorAll('img')].filter(i=>i.src.startsWith('blob:')&&i.naturalWidth>1).length")
    print('offline: title',p.title(),'sprites decoded',n,'errs',errs[:3])
    p.screenshot(path='pwa_offline.png');b.close()
