const Order = require('../models/Order');

function formatOrder(order) {
    return {
        orderId: order.orderId,
        status: order.status,
        item: order.item,
        brand: order.brand || '',
        category: order.category || 'sneakers',
        price: order.price || 0,
        grade: order.grade || '',
        detail: order.detail || '',
        updatedAt: order.updatedAt.toISOString().slice(0, 10)
    };
}

exports.getOrders = async (req, res) => {
    try {
        const orders = await Order.find({})
            .sort({ updatedAt: -1 })
            .lean();

        res.json({
            success: true,
            count: orders.length,
            orders: orders.map(formatOrder)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to load orders' });
    }
};

exports.trackOrder = async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId.toUpperCase().trim() }).lean();

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.json({
            success: true,
            order: formatOrder(order)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to track order' });
    }
};

function buildOrderId() {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `NANB-2026-${suffix}`;
}

function summarizeItems(items) {
    if (!items.length) return 'NaNb acquisition';
    if (items.length === 1) return items[0].name;
    return `${items.length} items (${items[0].name})`;
}

exports.checkout = async (req, res) => {
    try {
        const { items, grandTotal, promoCode } = req.body || {};

        if (!Array.isArray(items) || !items.length) {
            return res.status(400).json({ success: false, message: 'Cart is empty' });
        }

        const normalizedItems = items.map((item) => ({
            id: item.id,
            name: item.name,
            brand: item.brand || '',
            category: item.category || 'sneakers',
            price: Number(item.price) || 0,
            qty: Math.max(1, Number(item.qty) || 1)
        }));

        const subtotal = normalizedItems.reduce((total, item) => total + item.price * item.qty, 0);
        const total = Number(grandTotal) || subtotal + 15000;
        const detail = normalizedItems
            .map((item) => `${item.name} x${item.qty}`)
            .join(' | ');

        const order = await Order.create({
            orderId: buildOrderId(),
            status: 'Pending',
            item: summarizeItems(normalizedItems),
            brand: normalizedItems[0].brand,
            category: normalizedItems[0].category,
            price: total,
            grade: '',
            detail: detail + (promoCode ? ` | Promo: ${promoCode}` : ''),
            updatedAt: new Date()
        });

        res.status(201).json({
            success: true,
            message: 'Checkout completed securely',
            order: formatOrder(order)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Checkout failed' });
    }
};
