import asyncio
from playwright.async_api import async_playwright
O='/home/claude/shots/'
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    errs=[]
    pg=await (await br.new_context(viewport={'width':390,'height':844})).new_page()
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('file:///home/claude/kursu-repo/public/index.html'); await pg.wait_for_timeout(2300)
    await pg.click('#offlineBtn'); await pg.wait_for_timeout(500)
    await pg.click('#pickSeg [data-m=found]'); await pg.fill('#fName','Umut Partisi'); await pg.fill('#fShort','UP'); await pg.click('#foundForm button.btn'); await pg.wait_for_timeout(400)
    for i in range(60):
      ph=await pg.evaluate('window.__kursu.S.phase')
      if ph=='night': break
      if ph=='debate':
        if await pg.is_visible('#debForm'): await pg.click('.stance >> nth=1'); await pg.click('#debForm button.btn')
        if await pg.is_visible('[data-dv="a"]'): await pg.click('[data-dv="a"]')
        await pg.wait_for_timeout(400); continue
      while await pg.is_visible('#modal.on [data-close]'): await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(100)
      await pg.evaluate("window.__kursu.send({t:'ready',v:true})"); await pg.wait_for_timeout(250)
    await pg.evaluate("""()=>{const r=window.__kursuLocal; const res=r.st.result; const me=r.st.users.me.party; res.president=me; const s=res.seats.map(()=>0); s[me]=420; let left=180; r.st.parties.forEach(p=>{ if(p.id!==me && left>0){const k=Math.min(left,60); s[p.id]=k; left-=k;} }); res.seats=s; }""")
    await pg.wait_for_selector('#nDone:not([disabled])',timeout=40000); await pg.click('#nDone'); await pg.wait_for_timeout(400)
    await pg.click('#nightReady'); await pg.wait_for_timeout(800)
    for k in ['hazine','disisleri']:
      if await pg.is_visible('[data-cab]'): pass
    await pg.click('#gTabs [data-t=dis]'); await pg.wait_for_timeout(200)
    await pg.click('[data-neg="RUS"]'); await pg.fill('#negIn','Doğalgazda uzun vadeli enerji anlaşması yapalım'); await pg.click('#negForm button'); await pg.wait_for_timeout(2500)
    await pg.screenshot(path=O+'neg.png')
    await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(1500)
    while await pg.is_visible('#modal.on [data-close]'): await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(150)
    await pg.click('#gTabs [data-t=meclis]'); await pg.wait_for_timeout(200)
    await pg.click('[data-anayasa="a1"]'); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=O+'anayasa.png')
    while await pg.is_visible('#modal.on [data-close]'): await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(150)
    print('threshold',await pg.evaluate('window.__kursu.st.threshold'))
    for q in range(12):
      if await pg.evaluate('window.__kursu.S.phase')!='govern': break
      await pg.click('#gReady'); await pg.wait_for_timeout(300)
      while await pg.is_visible('#modal.on [data-close]'):
        t=await pg.inner_text('#modalBox')
        if 'YEREL' in t: await pg.screenshot(path=O+'yerel.png')
        await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(150)
    if await pg.is_visible('#gTabs [data-t=yerel]'):
      await pg.click('#gTabs [data-t=yerel]'); await pg.wait_for_timeout(300); await pg.screenshot(path=O+'yerel_tab.png')
    print('phase',await pg.evaluate('window.__kursu.S.phase'),'local',await pg.evaluate('!!window.__kursu.st.local'))
    print('ERRORS',errs)
    await br.close()
asyncio.run(main())
