const express = require('express');
const apiRouter = require('./routes');
const errorHandler = require('./utils/errorHandler');
const { connectToDB } = require('./config/dbConfig');
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text());
app.get('/ping', (req, res) => res.json({ message: 'problem service is alive' }));
app.use('/api', (req, res, next) => {
    connectToDB().then(() => next()).catch(() => {
        res.status(503).json({ message: 'Database unavailable' });
    });
}, apiRouter);
app.use(errorHandler);
module.exports = app;
