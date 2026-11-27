import { test, expect } from '@playwright/test';
import { BASE_URL, getToken, createBooking } from './helpers';
import bookingData from '../test-data/booking.json';
import partialData from '../test-data/partial-update-booking.json';

test.describe('Lesson 5 - PATCH (partial update)', () => {
  let token: string;
  let bookingId: number;

  test.beforeEach(async ({ request }) => {
    token = await getToken(request);
    bookingId = await createBooking(request);   // starts as booking.json
  });

  test.afterEach(async ({ request }) => {
    await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });
  });

  // ------------------------------------------------------------
  // 1. PATCH one field with inline payload
  // ------------------------------------------------------------
  test('PATCH one field with inline payload', async ({ request }) => {
    const payload = { additionalneeds: 'Dinner' };

    const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Cookie: `token=${token}`,
      },
    });

    // --- Response code ---
    expect(response.status()).toBe(200);

    // --- Response data ---
    const body = await response.json();
    expect(body.additionalneeds).toBe('Dinner');            // changed
    expect(body.firstname).toBe(bookingData.firstname);     // unchanged
    expect(body.totalprice).toBe(bookingData.totalprice);   // unchanged

    // Strongest check: the result is the original with ONLY that one field changed
    expect(body).toEqual({ ...bookingData, additionalneeds: 'Dinner' });
  });

  // ------------------------------------------------------------
  // 2. PATCH with JSON file payload
  // ------------------------------------------------------------
  test('PATCH with JSON payload', async ({ request }) => {
    const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: partialData,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.firstname).toBe(partialData.firstname);     // 'Updated'
    expect(body.totalprice).toBe(partialData.totalprice);   // 999
    expect(body.lastname).toBe(bookingData.lastname);       // untouched
    expect(body).toEqual({ ...bookingData, ...partialData });
  });

  // ------------------------------------------------------------
  // 3. PATCH a nested object
  // ------------------------------------------------------------
  test('PATCH booking dates', async ({ request }) => {
    const payload = {
      bookingdates: { checkin: '2027-02-01', checkout: '2027-02-05' },
    };

    const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: payload,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.bookingdates).toEqual(payload.bookingdates);
    expect(body.firstname).toBe(bookingData.firstname);
  });

  // ------------------------------------------------------------
  // 4. PATCH then GET – change is saved
  // ------------------------------------------------------------
  test('PATCH change is saved', async ({ request }) => {
    await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: { depositpaid: false },
      headers: { Cookie: `token=${token}` },
    });

    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(getResponse.status()).toBe(200);

    const body = await getResponse.json();
    expect(body.depositpaid).toBe(false);
  });

  // ------------------------------------------------------------
  // 5. Negative – no token
  // ------------------------------------------------------------
  test('PATCH without token returns 403', async ({ request }) => {
    const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: { firstname: 'Hacker' },
    });

    expect(response.status()).toBe(403);

    // Data must be unchanged
    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    const body = await getResponse.json();
    expect(body.firstname).toBe(bookingData.firstname);
  });
});