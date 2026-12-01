"""Actual screen/theme acceptance with synthetic reads; every external request denied."""
import asyncio,json,os,shutil,sys,re
from pathlib import Path
from urllib.parse import urlparse,urlencode
from playwright.async_api import async_playwright
from computed_text_contrast import assert_computed_contrast

OUT=Path(sys.argv[1]);BASELINE='--baseline' in sys.argv
ROLES=['public','pms','admin']
CASES=[(r,l,w,t,v,'normal') for r in ROLES for l in (['ru'] if BASELINE else ['ru','en','th']) for w in [390,1440] for t in ['light','dark'] for v in (['normal'] if BASELINE else ['normal','compact','rebrand'])]
if not BASELINE:
 CASES += [(r,'ru',w,t,'normal','normal') for r in ROLES for w in [320,375,430,768,1920] for t in ['light','dark']]
 CASES += [(r,'ru',390,t,'normal',s) for r in ROLES for t in ['light','dark'] for s in ['loading','error']]
if '--admin-states' in sys.argv:
 CASES=[case for case in CASES if case[0]=='admin' and case[5] in ['loading','error']]

def rgba(value):
 nums=[float(n) for n in re.findall(r'[\d.]+',value)]
 return nums[:3]+[nums[3] if len(nums)>3 else 1]
def composite(top,bottom):return [top[i]*top[3]+bottom[i]*(1-top[3]) for i in range(3)]+[1]
def lum(c):
 a=[v/255 for v in c[:3]];a=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in a]
 return sum(v*k for v,k in zip(a,[.2126,.7152,.0722]))
def contrast(a,b):return (max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05)

async def wait_theme_ready(page, theme):
 # Follow the actual ThemeProvider paint/font contract, not an arbitrary delay.
 await page.wait_for_function("t => document.documentElement.classList.contains(t) && document.documentElement.getAttribute('data-theme-ready') === t",arg=theme,timeout=10000)
 await page.evaluate("""async () => {
   await document.fonts.ready;
   await Promise.all(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {})));
   await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
 }""")

async def main():
 results=[];normal={}
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium'),headless=True,args=['--no-sandbox'])
  for role,lang,width,theme,variant,state in CASES:
   folder=OUT/role;errors=[];blocked=[]
   context=await browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce',service_workers='block')
   await context.add_init_script(f"localStorage.setItem('myuno-theme',{json.dumps(theme)});")
   async def route(r):
    u=urlparse(r.request.url);name='fixture.html' if u.path=='/fixture' else u.path.lstrip('/')
    if name=='variant.css':name=variant+'.css'
    file=(folder/name).resolve()
    if u.netloc=='localhost:8080' and r.request.method=='GET' and file.is_relative_to(folder.resolve()) and file.is_file():await r.fulfill(path=str(file))
    else:blocked.append({'url':r.request.url,'method':r.request.method});await r.abort()
   await context.route('**/*',route)
   page=await context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   row=dict(role=role,lang=lang,width=width,theme=theme,variant=variant,state=state,outcome='FAIL')
   try:
    query={'lang':lang}
    if state!='normal':query['scenario' if role=='admin' else 'state']='one-source-failure' if role=='admin' and state=='error' else state
    await page.goto('http://localhost:8080/fixture?'+urlencode(query),wait_until='networkidle')
    await page.evaluate('(l)=>document.documentElement.lang=l',lang)
    await page.locator('h1').first.wait_for()
    await page.locator('[data-ds-primary]').wait_for()
    await page.evaluate('document.fonts.ready')
    await wait_theme_ready(page,theme)
    assert await page.evaluate('document.documentElement.classList.contains("dark")')==(theme=='dark'),'theme not applied by actual ThemeProvider'
    assert not errors,errors
    assert not blocked,blocked
    if role=='admin' and state=='loading':
     await page.locator('[data-count-state=loading]').first.wait_for()
     assert await page.locator('[data-count-state=ready],[data-count-state=empty]').count()==0,'admin loading fixture resolved to populated data'
     assert await page.evaluate('window.fixtureReads.stats>0'),'loading scenario never started the synthetic read'
     row['stateEvidence']='actual DashboardCount loading markers, no ready/empty counts; synthetic read started and stays pending'
    if role=='admin' and state=='error':
     await page.locator('[data-count-key=pendingProviders][data-count-state=unavailable]').first.wait_for()
     row['stateEvidence']='actual unavailable provider count from synthetic source error'

    metrics=await page.evaluate("""(role)=>{const style=e=>{const s=getComputedStyle(e);return {color:s.color,background:s.backgroundColor,font:s.fontFamily,fontSize:parseFloat(s.fontSize),width:e.getBoundingClientRect().width}};const frame=document.querySelector(role==='public'?'.home-hero-banner':role==='admin'?'[data-testid=dashboard-work-area]>div':'.ds-frame')||document.querySelector('#root>div');const fr=frame.getBoundingClientRect();const section=document.querySelector(role==='public'?'.home-gallery-heading':'.ds-section');const sectionStyle=section?getComputedStyle(section):null;return{section:sectionStyle?{gap:sectionStyle.gap,bottom:sectionStyle.marginBottom,effectiveGap:section.nextElementSibling?section.nextElementSibling.getBoundingClientRect().top-section.getBoundingClientRect().bottom:null,outerPadding:getComputedStyle(section.parentElement).paddingTop}:null,frame:{inset:role==='public'?fr.left:parseFloat(getComputedStyle(frame).paddingLeft),width:fr.width},body:style(document.body),heading:style(document.querySelector('h1')),primary:style(document.querySelector('[data-ds-primary]')),probe:style(document.querySelector('[data-testid=ds-probes]')),statuses:Array.from(document.querySelectorAll('[data-ds-status]')).map(e=>({status:e.dataset.dsStatus,...style(e)})),overflow:document.documentElement.scrollWidth>innerWidth}}""",role)
    assert not metrics['overflow'],'page overflow'
    if role=='public':
     if variant=='normal' and state=='normal':
      targets=[
       ('.home-reference-search .home-search-submit',1,'text'),
       ('.home-reference-search .home-search-refine',1,'text'),
       ('.home-reference-search .home-search-modes button',2,'text'),
       ('.home-reference-search .home-search-modes a',2,'text'),
      ]
      if width<=820:
       targets.append(('.consumer-header .consumer-menu > svg',1,'icon'))
      else:
       nav_count=await page.locator('.consumer-header .consumer-nav a').count()
       assert nav_count>=4, {'missingDesktopNavigation':nav_count}
       targets.extend([
        ('.consumer-header .consumer-nav a',nav_count,'text'),
        ('.consumer-header .consumer-login',1,'text'),
       ])
      row['textContrast']=await assert_computed_contrast(page,targets)
     hero=await page.evaluate("""
      () => {
        const form = document.querySelector('.home-hero-search form');
        const photo = document.querySelector('.home-hero-banner-photo');
        const heading = document.querySelector('.home-hero-banner h1');
        const controls = ['location', 'dates', 'type', 'bedrooms', 'refine', 'submit'];
        const modes = form?.querySelector('.home-search-modes')?.getBoundingClientRect();
        const bounds = form?.getBoundingClientRect();
        return {
          formCount: document.querySelectorAll('.home-hero-search form.home-search').length,
          modeButtons: form ? [...form.querySelectorAll('.home-search-modes button')].map(button => button.getAttribute('aria-pressed')) : [],
          marketplaceLinks: form ? [...form.querySelectorAll('.home-search-modes a')].map(link => link.getAttribute('href')) : [],
          title: Boolean(heading?.textContent?.trim()),
          photoLoaded: Boolean(photo?.complete && photo.naturalWidth > 0),
          durationCount: form?.querySelectorAll('.home-search-duration').length ?? 0,
          modesFit: Boolean(modes && bounds && modes.left >= bounds.left - 1 && modes.right <= bounds.right + 1),
          bottoms: controls.map(control => form?.querySelector('.home-search-' + control)?.getBoundingClientRect().bottom ?? null),
        };
      }
     """)
     assert hero['formCount']==1 and hero['modeButtons']==['true','false'], {'searchModes':hero}
     assert hero['marketplaceLinks']==['/experiences','/discover/services'], {'marketplaceLinks':hero}
     assert hero['title'] and hero['photoLoaded'], {'homepageHero':hero}
     # Accepted 1fb7e3608 removes homepage duration chips; catalogue duration stays separate.
     assert hero['durationCount']==0, {'obsoleteHomepageDuration':hero}
     if width>=1024:
      assert hero['modesFit'], {'searchModesOverflow':hero}
      assert None not in hero['bottoms'], {'missingDesktopControls':hero}
      assert max(hero['bottoms'])-min(hero['bottoms'])<=2, {'desktopSearchAlignment':hero}
    if role in ['pms','admin']:
     h1token=await page.evaluate("""() => {
       const probe = document.createElement('span');
       probe.style.cssText = 'position:absolute;visibility:hidden;font-size:var(--type-h1-size)';
       document.body.append(probe);
       const result = parseFloat(getComputedStyle(probe).fontSize);
       probe.remove();
       return result;
     }""")
     assert abs(metrics['heading']['fontSize']-h1token)<.1,{'canonicalH1':h1token,'actual':metrics['heading']}
    # Real mounted input and existing ThemeProvider, not a CSS-class-only toggle.
    draft=page.get_by_test_id('ds-draft');await draft.fill('Synthetic unsaved value')
    for step in range(2):
     await page.get_by_test_id('ds-theme-toggle').click()
     expected=('dark' if theme=='light' else 'light') if step==0 else theme
     await wait_theme_ready(page,expected)
    assert await draft.input_value()=='Synthetic unsaved value','theme switch lost mounted form state'
    assert await page.evaluate('document.documentElement.classList.contains("dark")')==(theme=='dark')
    restored=await page.evaluate("""() => ({probe:{background:getComputedStyle(document.querySelector('[data-testid=ds-probes]')).backgroundColor},statuses:Array.from(document.querySelectorAll('[data-ds-status]')).map(e=>({status:e.dataset.dsStatus,color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor}))})""")
    for phase,snapshot in [('initial',metrics),('restored',restored)]:
     for status in snapshot['statuses']:
      bg=composite(rgba(status['background']),rgba(snapshot['probe']['background']))
      status['contrast']=round(contrast(rgba(status['color']),bg),2)
      assert status['contrast']>=4.5,{'phase':phase,'statusContrast':status,'probeBackground':snapshot['probe']['background']}
    key=(role,lang,width,theme,state)
    if variant=='normal':normal[key]=metrics
    elif variant=='compact':
     prior=normal[key]
     if role in ['pms','admin']:
      assert 0<metrics['section']['effectiveGap']<prior['section']['effectiveGap'],{'compactionFloor':metrics['section'],'prior':prior['section']}
     else:
      assert metrics['section']['outerPadding']!=prior['section']['outerPadding'],'public section compaction did not propagate'
     assert metrics['heading']['font']==prior['heading']['font'] and metrics['body']['font']==prior['body']['font'],'spacing-only change altered typography'
     assert [(s['status'],s['color']) for s in metrics['statuses']]==[(s['status'],s['color']) for s in prior['statuses']],'spacing-only change altered status colors'
    else:
     prior=normal[key]
     assert metrics['section'] and prior['section'] and metrics['section']!=prior['section'],'section spacing source did not propagate to actual page'
     assert metrics['frame']['inset']>prior['frame']['inset'],'one-source gutter scale did not propagate'
     if role=='pms' and width==1440:assert metrics['frame']['width']<prior['frame']['width'],'named width source did not propagate'
     assert metrics['heading']['font']!=prior['heading']['font'],'display font source did not propagate'
     assert metrics['body']['font']!=prior['body']['font'],'body font source did not propagate'
     assert metrics['body']['background']!=prior['body']['background'] or metrics['primary']['background']!=prior['primary']['background'],'brand hue source did not propagate'
     assert [(s['status'],s['color']) for s in metrics['statuses']]==[(s['status'],s['color']) for s in prior['statuses']],'brand change recolored semantic statuses'
    row['metrics']=metrics
    screenshot=f'{role}-{lang}-{width}-{theme}-{variant}-{state}.png'
    await page.screenshot(path=str(OUT/screenshot))
    row.update(outcome='PASS',screenshot=screenshot)
   except Exception as e:
    row['error']=str(e)
    await page.screenshot(path=str(OUT/f'FAIL-{role}-{lang}-{width}-{theme}-{variant}-{state}.png'))
   row.update(errors=errors,blockedRequests=blocked);results.append(row)
   await context.close()
  await browser.close()
 (OUT/('results-admin-states.json' if '--admin-states' in sys.argv else 'results.json')).write_text(json.dumps({'mode':'isolated actual components, no live business acceptance','fontFidelity':'fallback stacks; external font loading intentionally blocked','cases':results},indent=2,ensure_ascii=False)+'\n')
 failed=[r for r in results if r['outcome']!='PASS'];print(json.dumps({'cases':len(results),'passed':len(results)-len(failed),'failed':len(failed),'failures':[{k:r.get(k) for k in ['role','lang','width','theme','variant','state','error']} for r in failed]},ensure_ascii=False))
 if failed:sys.exit(1)

asyncio.run(main())
