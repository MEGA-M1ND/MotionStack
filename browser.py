import os
base=os.getenv('BASE_URL','http://localhost:5173')
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1050})
 page.set_default_timeout(5000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base,wait_until='networkidle')
 def shot(name):
  page.wait_for_timeout(300)
  page.screenshot(path='screenshots/'+name+'.png')
 shot('home')
 page.locator('[title=Pause]').click()
 page.locator('[title=Next]').click()
 assert 'STEP 2' in page.locator('.caption').inner_text()
 page.locator('[title=Play]').click()
 page.locator('textarea').fill('Explain how a load balancer distributes requests between four servers. Allow me to disable a server and observe the result.')
 def click(text):page.get_by_text(text,exact=True).first.click()
 click('Generate animation')
 page.wait_for_url('**/studio/*')
 page.wait_for_timeout(1300)
 assert page.locator('.worker').count()==4
 page.locator('.worker').nth(1).click()
 shot('studio')
 page.locator('[title=Undo]').click()
 assert 'Restore' not in page.locator('.worker').nth(1).inner_text()
 page.locator('[title=Redo]').click()
 assert 'Restore' in page.locator('.worker').nth(1).inner_text()
 page.locator('g[aria-label=Clients]').click()
 assert page.locator('.inspect').is_visible()
 page.locator('[aria-label=Close]').click()
 click('Connections')
 source=page.get_by_label('From component')
 dest=page.get_by_label('To component')
 source.select_option('n1')
 dest.select_option('n2')
 click('Disconnect')
 assert page.locator('[data-link=n1-n2]').count()==0
 assert 'Unlinked' in page.locator('.worker').first.inner_text()
 page.locator('[title=Undo]').click()
 assert page.locator('[data-link=n1-n2]').count()==1
 page.locator('[title=Redo]').click()
 click('Reconnect')
 assert page.locator('[data-link=n1-n2]').count()==1
 source.select_option('n4')
 dest.select_option('n0')
 page.locator('[name=label]').fill('Response')
 page.locator('[name=start]').fill('20')
 page.locator('[name=end]').fill('80')
 click('Connect')
 click('Response · 20–80% · Edit')
 page.locator('[name=start]').fill('95')
 click('Update transfer')
 assert page.locator('.wiring [role=alert]').is_visible()
 page.locator('[name=start]').fill('25')
 click('Update transfer')
 assert page.get_by_text('Response · 25–80% · Edit',exact=True).is_visible()
 page.locator('[aria-label=Timeline]').press('Home')
 assert page.locator('[data-link=n4-n0]').get_attribute('data-live')=='false'
 page.locator('[aria-label=Timeline]').evaluate("""el=>{
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'15')
 el.dispatchEvent(new Event('input',{bubbles:true}))
 }""")
 assert page.locator('[data-link=n4-n0]').get_attribute('data-live')=='true'
 page.evaluate('window.scrollTo(0,0)')
 shot('connections')
 click('Connections')
 page.locator('.edit input').fill('Add another server')
 click('Apply')
 assert page.locator('.worker').count()==5
 assert page.locator('[data-link=n4-n0]').count()==1
 page.locator('input[type=number]').nth(1).fill('12')
 click('Save')
 page.reload(wait_until='networkidle')
 assert page.locator('.worker').count()==5
 assert page.locator('[data-link=n4-n0]').count()==1
 assert page.locator('input[type=number]').nth(1).input_value()=='12'
 page.locator('[title=Replay]').click()
 click('Export')
 for fmt in ['JSON','PNG','SVG']:
  with page.expect_download() as event:click(fmt)
  if fmt=='JSON':
   import json
   project=event.value.path().read_bytes()
   assert json.loads(project)['count']==5
   assert json.loads(project)['connections'][0]['label']=='Response'
  elif fmt=='SVG':
   import xml.etree.ElementTree as ET
   ET.parse(event.value.path())
  else:assert event.value.path().read_bytes().startswith(b'\x89PNG')
  print(fmt,event.value.path().stat().st_size)
 page.locator('.dialog button').first.click()
 if os.getenv('TEST_SHARING')=='yes':
  click('Share')
  click('Create public link')
  link=page.locator('.dialog input').first.input_value()
  page.goto(link,wait_until='networkidle')
  assert page.locator('.worker').count()==5
  assert page.locator('[data-link=n4-n0]').count()==1
  shot('player')
  page.goto(link.replace('/share/','/embed/'),wait_until='networkidle')
  assert page.locator('.worker').count()==5
  assert page.locator('[data-link=n4-n0]').count()==1
 page.goto(base+'/projects',wait_until='networkidle')
 page.locator('input[type=file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':project})
 page.wait_for_url('**/studio/*')
 assert page.locator('.worker').count()==5
 assert page.locator('[data-link=n4-n0]').count()==1
 if os.getenv('TEST_SHARING')=='yes':
  click('Share')
  click('Revoke')
  page.get_by_text('Revoke',exact=True).wait_for(state='hidden')
  page.goto(link,wait_until='networkidle')
  assert 'revoked' in page.locator('body').inner_text()
 for path in ['discover','templates','learn','docs','settings','pricing','settings/usage','create','play/web','play/agent','play/cache','play/queue','play/rag']:
  page.goto(base+'/'+path)
  page.locator('#root > *').first.wait_for()
 page.set_viewport_size({'width':390,'height':844})
 page.goto(base,wait_until='networkidle')
 shot('mobile')
 assert page.evaluate('document.documentElement.scrollWidth')<=390
 page.goto(base+'/studio/load',wait_until='networkidle')
 click('Connections')
 page.get_by_label('To component').select_option('n2')
 page.evaluate('window.scrollTo(0,0)')
 shot('mobile-connections')
 assert page.evaluate('document.documentElement.scrollWidth')<=390
 assert not errors,errors
