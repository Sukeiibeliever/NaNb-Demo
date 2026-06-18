require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const connectDB = require('../config/database');
const Product = require('../models/Product');
const Order = require('../models/Order');
const products = require('../data/products');
const orders = require('../data/orders');

const demoOrders = orders;

async function seed() {
    await connectDB();

    await Product.deleteMany({});
    await Order.deleteMany({});

    await Product.insertMany(
        products.map((product) => ({
            ...product,
            createdAt: new Date(product.createdAt)
        }))
    );

    await Order.insertMany(demoOrders);

    console.log(`Seeded ${products.length} products and ${demoOrders.length} orders.`);
    process.exit(0);
}

seed().catch((error) => {
    console.error('Seed failed:', error.message);
    process.exit(1);
});
