from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "test-output"
OUTPUT.mkdir(exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    errors = []

    page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
    page.on("console", lambda message: errors.append(f"console:{message.type}:{message.text}") if message.type == "error" else None)
    page.on("pageerror", lambda error: errors.append(f"page:{error}"))
    page.goto("http://127.0.0.1:4173")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(900)
    assert page.locator("#inputView").is_visible()
    assert page.locator("h1").inner_text().replace("\n", "") == "愿有所指心有所安"
    assert page.locator("#privacyMode").count() == 0
    assert page.locator("label[for='wishInput']").inner_text() == "祈愿"
    assert page.locator("#wishInput").get_attribute("placeholder") == "希望能够中500万"
    page.screenshot(path=str(OUTPUT / "wishlint-home-desktop.png"), full_page=True)

    page.locator("#wishInput").fill("希望我今年暴富")
    page.locator("#auditButton").click()
    assert page.locator("#auditView").is_visible()
    assert page.locator(".scenario-panel").count() == 0
    question_count = page.locator(".question-card").count()
    assert 1 <= question_count <= 3
    first_question = page.locator(".question-card").first.locator("h4").inner_text()
    assert "财富" in first_question
    assert page.locator(".question-card").first.locator(".custom-answer").get_attribute("placeholder") != "或者写下你的答案……"
    for card in page.locator(".question-card").all():
        card.locator(".answer-chip").first.click()
    assert page.locator("#compileButton").is_enabled()
    page.locator("#compileButton").click()
    assert page.locator("#resultView").is_visible()
    page.wait_for_timeout(700)
    assert len(page.locator("#finalPrayer").input_value()) >= 60
    assert page.locator(".safeguard-tag").count() >= 4
    page.locator("#saveWish").click()
    assert page.locator("#archiveCount").inner_text() == "1"
    page.screenshot(path=str(OUTPUT / "wishlint-result-desktop.png"), full_page=True)

    page.locator("#openArchive").click()
    assert page.locator("#archiveDialog").is_visible()
    assert page.locator(".archive-item").count() == 1
    page.locator("#closeArchive").click()

    page.locator("#startOver").click()
    page.locator("#wishInput").fill("希望奶奶活过来")
    page.locator("#auditButton").click()
    grief_prompts = page.locator(".question-card h4").all_inner_texts()
    assert len(grief_prompts) == 3
    assert "奶奶" in grief_prompts[0]
    assert all("何时" not in prompt and "多久" not in prompt and "实现方式" not in prompt for prompt in grief_prompts)
    for card in page.locator(".question-card").all():
        card.locator(".answer-chip").first.click()
    page.locator("#compileButton").click()
    grief_prayer = page.locator("#finalPrayer").input_value()
    assert "奶奶" in grief_prayer and "思念" in grief_prayer
    assert "活过来" not in grief_prayer and "复活" not in grief_prayer
    page.locator("#makeBlessingCard").click()
    assert page.locator("#blessingDialog").is_visible()
    assert page.locator("#plaqueWish").inner_text() == grief_prayer
    assert page.locator("#downloadBlessing").is_visible()
    assert "plaque-arrive" in page.locator("#plaqueHanger").evaluate("node => getComputedStyle(node).animationName")
    page.wait_for_timeout(1200)
    page.screenshot(path=str(OUTPUT / "wishlint-blessing-card-desktop.png"), full_page=False)
    with page.expect_download() as download_info:
        page.locator("#downloadBlessing").click()
    blessing_download = download_info.value
    blessing_file = OUTPUT / "wishlint-blessing-card.png"
    blessing_download.save_as(str(blessing_file))
    assert blessing_file.stat().st_size > 20000
    page.locator("#dismissBlessing").click()
    assert not page.locator("#blessingDialog").is_visible()
    page.set_viewport_size({"width": 813, "height": 731})
    assert page.locator("#saveWish span:first-child").inner_text() == "确认并收藏"
    assert page.locator("#saveWish span:first-child").evaluate("node => node.scrollHeight <= node.clientHeight + 1")
    assert page.locator("#makeBlessingCard span:first-child").inner_text() == "挂上祈愿树"

    mobile = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    mobile.on("console", lambda message: errors.append(f"mobile-console:{message.type}:{message.text}") if message.type == "error" else None)
    mobile.on("pageerror", lambda error: errors.append(f"mobile-page:{error}"))
    mobile.goto("http://127.0.0.1:4173")
    mobile.wait_for_load_state("networkidle")
    mobile.wait_for_timeout(900)
    assert mobile.locator("#inputView").is_visible()
    assert mobile.locator("body").evaluate("node => node.scrollWidth <= window.innerWidth")
    mobile.screenshot(path=str(OUTPUT / "wishlint-home-mobile.png"), full_page=True)

    browser.close()
    if errors:
        raise AssertionError("Browser errors:\n" + "\n".join(errors))
    print(f"WEB_E2E_OK questions={question_count} screenshots={OUTPUT}")
