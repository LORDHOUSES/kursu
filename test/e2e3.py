import asyncio, random, string
from playwright.async_api import async_playwright
B='http://127.0.0.1:8787/'
sfx=''.join(random.choices(string.ascii_lowercase,k=4))
O='/home/claude/shots/'
async def login(pg,name,url=B):
  await pg.goto(url); await pg.wait_for_timeout(2100)
  await pg.fill('#lName',name); await pg.click('#loginForm button[type=submit]'); await pg.wait_for_timeout(1200)
async def closeModals(pg):
  for _ in range(6):
    if await pg.is_visible('#modal.on [data-close]'): await pg.click('#modal.on [data-close]'); await pg.wait_for_timeout(120)
async def main():
  async with async_playwright() as p:
    br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    errs=[]
    A=await (await br.new_context(viewport={'width':1440,'height':900})).new_page()
    Bp=await (await br.new_context(viewport={'width':390,'height':844})).new_page()
    C=await (await br.new_context(viewport={'width':1280,'height':800})).new_page()
    pages=(A,Bp,C)
    for pg,n in [(A,'A'),(Bp,'B'),(C,'C')]: pg.on('pageerror',lambda e,n=n:errs.append(n+': '+str(e)))
    await login(A,'ahmet_'+sfx)
    await A.select_option('#cWeeks','6'); await A.select_option('#cTurn','60'); await A.select_option('#cGov','90'); await A.select_option('#cTerm','8'); await A.select_option('#cBots','3')
    await A.click('#createForm button'); await A.wait_for_timeout(1500)
    code=(await A.evaluate('location.hash'))[1:]
    top=await A.evaluate("(()=>{const st=window.__kursu.st;return st.parties.map(p=>[st.polls.shown[p.id],p.id]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])})()")
    await A.click(f'[data-joinp="{top[0]}"]'); await A.wait_for_timeout(400)
    await login(Bp,'mehmet_'+sfx,B+'#'+code); await Bp.click(f'[data-joinp="{top[0]}"]'); await Bp.wait_for_timeout(400)
    await login(C,'can_'+sfx,B+'#'+code); await C.click(f'[data-joinp="{top[1]}"]'); await C.wait_for_timeout(400)
    for it in range(260):
      ph=await A.evaluate('window.__kursu.S.phase')
      if ph=='govern': break
      for pg in pages:
        await closeModals(pg)
        if ph=='debate':
          if await pg.is_visible('#debForm'): await pg.click('.stance >> nth=0'); await pg.click('#debForm button.btn')
          if await pg.is_visible('[data-dv="a"]'): await pg.click('[data-dv="a"]')
        elif ph=='coalition':
          if await pg.is_visible('[data-coal="0"]'): await pg.click('[data-coal="0"]')
          if await pg.is_visible('[data-ans="1"]'): await pg.click('[data-ans="1"]')
        else:
          await pg.evaluate("window.__kursu.send({t:'ready',v:true})")
      await A.wait_for_timeout(500)
    print('phase',await A.evaluate('window.__kursu.S.phase'),'mp',await A.evaluate('JSON.stringify(window.__kursu.st.gov&&window.__kursu.st.gov.mp)'))
    for pg in pages: await closeModals(pg)
    await Bp.click('#gTabs [data-t=meclis]'); await Bp.wait_for_timeout(300); await Bp.screenshot(path=O+'mp_meclis_mob.png',full_page=False)
    # B gives MP bill, A signs
    if await Bp.is_visible('[data-mpbill]'):
      await Bp.click('[data-mpbill]'); await Bp.wait_for_timeout(200); await Bp.click('[data-billid="m6"]'); await Bp.wait_for_timeout(600)
    await A.wait_for_timeout(600)
    for pg in pages:
      if await pg.is_visible('#voteBar.on'):
        await pg.screenshot(path=O+f'mp_votebar_{pages.index(pg)}.png')
    # leader A votes evet, B (member) votes hayir -> fire
    if await A.is_visible('#voteBar.on'): await A.click('#voteBar [data-vote=evet]')
    await A.wait_for_timeout(400)
    if await Bp.is_visible('#voteBar.on'): await Bp.screenshot(path=O+'mp_votebar_B_group.png'); await Bp.click('#voteBar [data-vote=hayir]')
    if await C.is_visible('#voteBar.on'): await C.click('#voteBar [data-vote=evet]')
    await A.wait_for_timeout(1500)
    await A.screenshot(path=O+'mp_vote_modal.png')
    await closeModals(A); await closeModals(Bp); await closeModals(C)
    # C asks question
    await C.click('#gTabs [data-t=meclis]'); await C.wait_for_timeout(200)
    if await C.is_visible('[data-askq]'):
      await C.click('[data-askq]'); await C.fill('#askText','Enflasyon neden hâlâ yüksek?'); await C.click('#askForm button'); await C.wait_for_timeout(500)
    await A.click('#gTabs [data-t=partiler]'); await A.wait_for_timeout(300); await A.screenshot(path=O+'mp_group.png')
    print('questions',await A.evaluate('JSON.stringify(window.__kursu.st.gov.questions)'),'fires',await A.evaluate('JSON.stringify(window.__kursu.st.gov.fires)'))
    # expel B
    if await A.is_visible('[data-expel]'):
      await A.click('[data-expel]'); await A.click('[data-expel]'); await A.wait_for_timeout(700)
    print('after expel seats',await A.evaluate('JSON.stringify(window.__kursu.st.result.seats)'),'free',await A.evaluate('JSON.stringify(window.__kursu.st.gov.free)'))
    await Bp.wait_for_timeout(500); await Bp.screenshot(path=O+'mp_after_expel_B.png')
    print('ERRORS',errs)
    await br.close()
asyncio.run(main())
