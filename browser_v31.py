import json,os
from playwright.sync_api import sync_playwright,expect
base=os.getenv("BASE_URL","http://localhost:5241")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path="/usr/bin/chromium")
 p=b.new_page(viewport={"width":1440,"height":1000})
 p.set_default_timeout(7000)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("request",lambda r:errors.append(r.url) if not r.url.startswith(base) and r.url.startswith('http') else None)
 def click(x):p.get_by_role("button",name=x,exact=True).first.click()
 p.goto(base+"/review",wait_until="networkidle")
 assert "AI story" not in p.locator("main").inner_text()
 p.locator("summary").click()
 p.locator("video").evaluate("(v)=>v.load()")
 p.wait_for_function("document.querySelector('video').readyState>=1")
 p.locator("summary").click()
 click("Play")
 p.wait_for_timeout(450)
 click("Pause")
 p.locator("input[type=file]").set_input_files("evaluation/v31/local.json")
 expect(p.get_by_text("1 / 8",exact=True)).to_be_visible()
 expect(p.locator("canvas")).to_have_count(1)
 p.evaluate("window.scrollTo(0,0)")
 p.screenshot(path="screenshots/v31-review.png")
 p.set_viewport_size({"width":390,"height":844})
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.screenshot(path="screenshots/v31-review-mobile.png")
 p.set_viewport_size({"width":1440,"height":1000})
 # Temporary form controls test only. No reviewer data is saved.
 click("Submit scores")
 expect(p.get_by_text("Saved · Local")).to_have_count(0)
 for select in p.locator("fieldset select").all():select.select_option(index=1)
 p.get_by_label("Feedback").fill("=TEST, UI fixture only")
 click("Submit scores")
 expect(p.get_by_text("Saved · Local")).to_be_visible()
 for fmt in ["CSV","JSON"]:
  with p.expect_download() as d:click("Export "+fmt)
  raw=d.value.path().read_text()
  assert "UI fixture only" in raw
  if fmt=="CSV":assert "'=TEST" in raw
  else:assert json.loads(raw)[0]["method"]=="A"
  d.value.delete()
 if os.getenv("CHECK_DEV")=="yes":
  p.goto(base,wait_until="networkidle")
  p.locator("textarea").fill("Explain how a food delivery app works.")
  click("Generate animation")
  p.wait_for_url("**/studio/*")
  p.get_by_text("Local diagnostics",exact=True).click()
  click("Mark acceptable")
  p.get_by_text("Local diagnostics",exact=True).click()
  p.locator("textarea[name=line]").fill("Maya selects dinner from the menu.")
  click("Save scene")
  click("Play")
  p.wait_for_timeout(350)
  click("Pause")
  click("Export")
  with p.expect_download() as d:click("Save project JSON")
  d.value.delete()
  p.wait_for_timeout(200)
  p.get_by_text("Local diagnostics",exact=True).click()
  diag=json.loads(p.locator("pre").inner_text())
  assert diag["authored"] and diag["estimatedINR"]==0 and diag["manualEdits"]==1 and diag["exportsMs"] and diag["acceptableMs"] and diag["previewMs"],diag
  diag["testOnly"]="Automated timing fixture. The acceptance click tests instrumentation only."
  open("evaluation/v31/workflow.json","w").write(json.dumps(diag,indent=2))
  p.goto(base,wait_until="networkidle")
  click("Story")
  p.locator("textarea").fill("What is a quasar?")
  click("Generate animation")
  p.get_by_text("Local diagnostics",exact=True).click()
  assert json.loads(p.locator("pre").inner_text())["failures"]==1
 assert not errors,errors
 print("Blind playback, required ratings, temporary export round trip and mobile width passed")
