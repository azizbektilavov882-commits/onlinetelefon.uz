const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Buyurtma berish
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { items, total, delivery, payment } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ error: 'Mahsulot
    const newOrder = {
        id: Date.now(),
        userId,
        items,
        total: parseInt(total),
        status: 'pending',
        createdAt: new Date()
    };

    orders.push(newOrder);
    writeDB(DB_FILES.ORDERS, orders);

    // Sotuvni oshirish
    const products = readDB(DB_FILES.PRODUCTS);
    items.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) {
            product.sales += item.quantity || 1;
            product.views += 1;
        }
    });
    writeDB(DB_FILES.PRODUCTS, products);

    res.status(201).json(RESPONSES.SUCCESS(newOrder));
});

// Foydalanuvchining buyurtmalari
router.get('/user/:userId', (req, res) => {
    const userId = parseInt(req.params.userId);
    const orders = readDB(DB_FILES.ORDERS);
    const userOrders = orders.filter(o => o.userId === userId);

    res.json(RESPONSES.SUCCESS(userOrders));
});

// Barcha buyurtmalar (Admin)
router.get('/', (req, res) => {
    const { phone } = req.query;

    if (phone !== ADMIN_PHONE) {
        return res.status(403).json(RESPONSES.UNAUTHORIZED());
    }

    const orders = readDB(DB_FILES.ORDERS);
    res.json(RESPONSES.SUCCESS(orders));
});

// Buyurtma statusini yangilash (Admin)
router.put('/:id/status', (req, res) => {
    const { phone, status } = req.body;
    const orderId = parseInt(req.params.id);

    if (phone !== ADMIN_PHONE) {
        return res.status(403).json(RESPONSES.UNAUTHORIZED());
    }

    const orders = readDB(DB_FILES.ORDERS);
    const order = orders.find(o => o.id === orderId);

    if (!order) {
        return res.status(404).json(RESPONSES.NOT_FOUND());
    }

    order.status = status;
    writeDB(DB_FILES.ORDERS, orders);

    res.json(RESPONSES.SUCCESS(order));
});

module.exports = router;
