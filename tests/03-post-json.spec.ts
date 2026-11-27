import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

// WAY 1: import the JSON file directly
import bookingData from '../test-data/booking.json';

const BASE_URL = 'https://restful-booker.herokuapp.com';

// WAY 2: helper that reads a JSON file from disk
function readJson(fileName: string) {
  const filePath = path.join(__dirname, '../test-data', fileName);
  const text = fs.readFileSync(filePath, 'utf-8');   // read the file as text
  return JSON.parse(text);                           // convert text → object
}

test.describe('Lesson 3 - POST with JSON file payload', () => {

  // ------------------------------------------------------------
  // 1. WAY 1 – imported JSON
  // ------------------------------------------------------------
  test('POST using imported JSON payload', async ({ request }) => {
    const response = await request.post(`${BASE_URL}/booking`, {
      data: bookingData,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    // --- Response code assertions ---
    expect(response.status()).toBe(200);
    expect(response.ok()).toBeTruthy();

    // --- Response data assertions ---
    const body = await response.json();
    expect(body.bookingid).toEqual(expect.any(Number));
    expect(body.booking).toEqual(bookingData);              // whole object equals the file
    expect(body.booking.firstname).toBe(bookingData.firstname);
    expect(body.booking.bookingdates.checkin).toBe(bookingData.bookingdates.checkin);
  });

  // ------------------------------------------------------------
  // 2. WAY 2 – read JSON with fs
  // ------------------------------------------------------------
  test('POST using JSON payload read with fs', async ({ request }) => {
    const payload = readJson('booking.json');

    const response = await request.post(`${BASE_URL}/booking`, { data: payload });

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.booking).toEqual(payload);
  });

  // ------------------------------------------------------------
  // 3. JSON payload + override top-level fields
  // ------------------------------------------------------------
  test('POST using JSON payload with overridden fields', async ({ request }) => {
    const payload = {
      ...bookingData,          // copy everything from the file
      firstname: 'Ravi',       // then replace these values
      totalprice: 2500,
    };

    const response = await request.post(`${BASE_URL}/booking`, { data: payload });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.booking.firstname).toBe('Ravi');             // overridden
    expect(body.booking.totalprice).toBe(2500);              // overridden
    expect(body.booking.lastname).toBe(bookingData.lastname); // kept from file
  });

  // ------------------------------------------------------------
  // 4. JSON payload + override a NESTED field
  // ------------------------------------------------------------
  test('POST using JSON payload with overridden nested field', async ({ request }) => {
    const payload = {
      ...bookingData,
      bookingdates: {
        ...bookingData.bookingdates,   // keep checkin from the file
        checkout: '2026-12-20',        // change only checkout
      },
    };

    const response = await request.post(`${BASE_URL}/booking`, { data: payload });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.booking.bookingdates.checkin).toBe(bookingData.bookingdates.checkin);
    expect(body.booking.bookingdates.checkout).toBe('2026-12-20');
  });

  // ------------------------------------------------------------
  // 5. POST from JSON → GET to verify it was saved
  // ------------------------------------------------------------
  test('POST from JSON then GET returns the same data', async ({ request }) => {
    const postResponse = await request.post(`${BASE_URL}/booking`, { data: bookingData });
    expect(postResponse.status()).toBe(200);
    const { bookingid } = await postResponse.json();

    const getResponse = await request.get(`${BASE_URL}/booking/${bookingid}`);
    expect(getResponse.status()).toBe(200);
    expect(await getResponse.json()).toEqual(bookingData);
  });

  // ------------------------------------------------------------
  // 6. Negative – invalid payload from a JSON file
  // ------------------------------------------------------------
  test('POST with invalid JSON payload fails', async ({ request }) => {
    const payload = readJson('invalid-booking.json');

    const response = await request.post(`${BASE_URL}/booking`, { data: payload });

    // Restful-Booker returns 500; a well-designed API would return 400
    expect(response.status()).toBe(500);
    expect(response.ok()).toBeFalsy();
  });
});