require('dotenv').config();

module.exports = {
    port: process.env.PORT || 5000,
    mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nanb',
    frontendPath: require('path').join(__dirname, '../../frontend')
};
