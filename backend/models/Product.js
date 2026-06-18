const mongoose = require('mongoose');

const badgeSchema = new mongoose.Schema(
    {
        className: { type: String, required: true },
        label: { type: String, required: true }
    },
    { _id: false }
);

const productSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true },
        name: { type: String, required: true },
        brand: { type: String, required: true },
        brandSlug: { type: String, required: true },
        category: { type: String, required: true },
        price: { type: Number, required: true },
        image: { type: String, required: true },
        badge: badgeSchema,
        sections: { type: [String], default: ['grid'] },
        tag: String,
        isLocal: { type: Boolean, default: false },
        popularity: { type: Number, default: 0 },
        createdAt: { type: Date, required: true }
    },
    {
        id: false,
        versionKey: false
    }
);

productSchema.index({ category: 1, brandSlug: 1, price: 1, popularity: -1 });

module.exports = mongoose.model('Product', productSchema);
