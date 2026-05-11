import { test, expect } from '@playwright/test';

test.describe('E2E Тестирование Авторизации', () => {

  test('Пользователь может успешно войти и попасть на дашборд', async ({ page }) => {
    await page.goto('http://localhost:5173/login');

    await page.getByLabel(/Email/i).fill('admin@test.com');
    await page.getByLabel(/Пароль/i).fill('123');

    await page.getByRole('button', { name: /Войти/i }).click();

    await expect(page).toHaveURL('http://localhost:5173/dashboard');

    const heading = page.locator('h1');
    await expect(heading).toHaveText('Мои колоды');
  });

});