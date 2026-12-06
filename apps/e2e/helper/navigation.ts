import { Locator, Page, expect } from '@playwright/test';

/**
 * On mobile, the user navigation and the widgets live in a drawer that is
 * opened from the navigation bar. Opens it and returns it.
 */
export const openMobileDrawer = async (page: Page) => {
  // Before hydration, the page shows the desktop sidebar (same test id) until it
  // knows it's on mobile: only accept the drawer itself.
  const drawer = page.locator(
    '[data-testid="BaseLayoutSidebar"][role="presentation"]'
  );
  // The closed drawer is faded out and moved out of view, but counts as
  // visible: wait for it to be fully shown. A tap right after loading can be
  // lost: tap again then.
  await expect(async () => {
    if (!(await isShown(drawer))) {
      await page.getByRole('button', { name: 'Nutzermenü öffnen' }).click();
    }
    await expect(drawer).toHaveCSS('opacity', '1', { timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  return drawer;
};

const isShown = async (drawer: Locator) =>
  (await drawer.evaluate((el) => getComputedStyle(el).opacity)) !== '0';

/**
 * Clicks an entry in the avatar menu. Logged-in users use this menu on every
 * viewport; the drawer is only used for logged-out navigation and widgets.
 */
export const clickUserMenuEntry = async (
  page: Page,
  entry: { desktop: string | RegExp }
) => {
  await page.getByTestId('UserMenuButton').click();
  await page.getByRole('menuitem', { name: entry.desktop }).click();
};
