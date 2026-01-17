const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Token tekshirish
const authMiddleware = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ error: 'Token kerak' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);
        
        if (!user) {
            return res.status(401).json({ error: 'Foydalanuvchi topilmadi' });
        }

        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Token noto\'g\'ri' });
    }
};

// Admin tekshirish
const adminMiddleware = (req, res, next) => {
    if (!req.user.isAdmin) {
        return res.status(403).json({ error: 'Admin huquqi kerak' });
    }
    next();
};

module.exports = { authMiddleware, adminMiddleware };