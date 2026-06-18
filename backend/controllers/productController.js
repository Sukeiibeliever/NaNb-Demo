const Product = require('../models/Product');

function buildProductQuery(filters = {}) {
    const query = {};

    if (filters.category) query.category = filters.category;
    if (filters.brand) query.brandSlug = filters.brand;
    if (filters.section === 'promotions') query.sections = 'promotions';
    if (filters.section === 'local') query.isLocal = true;

    const priceLimits = [];
    if (filters.maxPrice) priceLimits.push(Number(filters.maxPrice));
    if (filters.section === 'budget') priceLimits.push(200000);

    if (priceLimits.length) {
        query.price = { $lt: Math.min(...priceLimits) };
    }

    return query;
}

function buildProductSort(sortKey) {
    if (sortKey === 'price_low') return { price: 1 };
    if (sortKey === 'price_high') return { price: -1 };
    if (sortKey === 'newest') return { createdAt: -1 };
    return { popularity: -1 };
}

exports.getProducts = async (req, res) => {
    try {
        const { category, brand, sort, maxPrice, section } = req.query;

        const products = await Product.find(buildProductQuery({
            category: category || '',
            brand: brand || '',
            maxPrice: maxPrice || '',
            section: section || ''
        }))
            .sort(buildProductSort(sort || 'popular'))
            .lean();

        res.json({ success: true, count: products.length, products });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to load products' });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const productId = Number(req.params.id);
        const product = Number.isNaN(productId)
            ? null
            : await Product.findOne({ id: productId }).lean();

        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        res.json({ success: true, product });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to load product' });
    }
};
