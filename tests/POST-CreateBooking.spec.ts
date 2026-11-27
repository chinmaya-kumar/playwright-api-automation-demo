import { test, expect } from '@playwright/test';

const BASE_URL = 'https://restful-booker.herokuapp.com';

test.describe('Lesson 2 - POST with inline object payload', () => {

    // ------------------------------------------------------------
    // 1. Basic POST + response code assertions
    // ------------------------------------------------------------
    test('POST creates a booking', async ({ request }) => {
        // --- Inline payload ---
        const payload = {
            firstname: 'Ravi',
            lastname: 'Das',
            totalprice: 1500,
            depositpaid: true,
            bookingdates: {
                checkin: '2026-12-01',
                checkout: '2026-12-05',
            },
            additionalneeds: 'Breakfast',
        };

        const response = await request.post(`${BASE_URL}/booking`, {
            data: payload,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
        });

        // --- Response code assertions ---
        expect(response.status()).toBe(200);   // Restful-Booker returns 200 (many APIs return 201)
        expect(response.ok()).toBeTruthy();
        expect(response.statusText()).toBe('OK');

        // --- Header assertion ---
        expect(response.headers()['content-type']).toContain('application/json');

        const body = await response.json();
        console.log('Created:', body);
    });
    // ------------------------------------------------------------
    // 2. Response data assertions – every style you should know
    // ------------------------------------------------------------
    test('POST returns the created booking data', async ({ request }) => {
        const payload = {
            firstname: 'Anita',
            lastname: 'Sahu',
            totalprice: 2200,
            depositpaid: false,
            bookingdates: {
                checkin: '2026-12-10',
                checkout: '2026-12-15',
            },
            additionalneeds: 'Dinner',
        };

        const response = await request.post(`${BASE_URL}/booking`, { data: payload });
        expect(response.status()).toBe(200);

        const body = await response.json();

        // a) The generated id: we can't know its value, so check its TYPE
        expect(body).toHaveProperty('bookingid');
        expect(typeof body.bookingid).toBe('number');
        expect(body.bookingid).toEqual(expect.any(Number));
        expect(body.bookingid).toBeGreaterThan(0);

        // b) Single fields: exact values
        expect(body.booking.firstname).toBe('Anita');
        expect(body.booking.lastname).toBe('Sahu');
        expect(body.booking.totalprice).toBe(2200);
        expect(body.booking.depositpaid).toBe(false);

        // c) Nested fields
        expect(body.booking.bookingdates.checkin).toBe('2026-12-10');
        expect(body.booking.bookingdates.checkout).toBe('2026-12-15');

        // d) Compare against the payload instead of hard-coding values
        expect(body.booking.firstname).toBe(payload.firstname);

        // e) Whole object at once: the response must equal what we sent
        expect(body.booking).toEqual(payload);

        // f) Partial match: only the fields we list must match
        expect(body.booking).toMatchObject({
            firstname: 'Anita',
            totalprice: 2200,
        });
    });
    // ------------------------------------------------------------
    // 4. Unique data every run (avoids clashes on a shared server)
    // ------------------------------------------------------------
    test('POST with dynamic data', async ({ request }) => {
        const uniqueName = `User${Date.now()}`;   // e.g. User1795750800123

        const payload = {
            firstname: uniqueName,
            lastname: 'Auto',
            totalprice: Math.floor(Math.random() * 1000) + 100,   // random 100–1099
            depositpaid: true,
            bookingdates: {
                checkin: '2027-02-01',
                checkout: '2027-02-03',
            },
        };

        const response = await request.post(`${BASE_URL}/booking`, { data: payload });
        expect(response.status()).toBe(200);

        const body = await response.json();
        expect(body.booking.firstname).toBe(uniqueName);
        expect(body.booking.totalprice).toBe(payload.totalprice);

        // Search by the unique name: exactly our booking should come back
        const searchResponse = await request.get(`${BASE_URL}/booking`, {
            params: { firstname: uniqueName },
        });
        const results = await searchResponse.json();
        expect(results).toHaveLength(1);
        expect(results[0].bookingid).toBe(body.bookingid);
    });
});