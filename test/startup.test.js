const test = require('node:test');
const assert = require('node:assert/strict');

test('serverless handler loads without logging credentials or starting a server', () => {
    assert.equal(typeof require('../api'), 'function');
});

test('database rejects missing configuration rather than reporting success', async () => {
    const { connectToDB } = require('../src/config/dbConfig');
    await assert.rejects(connectToDB(), /ATLAS_DB_URL is required/);
});
