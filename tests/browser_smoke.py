"""Exercise the actual static entrypoint in fresh desktop/mobile browser contexts."""
import os
import sys
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
DUE = "2031-01-03T12:00"


def exercise(browser, mobile):
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 850},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    response = page.goto(URL, wait_until="networkidle")
    assert response.status == 200
    expect(page.get_by_role("heading", name="Smart To-Do List")).to_be_visible()

    title = page.get_by_label("Task name")
    due = page.get_by_label("Due date and time")
    page.get_by_role("button", name="Add task").click()
    expect(page.locator("#error")).to_contain_text("Enter a task name")
    expect(title).to_be_focused()

    title.fill("Example project")
    page.get_by_role("button", name="Add task").click()
    expect(page.locator("#error")).to_contain_text("valid local due date")
    expect(due).to_be_focused()

    due.fill(DUE)
    page.get_by_role("button", name="Add task").click()
    expect(page.locator("#summary")).to_have_text("1 open · 0 completed")

    page.get_by_role("button", name="Edit: Example project").click()
    title.fill("Updated example")
    page.get_by_role("button", name="Save task").click()
    expect(page.locator("#tasks")).to_contain_text("Updated example")
    page.get_by_role("button", name="Complete: Updated example").click()
    expect(page.locator("#summary")).to_have_text("0 open · 1 completed")
    page.get_by_label("Show").select_option("open")
    expect(page.locator("#empty")).to_have_text("No tasks match this filter.")
    page.get_by_label("Show").select_option("completed")
    page.get_by_role("button", name="Reopen: Updated example").click()
    page.get_by_label("Show").select_option("all")
    expect(page.locator("#summary")).to_have_text("1 open · 0 completed")
    page.get_by_role("button", name="Edit: Updated example").click()
    title.fill("Cancelled change")
    page.get_by_role("button", name="Cancel edit").click()
    expect(page.locator("#tasks")).to_contain_text("Updated example")
    page.get_by_role("button", name="Delete: Updated example").click()
    expect(page.locator("#summary")).to_have_text("0 open · 0 completed")
    page.get_by_role("button", name="Undo delete").click()
    expect(page.locator("#tasks")).to_contain_text("Updated example")
    page.reload(wait_until="networkidle")
    expect(page.locator("#tasks")).to_contain_text("Updated example")

    # Migration and XSS-safe rendering: only isolated fictional browser state.
    page.evaluate("""() => localStorage.setItem('tasks', JSON.stringify([
        {text: 'Legacy example', due: '2031-01-03T12:00', completed: true},
        {title: '<img src=x onerror=throw(1)>', due: '2020-01-01T12:00', id: 'legacy-0'},
        {title: 'Invalid saved entry'}
    ]))""")
    page.reload(wait_until="networkidle")
    expect(page.locator("#summary")).to_have_text("1 open · 1 completed")
    expect(page.locator("#tasks")).to_contain_text("Legacy example")
    expect(page.locator("#tasks")).to_contain_text("<img src=x onerror=throw(1)>")
    expect(page.locator("#tasks img")).to_have_count(0)
    expect(page.locator("#storage-warning")).to_contain_text("invalid saved tasks")
    expect(page.locator("#tasks .overdue")).to_have_text("Overdue")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors, errors
    context.close()
    print(f"{'mobile' if mobile else 'desktop'}: create/edit/complete/filter/reopen/cancel/delete/undo/persist/migrate/validate/overflow PASS")


if __name__ == "__main__":
    with sync_playwright() as p:
        options = {"headless": True, "args": ["--no-sandbox"]}
        executable = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE")
        if executable:
            options["executable_path"] = executable
        browser = p.chromium.launch(**options)
        exercise(browser, False)
        exercise(browser, True)
        browser.close()
