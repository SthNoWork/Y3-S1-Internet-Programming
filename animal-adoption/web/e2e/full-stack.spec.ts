import { expect, test, type Page } from '@playwright/test'

test.use({ channel: 'msedge' })

function attachErrorListeners(page: Page, allowExpected4xx = false) {
  const pageErrors: string[] = []
  const serverErrors: string[] = []
  const consoleErrors: string[] = []

  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`)
    }
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text()
      if (allowExpected4xx && /401|404|status of 4/.test(text)) return
      consoleErrors.push(text)
    }
  })

  return { pageErrors, serverErrors, consoleErrors }
}

test.describe.serial('Paw Finder Full-Stack E2E', () => {
  test('1. Public navigation, search filters, map, and account views', async ({ page }) => {
    const errs = attachErrorListeners(page, true)

    // Root redirect -> /home
    await page.goto('/')
    await expect(page).toHaveURL(/\/home$/)
    await expect(page.locator('.animal-card').first()).toBeVisible()

    // Guest NavHeader links
    const nav = page.getByRole('navigation')
    await expect(nav.getByRole('link', { name: 'Home' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Search' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Map' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Log In' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Sign Up' })).toBeVisible()
    await expect(nav.getByRole('link', { name: 'Manage' })).toBeHidden()
    await expect(nav.getByRole('button', { name: 'Log Out' })).toBeHidden()

    // No horizontal overflow on /home
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    )
    expect(hasOverflow).toBe(false)

    // Search view filters
    await nav.getByRole('link', { name: 'Search' }).click()
    await expect(page).toHaveURL(/\/search$/)
    const searchInput = page.getByPlaceholder(/Search by animal name/i)
    await searchInput.fill('Bella')
    await expect(page.locator('.animal-card', { hasText: 'Bella' })).toBeVisible()

    await searchInput.fill('')
    await page.getByRole('button', { name: 'Dog', exact: true }).click()
    await expect(page.locator('.animal-card').first()).toBeVisible()

    await page.getByRole('button', { name: 'Match Any' }).click()
    await page.getByRole('button', { name: 'Active', exact: true }).click()
    await expect(page.locator('.animal-card').first()).toBeVisible()

    await searchInput.fill('zzz_no_match')
    await expect(page.getByText('No animals matched your search criteria.')).toBeVisible()
    await page.locator('.reset-btn').click()
    await expect(page.locator('.animal-card').first()).toBeVisible()

    // Map view + markers + deep link
    await nav.getByRole('link', { name: 'Map' }).click()
    await expect(page).toHaveURL(/\/map$/)
    const mapBox = await page.locator('.map').boundingBox()
    expect(mapBox?.height ?? 0).toBeGreaterThan(100)
    await expect(page.locator('.shelter-pin').first()).toBeVisible()
    await page.locator('.shelter-pin').first().click()
    await expect(page.locator('.shelter-popup')).toBeVisible()
    await expect(page.getByRole('link', { name: /Visit Shelter/i })).toBeVisible()

    await page.goto('/map?accountId=1')
    await expect(page.locator('.shelter-popup')).toContainText('Happy Paws Rescue')

    // Account view (existing + 404)
    await page.goto('/account/1')
    await expect(page.getByText('Happy Paws Rescue')).toBeVisible()
    await expect(page.locator('.animal-card').first()).toBeVisible()

    await page.goto('/account/99999')
    await expect(page.getByRole('heading', { name: 'No Account found!' })).toBeVisible()

    expect(errs.pageErrors).toEqual([])
    expect(errs.serverErrors).toEqual([])
    expect(errs.consoleErrors).toEqual([])
  })

  test('2. Auth validation, route guards, login, and session persistence', async ({ page }) => {
    const errs = attachErrorListeners(page, true)

    // Auth guard blocks /manage when logged out
    await page.goto('/manage')
    await expect(page).toHaveURL(/\/login$/)

    // Signup validation
    await page.goto('/signup')
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByText('Username must be at least 3 characters')).toBeVisible()
    await expect(page.getByText('Please provide a valid email')).toBeVisible()
    await expect(page.getByText('Password must be at least 6 characters')).toBeVisible()

    // Login validation + wrong password + valid login
    await page.goto('/login')
    await page.getByRole('button', { name: 'Log In' }).click()
    await expect(page.getByText('Please provide a valid email')).toBeVisible()
    await expect(page.getByText('Password is required')).toBeVisible()

    await page.getByPlaceholder('Enter your email').fill('contact@happypaws.org')
    await page.getByPlaceholder('Enter your password').fill('wrongpass')
    await page.getByRole('button', { name: 'Log In' }).click()
    await expect(page.getByText('Invalid email or password')).toBeVisible()

    await page.getByPlaceholder('Enter your password').fill('password123')
    await page.getByRole('button', { name: 'Log In' }).click()
    await expect(page).toHaveURL(/\/account$/)
    await expect(page.getByRole('link', { name: 'Manage' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Log Out' })).toBeVisible()

    // Guest guard redirects /login -> /account
    await page.goto('/login')
    await expect(page).toHaveURL(/\/account$/)

    // Session persists on reload
    await page.reload()
    await expect(page.getByRole('button', { name: 'Log Out' })).toBeVisible()

    expect(errs.pageErrors).toEqual([])
    expect(errs.serverErrors).toEqual([])
    expect(errs.consoleErrors).toEqual([])
  })

  test('3. Shelter USER /manage profile edit, map picker, and Animal CRUD', async ({ page }) => {
    const errs = attachErrorListeners(page)

    await page.goto('/login')
    await page.getByPlaceholder('Enter your email').fill('contact@happypaws.org')
    await page.getByPlaceholder('Enter your password').fill('password123')
    await page.getByRole('button', { name: 'Log In' }).click()
    await expect(page).toHaveURL(/\/account$/)

    await page.getByRole('link', { name: 'Manage' }).click()
    await expect(page).toHaveURL(/\/manage$/)
    await expect(page.getByText('Admin: Manage Categories')).toBeHidden()

    // Profile Edit + Map Picker (password left blank)
    await page.locator('main.manage-page > main').getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('button', { name: 'Pick on Map' }).click()
    const pickerBox = await page.locator('.picker-map').boundingBox()
    expect(pickerBox?.height ?? 0).toBeGreaterThan(100)
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeHidden()

    // Empty animal form validation
    await page.getByRole('button', { name: 'Post Animal' }).click()
    await expect(page.getByText('Animal name is required')).toBeVisible()
    await expect(page.getByText('Please select a birth date')).toBeVisible()
    await expect(page.getByText('Description is required')).toBeVisible()
    await expect(page.getByText(/Please specify requirements/)).toBeVisible()

    // Create animal
    await page.getByPlaceholder('Animal Name').fill('TestPup')
    await page.locator('input[type="date"]').fill('2024-05-01')
    await page.getByPlaceholder('Description').fill('Friendly test puppy')
    await page.getByPlaceholder(/Special Requirements/).fill('Needs fenced yard')
    await page.getByRole('button', { name: 'Post Animal' }).click()

    const createdCard = page.locator('.animal-card', { hasText: 'TestPup' })
    await expect(createdCard).toBeVisible()
    await page.reload()
    await expect(page.locator('.animal-card', { hasText: 'TestPup' })).toBeVisible()

    // Edit animal
    await page.locator('.animal-card', { hasText: 'TestPup' }).getByRole('button', { name: 'Edit' }).click()
    await page.getByPlaceholder('Animal Name').fill('TestPupEdited')
    await page.getByRole('button', { name: 'Update Animal' }).click()
    const editedCard = page.locator('.animal-card', { hasText: 'TestPupEdited' })
    await expect(editedCard).toBeVisible()

    // Delete animal (cleanup)
    await editedCard.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.locator('.animal-card', { hasText: 'TestPupEdited' })).toBeHidden()

    // Logout blocks /manage
    await page.getByRole('button', { name: 'Log Out' }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/manage')
    await expect(page).toHaveURL(/\/login$/)

    expect(errs.pageErrors).toEqual([])
    expect(errs.serverErrors).toEqual([])
    expect(errs.consoleErrors).toEqual([])
  })

  test('4. Admin role badge, all listings view, and category management', async ({ page }) => {
    const errs = attachErrorListeners(page)

    await page.goto('/login')
    await page.getByPlaceholder('Enter your email').fill('admin@pawfinder.org')
    await page.getByPlaceholder('Enter your password').fill('admin123')
    await page.getByRole('button', { name: 'Log In' }).click()
    await expect(page).toHaveURL(/\/account$/)

    await expect(page.locator('.role-badge')).toHaveText('Admin')
    await page.getByRole('link', { name: 'Manage' }).click()
    await expect(page).toHaveURL(/\/manage$/)

    // Admin sees animals from multiple shelters (Bella from #1, Milo from #2)
    await expect(page.locator('.animal-card', { hasText: 'Bella' })).toBeVisible()
    await expect(page.locator('.animal-card', { hasText: 'Milo' })).toBeVisible()

    // Admin Category Management (Create + Delete cleanup)
    await expect(page.getByText('Admin: Manage Categories')).toBeVisible()
    await page.getByPlaceholder('New tag name').fill('E2ETestTag')
    await page.getByRole('button', { name: 'Add Tag' }).click()
    const tagChip = page.locator('span.category-item', { hasText: 'E2ETestTag' })
    await expect(tagChip).toBeVisible()
    await tagChip.getByRole('button', { name: '✕' }).click()
    await expect(tagChip).toBeHidden()

    await page.getByRole('button', { name: 'Log Out' }).click()
    await expect(page).toHaveURL(/\/login$/)

    expect(errs.pageErrors).toEqual([])
    expect(errs.serverErrors).toEqual([])
    expect(errs.consoleErrors).toEqual([])
  })
})
