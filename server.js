const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));

// Admin raqami
const ADMIN_PHONE = '+998948802545';

// Ma'lumotlar bazasi (JSON fayllar)
const DB_DIR = path.join(__dirname, 'db');
if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR);
}

const DB_FILES = {
    PRODUCTS: path.join(DB_DIR, 'products.json'),
    USERS: path.join(DB_DIR, 'users.json'),
    ORDERS: path.join(DB_DIR, 'orders.json'),
    COMMENTS: path.join(DB_DIR, 'comments.json'),
    WISHLIST: path.join(DB_DIR, 'wishlist.json')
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

// Login
app.post('/api/login', (req, res) => {
    console.log('Login so\'rov qabul qilindi:', req.body);
    
    const { phone, name } = req.body;

    if (!phone || !name) {
        console.log('Xato: Telefon yoki ism yo\'q');
        return res.status(400).json({ error: 'Telefon va ism kerak' });
    }

    const users = readDB(DB_FILES.USERS);
    let user = users.find(u => u.phone === phone);

    if (!user) {
        user = {
            id: Date.now(),
            phone,
            name,
            isAdmin: phone === ADMIN_PHONE,
            createdAt: new Date()
        };
        users.push(user);
        writeDB(DB_FILES.USERS, users);
        console.log('Yangi foydalanuvchi yaratildi:', user.id);
    } else {
        console.log('Mavjud foydalanuvchi topildi:', user.id);
    }

    const response = {
        success: true,
        user: {
            id: user.id,
            phone: user.phone,
            name: user.name,
            isAdmin: user.isAdmin
        }
    };
    
    console.log('Login javob:', response);
    res.json(response);
});

// Mahsulot qo'shish (Admin)
app.post('/api/products', (req, res) => {
    const { phone, name, price, oldPrice, image, category } = req.body;

    // Admin tekshirish
    if (phone !== ADMIN_PHONE) {
        return res.status(403).json({ error: 'Faqat admin mahsulot qo\'sha oladi' });
    }

    if (!name || !price) {
        return res.status(400).json({ error: 'Nomi va narxi kerak' });
    }

    const products = readDB(DB_FILES.PRODUCTS);
    const newProduct = {
        id: Date.now(),
        name,
        price: parseInt(price),
        oldPrice: oldPrice ? parseInt(oldPrice) : 0,
        image,
        category: category || 'budget',
        isPromo: false,
        views: 0,
        sales: 0,
        rating: 0,
        createdAt: new Date()
    };

    products.push(newProduct);
    writeDB(DB_FILES.PRODUCTS, products);

    res.json({
        success: true,
        product: newProduct
    });
});

// Barcha mahsulotlar
app.get('/api/products', (req, res) => {
    const products = readDB(DB_FILES.PRODUCTS);
    res.json(products);
});

// Aksiya belgilash (Admin)
app.put('/api/products/:id/promo', (req, res) => {
    const { phone, days } = req.body;
    const productId = parseInt(req.params.id);

    if (phone !== ADMIN_PHONE) {
        return res.status(403).json({ error: 'Faqat admin aksiya belgilashi mumkin' });
    }

    const products = readDB(DB_FILES.PRODUCTS);
    const product = products.find(p => p.id === productId);

    if (!product) {
        return res.status(404).json({ error: 'Mahsulot topilmadi' });
    }

    product.isPromo = !product.isPromo;
    if (product.isPromo) {
        product.promoEnd = Date.now() + (days || 1) * 86400000;
    }

    writeDB(DB_FILES.PRODUCTS, products);

    res.json({
        success: true,
        product
    });
});

// Izoh qo'shish
app.post('/api/comments', (req, res) => {
    const { productId, userId, userName, text, rating } = req.body;

    if (!productId || !userId || !text || !rating) {
        return res.status(400).json({ error: 'Barcha maydonlar kerak' });
    }

    const comments = readDB(DB_FILES.COMMENTS);
    const newComment = {
        id: Date.now(),
        productId,
        userId,
        userName,
        text,
        rating: parseInt(rating),
        createdAt: new Date()
    };

    comments.push(newComment);
    writeDB(DB_FILES.COMMENTS, comments);

    // Reytingni yangilash
    const products = readDB(DB_FILES.PRODUCTS);
    const product = products.find(p => p.id === productId);
    
    if (product) {
        const productComments = comments.filter(c => c.productId === productId);
        const avgRating = productComments.reduce((sum, c) => sum + c.rating, 0) / productComments.length;
        product.rating = parseFloat(avgRating.toFixed(1));
        writeDB(DB_FILES.PRODUCTS, products);
    }

    res.json({
        success: true,
        comment: newComment
    });
});

// Mahsulot bo'yicha izohlar
app.get('/api/comments/:productId', (req, res) => {
    const productId = parseInt(req.params.productId);
    const comments = readDB(DB_FILES.COMMENTS);
    const productComments = comments.filter(c => c.productId === productId);
    res.json(productComments);
});

// Buyurtma qo'shish
app.post('/api/orders', (req, res) => {
    const { userId, items, total } = req.body;

    if (!userId || !items || items.length === 0) {
        return res.status(400).json({ error: 'Foydalanuvchi va mahsulotlar kerak' });
    }

    const orders = readDB(DB_FILES.ORDERS);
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
            product.sales += item.quantity;
            product.views += 1;
        }
    });
    writeDB(DB_FILES.PRODUCTS, products);

    res.json({
        success: true,
        order: newOrder
    });
});

// Barcha buyurtmalar (Admin)
app.get('/api/orders', (req, res) => {
    const { phone } = req.query;

    if (phone !== ADMIN_PHONE) {
        return res.status(403).json({ error: 'Faqat admin buyurtmalarni ko\'ra oladi' });
    }

    const orders = readDB(DB_FILES.ORDERS);
    res.json(orders);
});

// Sevimlilar qo'shish/o'chirish
app.post('/api/wishlist', (req, res) => {
    const { userId, productId } = req.body;

    if (!userId || !productId) {
        return res.status(400).json({ error: 'Foydalanuvchi va mahsulot ID kerak' });
    }

    const wishlist = readDB(DB_FILES.WISHLIST);
    const existingIndex = wishlist.findIndex(w => w.userId === userId && w.productId === productId);

    if (existingIndex >= 0) {
        // Sevimlilardan o'chirish
        wishlist.splice(existingIndex, 1);
        writeDB(DB_FILES.WISHLIST, wishlist);
        res.json({ success: true, action: 'removed', message: 'Sevimlilardan o\'chirildi' });
    } else {
        // Sevimlilarga qo'shish
        const newWishItem = {
            id: Date.now(),
            userId,
            productId,
            createdAt: new Date()
        };
        wishlist.push(newWishItem);
        writeDB(DB_FILES.WISHLIST, wishlist);
        res.json({ success: true, action: 'added', message: 'Sevimlilarga qo\'shildi' });
    }
});

// Foydalanuvchi sevimlilarini olish
app.get('/api/wishlist/:userId', (req, res) => {
    const userId = parseInt(req.params.userId);
    const wishlist = readDB(DB_FILES.WISHLIST);
    const products = readDB(DB_FILES.PRODUCTS);
    
    const userWishlist = wishlist.filter(w => w.userId === userId);
    const wishlistProducts = userWishlist.map(w => {
        const product = products.find(p => p.id === w.productId);
        return product ? { ...product, wishlistId: w.id } : null;
    }).filter(Boolean);

    res.json({ success: true, wishlist: wishlistProducts });
});

// Server ishga tushirish
app.listen(PORT, () => {
    console.log(`Server ${PORT} portda ishga tushdi`);
    console.log(`http://localhost:${PORT}`);
});