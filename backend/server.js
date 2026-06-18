const express = require('express');
const cors = require('cors');
const config = require('./config');
const connectDB = require('./config/database');
const apiRoutes = require('./routes');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', apiRoutes);
app.use(express.static(config.frontendPath));

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ success: false, message: 'Internal server error' });
});

async function startServer() {
    try {
        await connectDB();

        app.listen(config.port, () => {
            console.log(`NaNb server running at http://localhost:${config.port}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
}

startServer();
