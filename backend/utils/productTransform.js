function slugify(text) {
    return String(text)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .replace(/^-+|-+$/g, '');
}

function parsePrice(price) {
    if (typeof price === 'number') return price;
    return parseInt(String(price).replace(/[^\d]/g, ''), 10) || 0;
}

function parseId(id) {
    if (typeof id === 'number') return id;
    return parseInt(String(id), 10) || 0;
}

function transformProduct(raw) {
    const brand = Array.isArray(raw.brand) ? raw.brand[0] : raw.brand;
    const brandSlug = slugify(brand);
    const price = parsePrice(raw.price);
    const rating = raw.rating || 4;
    const hypeBrands = ['jordan', 'nike', 'adidas', 'yeezy', 'travisscott', 'supreme', 'bape'];
    const isLocal = price < 300000 && !hypeBrands.some((name) => brandSlug.includes(name));

    return {
        id: parseId(raw.id),
        name: raw.name,
        brand,
        brandSlug,
        category: raw.category,
        price,
        image: raw.image.includes('/') ? raw.image : `assets/images/${raw.image}`,
        description: raw.description || '',
        rating,
        color: raw.color || '',
        sections: price >= 500000 && rating >= 4.8 ? ['grid', 'promotions'] : ['grid'],
        isLocal,
        popularity: Math.round(rating * 20),
        createdAt: new Date('2026-01-01')
    };
}

function transformProducts(products) {
    return products.map(transformProduct).filter((product) => product.id > 0);
}

module.exports = {
    transformProduct,
    transformProducts
};
