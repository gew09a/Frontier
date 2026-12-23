import { expect, test } from '@playwright/test';
import { join, read, watchErrors } from './helpers.ts';

/** Commands as somebody types them: Enter, the words, Enter. The chat box once swallowed all of them. */
test('what one types into the chat happens', { tag: '@smoke' }, async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page), type = async (text: string): Promise<void> => { await page.keyboard.press('Enter'); await expect(page.locator('.chat__input')).toBeFocused(); await page.keyboard.type(text); await page.keyboard.press('Enter'); };
  await join(page, { classId: 'mage', name: 'Tilly', scene: 'briarvale' });
  await type('/level 7'); await expect.poll(() => read(page, (d) => d.player!.level)).toBe(7);
  await type('/coins 500'); await expect.poll(() => read(page, (d) => d.inventory!.coins)).toBeGreaterThanOrEqual(500);
  await type('/nonsense'); await expect(page.locator('#ui')).toContainText('There is no /nonsense');
  await type('/ready 12'); await expect.poll(() => read(page, (d) => `${d.zone} ${d.player!.level}`), { timeout: 150_000 }).toBe('continent 12');
  expect(errors).toEqual([]);
});
