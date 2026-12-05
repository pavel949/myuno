"""Actual isolated consumer header. All traffic intercepted; no auth/business writes."""
import asyncio,json,sys,itertools,traceback
from pathlib import Path
from urllib.parse import urlparse,urlencode
from playwright.async_api import async_playwright,expect
OUT=Path(sys.argv[1]);BASELINE='--baseline' in sys.argv
async def main():
 rows=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path='/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None,headless=True,args=['--no-sandbox'])
  cases=list(itertools.product([320,360,390,430,768,1440],['ru','en','th'],['light','dark'],['no','yes'])) if not BASELINE else [(390,'ru',t,a) for t in ['light','dark'] for a in ['no','yes']]+[(1440,'en','light',a) for a in ['no','yes']]
  cases += [(390,'en','dark','no'),(390,'en','dark','yes'),(1440,'en','dark','no'),(1440,'en','dark','yes')] if not BASELINE else []
  normal_count=len(cases)
  if not BASELINE:cases += [(320,lang,'light','yes') for lang in ['ru','en','th']]
  for index,(width,lang,theme,auth) in enumerate(cases):
   recovery=not BASELINE and index>=normal_count
   if '--recovery-only' in sys.argv and not recovery:continue
   overlay=not BASELINE and 72<=index<76
   crowded=not BASELINE and auth=='yes' and width in (320,390)
   height={320:568,390:620}.get(width,900) if crowded else 900
   context=await browser.new_context(viewport={'width':width,'height':height},service_workers='block');blocked=[];errors=[]
   async def route(r):
    u=urlparse(r.request.url);name=u.path.lstrip('/')
    if u.netloc=='fixture.invalid' and r.request.method=='GET' and name in ['app.js','theme.css','app.css']:
     await r.fulfill(path=str(OUT/name),content_type='text/css' if name.endswith('css') else 'text/javascript')
    elif u.netloc=='fixture.invalid' and r.request.method=='GET' and r.request.is_navigation_request():await r.fulfill(path=str(OUT/'fixture.html'),content_type='text/html')
    else:blocked.append(r.request.url);await r.abort()
   await context.route('**/*',route);page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));prefix=f'{width}-{lang}-{theme}-{auth}'+('-overlay' if overlay else '')+('-recovery' if recovery else '');row={'case':prefix,'outcome':'FAIL'}
   try:
    await page.goto('http://fixture.invalid/discover/services?'+urlencode({'lang':lang,'theme':theme,'auth':auth,'overlay':'yes' if overlay else 'no','roles':'crowded' if crowded else 'owner',**({'menuError':'yes'} if recovery else {})})+'#offers',wait_until='domcontentloaded');header=page.locator('.consumer-header');await header.get_by_role('link',name='myUNO',exact=True).wait_for();await page.evaluate('document.fonts.ready')
    if recovery:
     retry=header.get_by_role('button',name={'ru':'Повторить загрузку меню','en':'Retry account menu','th':'ลองโหลดเมนูบัญชีอีกครั้ง'}[lang],exact=True)
     await expect(retry).to_be_visible()
     row['recoveryBox']=await retry.bounding_box()
     assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Error state overflows the viewport'
     assert row['recoveryBox']['width']<=48 and row['recoveryBox']['height']>=44,row['recoveryBox']
     await page.screenshot(path=str(OUT/f'{prefix}-error.png'))
     await page.evaluate('window.fixtureMenuRecovered=true')
     await retry.click()
     assert await page.evaluate('window.fixtureErrorsCaptured>=1')
    if auth=='yes':
     await expect(header.get_by_role('button',name={'ru':'Меню аккаунта','en':'Account menu','th':'เมนูบัญชี'}[lang],exact=True)).to_be_visible()
    row['headerBox']=await header.bounding_box();row['triggers']=await header.locator('button[aria-haspopup]').evaluate_all('(es)=>es.filter(e=>e.getClientRects().length).map(e=>({name:e.getAttribute("aria-label"),box:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}}))')
    await page.screenshot(path=str(OUT/f'{prefix}-closed.png'))
    if BASELINE:row['outcome']='OBSERVED';continue
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'Page overflow'
    if overlay:
     await expect(header.get_by_role('button',name='Pause motion',exact=True)).to_be_visible()
    if width<=820:
     assert row['headerBox']['height']<=73,row['headerBox']
     public_label={'ru':'Открыть меню','en':'Open menu','th':'เปิดเมนู'}[lang]
     account_label={'ru':'Меню аккаунта','en':'Account menu','th':'เมนูบัญชี'}[lang]
     service={'ru':'Сервисы','en':'Services','th':'บริการ'}[lang]
     cart={'ru':'Корзина','en':'Cart','th':'ตะกร้า'}[lang]
     assert sorted(t['name'] for t in row['triggers'])==sorted([public_label]+([account_label] if auth=='yes' else [])),row['triggers']
     brand=await header.get_by_role('link',name='myUNO',exact=True).bounding_box()
     boxes=[brand,*[t['box'] for t in row['triggers']]]
     for box in boxes[1:]:
      assert box['width']>=44 and box['height']>=44,box
      assert abs((brand['y']+brand['height']/2)-(box['y']+box['height']/2))<2,'Second row'
     ordered=sorted(boxes,key=lambda b:b['x'])
     assert all(left['x']+left['width']<=right['x'] for left,right in zip(ordered,ordered[1:])),'Header controls overlap'
     trigger=header.get_by_role('button',name=public_label,exact=True)
     surface=page.get_by_role('dialog',name='myUNO',exact=True)
     if auth=='yes':
      account=header.get_by_role('button',name=account_label,exact=True)
      await account.focus();await page.keyboard.press('Enter');menu=page.get_by_role('menu');await expect(menu).to_be_visible()
      await page.wait_for_function('(e)=>getComputedStyle(e).opacity==="1" && !e.getAnimations().some(a=>a.playState==="running")',arg=await menu.element_handle())
      await page.keyboard.press('ArrowDown');assert await menu.evaluate('(e)=>e.contains(document.activeElement)'), 'Keyboard focus left account menu'
      await expect(surface).not_to_be_visible()
      row['menuTargetMetrics']=await menu.locator('[role=menuitem]').evaluate_all('(es)=>es.map(e=>({height:e.getBoundingClientRect().height,minHeight:getComputedStyle(e).minHeight}))');assert all(e['height']>=44 for e in row['menuTargetMetrics']), row['menuTargetMetrics']
      settings={'ru':'Настройки','en':'Settings','th':'การตั้งค่า'}[lang]
      owner={'ru':'Кабинет собственника','en':'Owner portal','th':'พอร์ทัลเจ้าของ'}[lang]
      await expect(menu.get_by_role('menuitem',name=settings,exact=True)).to_be_visible()
      await expect(menu.get_by_text(owner,exact=True)).to_be_visible()
      await expect(menu.get_by_role('menuitem',name=service,exact=True)).to_have_count(0)
      await expect(menu.get_by_role('menuitem',name=cart,exact=True)).to_have_count(0)
      await page.screenshot(path=str(OUT/f'{prefix}-account-open.png'))
      await page.keyboard.press('Escape');await expect(menu).not_to_be_visible();await expect(account).to_be_focused()
      if crowded:
       # Capture the trigger before Radix's modal hides the header from role queries.
       account_box=await account.bounding_box(timeout=3000);assert account_box,'Closed account trigger unavailable'
       await account.click();await expect(menu).to_be_visible()
       await page.wait_for_function('(e)=>getComputedStyle(e).opacity==="1" && !e.getAnimations().some(a=>a.playState==="running")',arg=await menu.element_handle())
       settings_item=menu.get_by_role('menuitem',name=settings,exact=True)
       profile=menu.get_by_role('menuitem',name={'ru':'Профиль','en':'Profile','th':'โปรไฟล์'}[lang],exact=True)
       close_account=menu.get_by_role('menuitem',name={'ru':'Закрыть меню аккаунта','en':'Close account menu','th':'ปิดเมนูบัญชี'}[lang],exact=True)
       logout=menu.get_by_role('menuitem',name={'ru':'Выйти','en':'Log out','th':'ออกจากระบบ'}[lang],exact=True)
       await expect(menu.get_by_text(owner,exact=True)).to_have_count(1)
       # Bounding boxes, not Playwright visibility, prove we can actually see/click these first rows.
       menu_box=await menu.bounding_box()
       assert menu_box and menu_box['x']>=0 and menu_box['x']+menu_box['width']<=width+1,menu_box
       assert menu_box['y']>=-1 and menu_box['y']+menu_box['height']<=height+1,menu_box
       assert menu_box['y']>=account_box['y']+account_box['height']-1 or menu_box['y']+menu_box['height']<=account_box['y']+1,(menu_box,account_box)
       assert await menu.evaluate('(e)=>e.scrollTop===0 && e.scrollHeight>e.clientHeight'), 'Not a real scroll fixture'
       for item in [profile,settings_item,close_account]:
        box=await item.bounding_box();assert box and box['y']>=menu_box['y'] and box['y']+box['height']<=menu_box['y']+menu_box['height']+1,box
       await logout.scroll_into_view_if_needed()
       box=await logout.bounding_box();assert box and box['y']+box['height']<=menu_box['y']+menu_box['height']+1,box
       close_box=await close_account.bounding_box();assert close_box and abs(close_box['y']-menu_box['y'])<=2,close_box
       await close_account.click();await expect(menu).not_to_be_visible();await expect(account).to_be_focused()
       await account.click();await settings_item.click();await expect(page.locator('#route')).to_have_text('/profile/settings')
       await page.go_back(wait_until='domcontentloaded');await expect(trigger).to_be_visible()
       row['crowdedAccount']={'height':height,'settingsBeforeScroll':True,'logoutReachable':True,'explicitClose':True}
     await trigger.click();await expect(surface).to_be_visible();await expect(page.get_by_role('menu')).not_to_be_visible()
     await expect(surface.get_by_role('link',name=service,exact=True)).to_be_visible()
     await expect(surface.get_by_role('link',name=cart,exact=True)).to_be_visible()
     prefs=surface.get_by_test_id('global-preferences-controls');await expect(prefs).to_be_visible();assert await prefs.locator('button').count()==3
     holiday=surface.locator('a[href="/property/search?mode=rent&tenancy=short"]');await expect(holiday).to_be_visible()
     await expect(surface.locator('a[href="/property/buy"]')).to_be_visible()
     partners=surface.locator('details.consumer-task-partners');await expect(partners).not_to_have_attribute('open','')
     await partners.locator('summary').focus();await page.keyboard.press('Enter');await expect(partners).to_have_attribute('open','')
     partner_hrefs=await partners.locator('a').evaluate_all('(as)=>as.map(a=>a.getAttribute("href"))')
     expected_partners=['/list-with-us','/for-owners','/for-developers','/for-local-services','/list-with-us?offer=experience','/for-management-companies']
     assert sorted(partner_hrefs)==sorted(expected_partners), {'partnerDestinations':partner_hrefs}
     await expect(partners.locator('a[href="/list-with-us"]')).to_be_visible()
     await expect(partners.locator('a[href="/for-owners"]')).to_be_visible()
     await page.keyboard.press('Enter');await expect(partners).not_to_have_attribute('open','')
     close=surface.get_by_role('button',name={'ru':'Закрыть меню','en':'Close menu','th':'ปิดเมนู'}[lang],exact=True)
     body=surface.locator('.consumer-task-menu-body');await body.evaluate('(e)=>e.scrollTop=e.scrollHeight')
     closeBox=await close.bounding_box();assert closeBox and closeBox['y']>=0 and closeBox['y']+closeBox['height']<=height,closeBox
     await body.evaluate('(e)=>e.scrollTop=0')
     sign=surface.get_by_role('link',name={'ru':'Войти','en':'Sign in','th':'เข้าสู่ระบบ'}[lang],exact=True)
     if auth=='no':
      href=await sign.get_attribute('href');assert 'redirect=' in href and '%23offers' in href,href
     else:
      await expect(sign).to_have_count(0)
      await expect(surface.get_by_role('link',name=settings,exact=True)).to_have_count(0)
      await expect(surface.get_by_text(owner,exact=True)).to_have_count(0)
     await page.wait_for_function('(e)=>getComputedStyle(e).opacity===\"1\" && !e.getAnimations().some(a=>a.playState===\"running\")',arg=await surface.element_handle());await page.screenshot(path=str(OUT/f'{prefix}-open.png'))
     if auth=='no' and width==390:
      prefs=surface.get_by_test_id('global-preferences-controls');controls=prefs.locator('button')
      await controls.nth(0).click();await page.get_by_role('menuitem',name='Тёмная' if lang=='ru' else 'Dark',exact=True).click();await expect(surface).to_be_visible()
      await controls.nth(1).click();await page.get_by_role('menuitem',name='English',exact=False).click();await expect(surface).to_be_visible()
      await controls.nth(2).click();currency=page.get_by_role('menuitem',name='USD',exact=False)
      row['currencyLayer']=await currency.evaluate('(e)=>getComputedStyle(e.parentElement).zIndex');assert row['currencyLayer']=='150'
      await currency.click();await expect(surface).to_be_visible();row['preferences']=await page.evaluate('window.fixturePreferences');assert len(row['preferences'])==3,row['preferences'];await page.screenshot(path=str(OUT/f'{prefix}-preferences-updated.png'))
     await page.keyboard.press('Escape');await expect(surface).not_to_be_visible();await expect(trigger).to_be_focused()
     # Reopen with keyboard, navigate cart via real menu/link without invoking any writer.
     await page.keyboard.press('Enter');await expect(surface).to_be_visible();await page.keyboard.press('Tab');assert await surface.evaluate('(e)=>e.contains(document.activeElement)'), 'Keyboard focus left public navigation';await surface.get_by_role('link',name=cart,exact=True).click();await expect(page.locator('#route')).to_have_text('/cart')
    else:
     await expect(header.locator('.consumer-nav')).to_be_visible();await expect(header.get_by_test_id('global-preferences-controls')).to_be_visible()
     if lang=='en' and not overlay:
      await header.get_by_test_id('global-preferences-controls').locator('button').nth(2).click();currency=page.get_by_role('menuitem',name='USD',exact=False);row['currencyLayer']=await currency.evaluate('(e)=>getComputedStyle(e.parentElement).zIndex');assert row['currencyLayer']=='150';await currency.click();assert 'currency:USD' in await page.evaluate('window.fixturePreferences')
    assert not errors and not blocked,(errors,blocked);assert not await page.evaluate('window.fixtureWrites');row['outcome']='PASS'
   except Exception as e:
    row['error']=str(e);row['traceback']=traceback.format_exc();row['errors']=errors;row['blocked']=blocked;await page.screenshot(path=str(OUT/f'{prefix}-FAIL.png'))
   finally:
    rows.append(row);print(json.dumps(row,ensure_ascii=False),flush=True);await context.close();(OUT/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
  await browser.close()
 if not BASELINE:assert len(rows)==(3 if '--recovery-only' in sys.argv else 79) and all(r['outcome']=='PASS' for r in rows),[(r['case'],r.get('error')) for r in rows if r['outcome']!='PASS']
asyncio.run(main())
