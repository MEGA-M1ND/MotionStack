"""Local-only regression checks. No provider requests or publishing."""
import json
import os
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright, expect

base=os.environ.get('BASE_URL','http://localhost:5173')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    context=browser.new_context(reduced_motion='reduce',viewport={'width':1440,'height':1050})
    page=context.new_page()
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.method=='POST' else None)
    def go(path):
        page.goto(base+path,wait_until='networkidle')
    def click(text):
        page.get_by_text(text,exact=True).first.click()
    def command(text):
        page.locator('.edit input').fill(text)
        click('Apply')
    def seek(t):
        page.get_by_label('Timeline').evaluate("""(el,t)=>{
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,t)
        el.dispatchEvent(new Event('input',{bubbles:true}))
        }""",t)
    go('/')
    for bad in ['a drag race','thirteen servers','2.5 servers','A balance sheet']:
        page.locator('textarea').fill(bad)
        click('Generate animation')
        expect(page.get_by_role('alert')).to_be_visible()
        assert page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ms:')).length")==0
    page.locator('textarea').fill('Route 100 requests per second between six servers for 40 seconds')
    click('Generate animation')
    page.wait_for_url('**/studio/*')
    url=page.url
    seek(.09)
    expect(page.locator('.metrics h2').first).to_have_text('9')
    snapshot=page.locator('#diagram').inner_html()
    seek(32.1)
    seek(.09)
    assert snapshot==page.locator('#diagram').inner_html()
    command('rename server 4 Green')
    expect(page.locator('.worker')).to_have_count(6)
    command('disable server 3')
    command('add two servers')
    command('change rate to 55')
    command('remove server 2')
    expect(page.get_by_role('alert')).to_be_visible()
    page.reload(wait_until='networkidle')
    expect(page.locator('.worker')).to_have_count(8)
    expect(page.locator('.worker').nth(2)).to_contain_text('Restore')
    expect(page.locator('g[aria-label="Green 4"]')).to_have_count(1)
    expect(page.locator('input[type=number]').nth(1)).to_have_value('55')
    page.get_by_label('Switch theme').click()
    page.reload(wait_until='networkidle')
    assert page.locator('html').get_attribute('data-theme')=='dark'
    page.screenshot(path='screenshots/audit-dark.png')
    page.get_by_label('Switch theme').click()
    click('Export')
    for fmt in ['JSON','SVG','PNG']:
        with page.expect_download() as out:
            click(fmt)
        content=out.value.path().read_bytes()
        if fmt=='JSON':
            assert json.loads(content)['labels']['n5']=='Green'
        if fmt=='PNG':
            image=Image.open(BytesIO(content))
            image.load()
            assert image.width==2200 and image.convert('L').getextrema()[0]<100
        if fmt=='SVG':
            assert page.evaluate("""async s=>{
             const img=new Image(); img.src=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'}))
             await img.decode();return img.naturalWidth===1100
            }""",content.decode())
        print(fmt,len(content))
    page.keyboard.press('Escape')
    expect(page.locator('.dialog')).to_have_count(0)
    page.evaluate("localStorage.setItem('ms:broken','{')")
    go('/projects')
    expect(page.get_by_role('alert')).to_contain_text('unreadable')
    expect(page.locator('.item')).to_have_count(1)
    page.locator('.item a').click()
    page.wait_for_url(url)
    fresh=browser.new_page()
    fresh.goto(url)
    expect(fresh.locator('body')).to_contain_text('missing local project')
    fresh.close()
    page.set_viewport_size({'width':390,'height':844})
    go('/studio/queue')
    width=page.locator('#diagram').bounding_box()['width']
    page.get_by_title('Zoom out').click()
    assert page.locator('#diagram').bounding_box()['width']<width
    page.get_by_title('Fit diagram to width').click()
    assert page.locator('#diagram').bounding_box()['width']<390
    page.screenshot(path='screenshots/audit-mobile.png')
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    page.set_viewport_size({'width':1440,'height':1050})
    go('/studio/load')
    p=page
    c=p.locator('g[aria-label=Clients]')
    old=c.get_attribute('transform')
    position=c.bounding_box()
    x=position['x']+position['width']/2
    y=position['y']+position['height']/2
    p.mouse.move(x,y)
    p.mouse.down()
    p.mouse.move(x+25,y-42,steps=10)
    p.mouse.up()
    assert old!=c.get_attribute('transform')
    p.get_by_text("Reset layout",exact=True).click()
    assert old==c.get_attribute('transform')
    p.get_by_label('Technical detail').check()
    assert 'Round robin' in p.locator('.caption').inner_text()
    p.get_by_label('Speed',exact=True).select_option('2')
    assert p.get_by_label('Speed',exact=True).input_value()=='2'
    p.get_by_title("Fullscreen").click()
    p.wait_for_function('!!document.fullscreenElement')
    p.get_by_title("Fullscreen").click()
    p.wait_for_function('!document.fullscreenElement')
    p2=p.context.new_page()
    p2.goto(p.url,wait_until='networkidle')
    p.locator('.worker').first.click()
    p2.locator('.worker').nth(1).click()
    assert 'another tab' in p2.locator('[role=alert]').inner_text()
    assert not errors, errors
    print("Browser audit passed")
