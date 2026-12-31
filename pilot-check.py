from playwright.sync_api import sync_playwright,expect
import json
base='http://127.0.0.1:5261'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page()
 p.set_default_timeout(6500)
 errors=[]
 p.on('request',lambda r:errors.append('unexpected request') if not r.url.startswith(base) or r.method!='GET' else None)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(base+'/review')
 sources=set()
 for i in range(3):
  p.locator("summary").click()
  video=p.locator("video")
  sources.add(video.get_attribute("src"))
  video.evaluate("(v)=>v.load()")
  expect(video).to_have_js_property("duration",60 if "landscape" in video.get_attribute("src") else 54)
  if i<2:p.get_by_role('button',name='Next',exact=True).click()
 assert len(sources)==3
 for label in ['Food delivery','Coding assistant','Online order']:
  p.goto(base)
  for name in [label,'Generate animation','Export']:
   p.get_by_role('button',name=name,exact=True).first.click()
  with p.expect_download() as d:p.get_by_role('button',name='Save project JSON').click()
  assert json.loads(d.value.path().read_text())['version']==3
  p.reload()
  p.locator('.chapters').wait_for()
 assert not errors,errors
 print("Extracted pilot passed all three movie loads, project creations, local reloads and JSON exports. Loopback requests only.")
