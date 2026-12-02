import asyncio, random, string
from playwright.async_api import async_playwright
B='http://127.0.0.1:8787/'
sfx=''.join(random.choices(string.ascii_lowercase,k=4))
O='/home/claude/shots/'
async def login(pg,name,url=B):
  await pg.goto(url); await pg.wait_for_timeout(2100)
  await pg.fill('#lName',name); await pg.click('#loginForm button[type=submit]'); await pg.wait_for_timeout(1200)
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    errs=[]
    A=await (await br.new_context(viewport={'width':1440,'height':900})).new_page()
    Bp=await (await br.new_context(viewport={'width':390,'height':844})).new_page()
    C=await (await br.new_context(viewport={'width':1280,'height':800})).new_page()
    for pg,n in [(A,'A'),(Bp,'B'),(C,'C')]: pg.on('pageerror',lambda e,n=n:errs.append(n+': '+str(e)))
    await login(A,'ahmet_'+sfx)
    await A.select_option('#cWeeks','6'); await A.select_option('#cTurn','60'); await A.select_option('#cGov','90'); await A.select_option('#cTerm','8')
    await A.click('#createForm button'); await A.wait_for_timeout(1500)
    code=(await A.evaluate('location.hash'))[1:]
    top=await A.evaluate("(()=>{const st=window.__kursu.st;return st.parties.map(p=>[st.polls.shown[p.id],p.id]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])})()")
    await A.click(f'[data-joinp="{top[0]}"]'); await A.wait_for_timeout(500)
    await login(Bp,'mehmet_'+sfx,B+'#'+code); await Bp.click(f'[data-joinp="{top[1]}"]'); await Bp.wait_for_timeout(500)
    await login(C,'can_'+sfx,B+'#'+code); await C.click(f'[data-joinp="{top[0]}"]'); await C.wait_for_timeout(500)
    # chat profanity + owner report
    await Bp.click('#chatFab'); await Bp.fill('#chatIn','selam siktir lan'); await Bp.click('#chatForm button'); await Bp.wait_for_timeout(500); await Bp.click('#chatClose')
    await A.click('#chatFab'); await A.wait_for_timeout(300); await A.screenshot(path=O+'chat.png')
    await A.click('#chatMsgs [data-repc]'); await A.wait_for_timeout(500)
    print('hidden msgs', await A.evaluate("document.querySelectorAll('#chatMsgs .m').length"))
    await A.click('#modBtn'); await A.wait_for_timeout(300); await A.screenshot(path=O+'mod.png'); await A.click('#modal.on [data-close]'); await A.click('#chatClose')
    # feed
    await C.click('#tabs [data-t=akis]'); await C.fill('#postIn','Umut geliyor, sandıkta görüşürüz!'); await C.click('#postForm button'); await C.wait_for_timeout(500)
    await Bp.click('#tabs [data-t=akis]'); await Bp.wait_for_timeout(300); await Bp.click('[data-like]'); await Bp.wait_for_timeout(300); await Bp.screenshot(path=O+'feed_mob.png')
    # kurultay
    await C.click('#tabs [data-t=anket]'); await C.wait_for_timeout(200); await C.click('[data-kurultay]'); await C.wait_for_timeout(600)
    await A.screenshot(path=O+'kurultay_A.png'); await C.screenshot(path=O+'kurultay_C.png')
    # wait kurultay to end (60s) while advancing weeks
    for w in range(4):
      for pg in (A,Bp,C):
        await pg.evaluate("window.__kursu.send({t:'ready',v:true})")
      await A.wait_for_timeout(500)
    print('phase',await A.evaluate('window.__kursu.S.phase'),'week',await A.evaluate('window.__kursu.st.week'))
    for i in range(70):
      ph=await A.evaluate('window.__kursu.S.phase')
      if ph=='debate': break
      for pg in (A,Bp,C): await pg.evaluate("window.__kursu.send({t:'ready',v:true})")
      await A.wait_for_timeout(500)
    print('phase',await A.evaluate('window.__kursu.S.phase'))
    await A.wait_for_timeout(800)
    await A.screenshot(path=O+'debate_A.png'); await Bp.screenshot(path=O+'debate_B.png'); await C.screenshot(path=O+'debate_C.png')
    shot=False
    for it in range(120):
      if await A.evaluate('window.__kursu.S.phase')!='debate': break
      for pg in (A,Bp,C):
        if await pg.is_visible('#debForm'):
          await pg.click('.stance >> nth=0'); await pg.fill('#debText','Halkımızı enflasyona ezdirmeyeceğiz!'); await pg.click('#debForm button.btn')
        if await pg.is_visible('[data-dv="a"]'):
          if not shot: await pg.screenshot(path=O+'debate_vote.png'); shot=True
          await pg.click('[data-dv="a"]')
      await A.wait_for_timeout(700)
    await A.wait_for_timeout(1500)
    print('after debate',await A.evaluate('window.__kursu.S.phase'))
    await A.screenshot(path=O+'debate_end.png')
    for pg in (A,Bp,C):
      while await pg.is_visible('#modal.on [data-close]'): await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(150)
    for i in range(20):
      ph=await A.evaluate('window.__kursu.S.phase')
      if ph!='campaign': break
      for pg in (A,Bp,C): await pg.evaluate("window.__kursu.send({t:'ready',v:true})")
      await A.wait_for_timeout(500)
    await A.wait_for_timeout(9000)
    await A.screenshot(path=O+'night3d.png')
    await A.wait_for_selector('#nDone:not([disabled])',timeout=40000); await A.click('#nDone'); await A.wait_for_timeout(5000)
    await A.screenshot(path=O+'results3d.png')
    print('ERRORS',errs)
    await br.close()
asyncio.run(main())
