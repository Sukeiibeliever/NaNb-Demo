const fs = require('fs');
const path = require('path');

const ordersPath = path.join(__dirname, '../../frontend/assets/js/Orders.json');
const demoOrders = JSON.parse(fs.readFileSync(ordersPath, 'utf-8')).map((order) => ({
    ...order,
    updatedAt: new Date(order.updatedAt)
}));

module.exports = demoOrders;
