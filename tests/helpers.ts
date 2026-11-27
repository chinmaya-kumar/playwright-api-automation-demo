import { expect, APIRequestContext } from '@playwright/test';
import bookingData from '../test-data/booking.json';

export const BASE_URL = 'https://restful-booker.herokuapp.com';

/** POST /auth → returns a token */
export async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${BASE_URL}/auth`, {
    data: { username: 'admin', password: 'password123' },
  });

  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.token).toEqual(expect.any(String));   // fails clearly if login is broken
  return body.token;
}

/** POST /booking → returns the new bookingid */
export async function createBooking(
  request: APIRequestContext,
  payload: object = bookingData,
): Promise<number> {
  const response = await request.post(`${BASE_URL}/booking`, { data: payload });

  expect(response.status()).toBe(200);

  const body = await response.json();
  return body.bookingid;
}