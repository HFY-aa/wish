from playwright.sync_api import sync_playwright

CONFIG = """
window.WISHLINT_CONFIG = Object.freeze({
  apiBaseUrl: 'http://127.0.0.1:4180',
  timeoutMs: 5000,
  credentials: 'include',
  fallbackToLocal: false,
  endpoints: Object.freeze({
    audit: '/v1/wishes/audit', finalize: '/v1/wishes/finalize', confirm: '/v1/wishes/confirm',
    list: '/v1/wishes', delete: '/v1/wishes/{id}'
  })
});
"""

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/config.js", lambda route: route.fulfill(status=200, content_type="text/javascript", body=CONFIG))
    page.goto("http://127.0.0.1:4173")
    page.wait_for_load_state("networkidle")
    assert page.locator("#runtimeBadge").inner_text() == "API 已配置"

    page.locator("#wishInput").fill("希望我今年暴富")
    page.locator("#auditButton").click()
    page.locator("#auditView").wait_for(state="visible")
    assert "模拟 API" in page.locator("#intentSummary").inner_text()
    page.locator(".answer-chip").first.click()
    page.locator("#compileButton").click()
    page.locator("#resultView").wait_for(state="visible")
    assert "模拟 API 生成" in page.locator("#finalPrayer").input_value()

    page.locator("#saveWish").click()
    page.wait_for_function("document.querySelector('#archiveCount').textContent === '1'")
    page.locator("#openArchive").click()
    page.locator(".archive-item").wait_for(state="visible")
    assert page.locator(".archive-item").count() == 1
    assert not errors, "Browser errors: " + " | ".join(errors)
    browser.close()
    print("WEB_API_E2E_OK audit=api finalize=api confirm=api list=api")
