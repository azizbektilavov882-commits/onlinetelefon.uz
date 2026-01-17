const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// Ma'lumotlar bazasi
const DB_DIR = path.join(__dirname, '../db');
const DB_FILES = {
    COMMENTS: path.join(DB_DIR, 'comments.json'),
    PRODUCTS: path.join(DB_DIR, 'products.json')
};

// Fayl o'qish
function readDB(file) {
    try {
        if (fs.existsSync(file)) {
            return JSON.parse(fs.readFileSync(file, 'utf8'));
        }
    } catch (err) {
        console.error(`Xato ${file} o'qishda:`, err);
    }
    return [];
}

// Fayl yozish
function writeDB(file, data) {
    try {
        fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (err) {
        console.error(`Xato ${file} yozishda:`, err);
        return false;
    }
}

// Mahsulot bo'yicha izohlar
router.get('/product/:productId', (req, res) => {
    const productId = parseInt(req.params.productId);
    const comments = readDB(DB_FILES.COMMENTS);
    const productComments = comments.filter(c => c.productId === productId);
    res.json(productComments);
});

// Izoh qo'shish
router.post('/', (req, res) => {
    const { productId, userId, userName, text, rating } = req.body;

    if (!productId || !userId || !text || !rating) {
        return res.status(400).json({ error: 'Barcha maydonlar kerak' });
    }

    const comments = readDB(DB_FILES.COMMENTS);
    const newComment = {
        id: Date.now(),
        productId: parseInt(productId),
        userId: parseInt(userId),
        userName,
        text,
        rating: parseInt(rating),
        createdAt: new Date()
    };

    comments.push(newComment);
    writeDB(DB_FILES.COMMENTS, comments);

    // Reytingni yangilash
    const products = readDB(DB_FILES.PRODUCTS);
    const product = products.find(p => p.id === parseInt(productId));
    
    if (product) {
        const productComments = comments.filter(c => c.productId === parseInt(productId));
        const avgRating = productComments.reduce((sum, c) => sum + c.rating, 0) / productComments.length;
        product.rating = parseFloat(avgRating.toFixed(1));
        writeDB(DB_FILES.PRODUCTS, products);
    }

    res.json({ success: true, comment: newComment });
});

module.exports = router;