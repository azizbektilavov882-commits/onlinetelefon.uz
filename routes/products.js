const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Barcha mahsulotlar
router.get('/', async (req, res) => {
    try {
        const { category, brand, minPrice, maxPrice, search, sort } = req.query;
        
        let query = {};
        
        if (category) query.category = category;
        if (brand) query.brand = brand;
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { brand: { $regex: search, $options: 'i' } }
            ];
        }

        let sortOption = {};
        if (sort === 'price_asc') sortOption.price = 1;
        else if (sort === 'price_desc') sortOption.price = -1;
        else if (sort === 'rating') sortOption.rating = -1;
        else if (sort === 'sales') sortOption.sales = -1;
        else sortOption.createdAt = -1;

        const products = await Product.find(query).sort(sortOption);
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Bitta mahsulot
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Mahsulot topilmadi' });
        }
        
        // Ko'rishlar sonini oshirish
        product.views += 1;
        await product.save();
        
        res.json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Mahsulot qo'shish (Admin)
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const product = new Product(req.body);
        await product.save();
        res.json({ success: true, product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Mahsulot yangilash (Admin)
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );
        res.json({ success: true, product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Mahsulot o'chirish (Admin)
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        await Product.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Mahsulot o\'chirildi' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Aksiya belgilash (Admin)
router.put('/:id/promo', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const { days } = req.body;
        const product = await Product.findById(req.params.id);
        
        product.isPromo = !product.isPromo;
        if (product.isPromo) {
            product.promoEnd = new Date(Date.now() + days * 86400000);
        }
        
        await product.save();
        res.json({ success: true, product });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Trending mahsulotlar
router.get('/filter/trending', async (req, res) => {
    try {
        const products = await Product.find({ views: { $gt: 400 } })
            .sort({ views: -1 })
            .limit(10);
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Bestseller mahsulotlar
router.get('/filter/bestseller', async (req, res) => {
    try {
        const products = await Product.find({ sales: { $gt: 50 } })
            .sort({ sales: -1 })
            .limit(10);
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
