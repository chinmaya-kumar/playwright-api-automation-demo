import { test, expect } from '@playwright/test'

test('Setup test', async({ request })=>{
    const pingResponse = await request.get('https://restful-booker.herokuapp.com/ping');
    expect(pingResponse.status()).toBe(201);

    const bookingResponse = await request.get('https://restful-booker.herokuapp.com/booking');
    expect(bookingResponse.status()).toBe(200);

    // prints only the ids
    const body = await bookingResponse.json();
    const ids = body.map((item:{ bookingid: number })=> item.bookingid);
    // console.log(ids);

    // 3. One per line, using a loop
    for(const item of body) {
        console.log(item.bookingid);
    }

    // 4. As a table in the terminal
    console.table(body);

    // Total records
    console.log(`Total records: ${ids.length}`);

    // 5. Full JSON without "... 100 more items" (useful for long lists)
    // console.log(JSON.stringify(body, null, 2));

});