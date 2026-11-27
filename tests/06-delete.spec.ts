import { test, expect } from '@playwright/test';
import { BASE_URL, getToken, createBooking } from './helpers';

test.describe('Lesson 6 - DELETE', () => {
  let token: string;
  let bookingId: number;

  test.beforeEach(async ({ request }) => {
    token = await getToken(request);
    bookingId = await createBooking(request);
  });

  // Cleanup in case a test didn't delete it (a second delete just fails quietly)
  test.afterEach(async ({ request }) => {
    await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });
  });

  // ------------------------------------------------------------
  // 1. DELETE with token
  // ------------------------------------------------------------
  test('DELETE removes the booking', async ({ request }) => {
    const response = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });

    // --- Response code (Restful-Booker quirk: 201 instead of 200/204) ---
    expect(response.status()).toBe(201);
    expect(response.statusText()).toBe('Created');

    // --- Response data: plain text, not JSON ---
    expect(await response.text()).toBe('Created');

    // --- Proof it's gone ---
    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(getResponse.status()).toBe(404);
  });

  // ------------------------------------------------------------
  // 2. DELETE with Basic auth
  // ------------------------------------------------------------
  test('DELETE with Basic auth', async ({ request }) => {
    const basic = Buffer.from('admin:password123').toString('base64');

    const response = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Authorization: `Basic ${basic}` },
    });

    expect(response.status()).toBe(201);
  });

  // ------------------------------------------------------------
  // 3. Negative – no token
  // ------------------------------------------------------------
  test('DELETE without token returns 403 and keeps the booking', async ({ request }) => {
    const response = await request.delete(`${BASE_URL}/booking/${bookingId}`);

    expect(response.status()).toBe(403);
    expect(await response.text()).toBe('Forbidden');

    // Booking must still exist
    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(getResponse.status()).toBe(200);
  });

  // ------------------------------------------------------------
  // 4. Negative – wrong token
  // ------------------------------------------------------------
  test('DELETE with invalid token returns 403', async ({ request }) => {
    const response = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: 'token=invalid-token-123' },
    });

    expect(response.status()).toBe(403);
  });

  // ------------------------------------------------------------
  // 5. Negative – delete the same booking twice
  // ------------------------------------------------------------
  test('DELETE twice – second call fails', async ({ request }) => {
    const headers = { Cookie: `token=${token}` };

    const first = await request.delete(`${BASE_URL}/booking/${bookingId}`, { headers });
    expect(first.status()).toBe(201);

    const second = await request.delete(`${BASE_URL}/booking/${bookingId}`, { headers });
    // Restful-Booker returns 405; a well-designed API would return 404
    expect(second.ok()).toBeFalsy();
    console.log('Second delete status:', second.status());
  });

  // ------------------------------------------------------------
  // 6. Negative – booking that never existed
  // ------------------------------------------------------------
  test('DELETE non-existent booking fails', async ({ request }) => {
    const response = await request.delete(`${BASE_URL}/booking/999999999`, {
      headers: { Cookie: `token=${token}` },
    });

    expect(response.ok()).toBeFalsy();
  });
});