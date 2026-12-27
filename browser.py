from playwright.sync_api import sync_playwright
from pathlib import Path
import json, tempfile
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    root=Path('extension').resolve()
    ctx=pw.chromium.launch_persistent_context(tmp,channel='chromium',headless=False,args=[f'--disable-extensions-except={root}',f'--load-extension={root}'],viewport={'width':580,'height':1060})
    p=ctx.new_page()
    p.goto('chrome://extensions/')
    p.wait_for_selector('extensions-item')
    ident=p.locator('extensions-item').first.get_attribute('id')
    p.goto('chrome-extension://'+ident+'/popup.html')
    p.set_default_timeout(5000)
    assert p.evaluate('chrome.runtime.getManifest().name')=='ThreadTide'
    p.click('#demo')
    assert p.locator('#cards button').count()==3
    assert p.locator('#heat button').count()==84
    assert 'Tue 10' in p.inner_text('#cards')
    p.screenshot(path='screens/dark.png')
    p.click('#theme')
    p.select_option('#metric','median')
    p.locator('#cards button').nth(1).click()
    p.locator('#top button').first.click()
    assert '14' in p.inner_text('#selection')
    p.screenshot(path='screens/light.png')
    p.click('#clear')
    p.select_option('#zone','America/New_York')
    p.select_option('#width','1')
    assert p.locator('#heat button').count()==168
    with p.expect_download() as info:
        p.click('#csv')
    assert len(info.value.path().read_text().splitlines())==505
    def mock(route):
        sub=route.request.url.split('/r/')[1].split('/')[0]
        if sub=='limited':
            route.fulfill(status=429,body='limited')
        else:
            route.fulfill(json={'data':{'children':[{'data':{'id':'abcd','score':200,'created_utc':1704067200,'subreddit':sub,'title':'<b>literal</b>'}}],'after':None}})
    p.route('https://www.reddit.com/**',mock)
    p.fill('#subs','example,limited')
    p.click('#scan')
    p.wait_for_function("document.querySelector('#status').textContent.includes('rate limit')")
    assert p.locator('#posts b').count()==0
    assert 'literal' in p.inner_text('#posts')
    assert 'Too few' in p.inner_text('#top')
    p.reload()
    p.wait_for_selector('#posts a')
    assert 'Cached' in p.inner_text('#status')
    p.set_input_files('#file',{'name':'example.json','mimeType':'application/json','buffer':json.dumps({'data':{'children':[{'data':{'subreddit':'example','id':'a','title':'Local post','score':3,'created_utc':1704067200}}]}}).encode()})
    p.wait_for_function("document.querySelector('#stamp').textContent.includes('IMPORTED')")
    assert 'Local post' in p.inner_text('#posts')
    ctx.close()
