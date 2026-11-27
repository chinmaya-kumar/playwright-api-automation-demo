import { test, expect } from '@playwright/test';
import { BASE_URL, getToken, createBooking } from './helpers';
import bookingData from '../test-data/booking.json';
import updateData from '../test-data/update-booking.json';

test.describe('Lesson 4 - PUT (full update)', () => {
  let token: string;
  let bookingId: number;

  test.beforeEach(async ({ request }) => {
    token = await getToken(request);
    bookingId = await createBooking(request);   // starts as booking.json (Jim Brown)
  });

  test.afterEach(async ({ request }) => {
    await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });
  });

  // ------------------------------------------------------------
  // 1. PUT with inline payload
  // ------------------------------------------------------------
  test('PUT with inline payload', async ({ request }) => {
    const payload = {
      firstname: 'Ravi',
      lastname: 'Das',
      totalprice: 3000,
      depositpaid: true,
      bookingdates: { checkin: '2027-01-01', checkout: '2027-01-10' },
      additionalneeds: 'Dinner',
    };

    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Cookie: `token=${token}`,
      },
    });

    // --- Response code ---
    expect(response.status()).toBe(200);
    expect(response.ok()).toBeTruthy();

    // --- Response data: the response is the updated booking ---
    const body = await response.json();
    expect(body).toEqual(payload);
    expect(body.firstname).toBe('Ravi');
    expect(body.bookingdates.checkout).toBe('2027-01-10');

    // --- Verify with GET that the change was saved ---
    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(await getResponse.json()).toEqual(payload);
  });

  // ------------------------------------------------------------
  // 2. PUT with JSON file payload
  // ------------------------------------------------------------
  test('PUT with JSON payload', async ({ request }) => {
    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: updateData,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toEqual(updateData);
    expect(body.firstname).not.toBe(bookingData.firstname);   // really changed from the original
  });

  // ------------------------------------------------------------
  // 3. PUT with JSON payload + inline override
  // ------------------------------------------------------------
  test('PUT with JSON payload and override', async ({ request }) => {
    const payload = { ...updateData, totalprice: 5000 };

    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: payload,
      headers: { Cookie: `token=${token}` },
    });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.totalprice).toBe(5000);                    // overridden
    expect(body.lastname).toBe(updateData.lastname);       // from the file
  });

  // ------------------------------------------------------------
  // 4. PUT with Basic auth instead of a token
  // ------------------------------------------------------------
  test('PUT with Basic auth', async ({ request }) => {
    const basic = Buffer.from('admin:password123').toString('base64');

    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: updateData,
      headers: { Authorization: `Basic ${basic}` },
    });

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(updateData);
  });

  // ------------------------------------------------------------
  // 5. Negative – no token
  // ------------------------------------------------------------
  test('PUT without token returns 403', async ({ request }) => {
    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: updateData,
      // no auth header
    });

    // --- Response code ---
    expect(response.status()).toBe(403);
    expect(response.statusText()).toBe('Forbidden');
    expect(await response.text()).toBe('Forbidden');

    // --- Data must be unchanged ---
    const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(await getResponse.json()).toEqual(bookingData);
  });

  // ------------------------------------------------------------
  // 6. Negative – wrong token
  // ------------------------------------------------------------
  test('PUT with invalid token returns 403', async ({ request }) => {
    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: updateData,
      headers: { Cookie: 'token=invalid-token-123' },
    });

    expect(response.status()).toBe(403);
  });

  // ------------------------------------------------------------
  // 7. Negative – PUT with missing fields
  // ------------------------------------------------------------
  test('PUT with only some fields is rejected', async ({ request }) => {
    const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
      data: { firstname: 'OnlyName' },   // PUT needs ALL fields
      headers: { Cookie: `token=${token}` },
    });

    console.log('PUT partial body status:', response.status());
    expect(response.ok()).toBeFalsy();
  });
});