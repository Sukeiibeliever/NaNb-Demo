const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
    {
        orderId: { type: String, required: true, unique: true, uppercase: true, trim: true },
        status: { type: String, required: true },
        item: { type: String, required: true },
        brand: { type: String, default: '' },
        category: { type: String, default: 'sneakers' },
        price: { type: Number, default: 0 },
        grade: { type: String, default: '' },
        detail: { type: String, default: '' },
        updatedAt: { type: Date, required: true },
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },
    {
        versionKey: false
    }
);

module.exports = mongoose.model('Order', orderSchema);
