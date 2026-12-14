const app = require('./app');
const { PORT } = require('./config/server.config');
const { connectToDB } = require('./config/dbConfig');
connectToDB().then(() => {
    app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
}).catch(() => {
    console.error('Database connection failed');
    process.exitCode = 1;
});
