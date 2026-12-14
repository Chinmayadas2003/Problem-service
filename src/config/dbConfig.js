const mongoose = require('mongoose');
const { ATLAS_DB_URL } = require('./server.config');
let pending;
async function connectToDB() {
    if (mongoose.connection.readyState === 1) return;
    if (!ATLAS_DB_URL) throw new Error('ATLAS_DB_URL is required');
    if (!pending) pending = mongoose.connect(ATLAS_DB_URL, { serverSelectionTimeoutMS: 5000 }).finally(() => { pending = undefined; });
    await pending;
}
module.exports = { connectToDB };
