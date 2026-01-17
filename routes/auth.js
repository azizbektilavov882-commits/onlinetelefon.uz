const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Login/Register
router.post('/login', async (req, res) => {
    try {
        const { phone, name, password } = req.body;

        if (!phone || !name) {
            return res.status(400).json({ error: 'Telefon va ism kerak' });
        }

        let user = await User.findOne({ phone });

        if (!user) {
            // Yangi foydalanuvchi
            const isAdmin = phone === '+998948802545';
            user = new User({ phone, name, isAdmin, password });
            await user.save();
        } else if (password) {
            // Parol tekshirish
            const isMatch = await user.comparePassword(password);
            if (!isMatch) {
                return res.status(401).json({ error: 'Noto\'g\'ri parol' });
            }
        }

        const token = jwt.sign(
            { userId: user._id, isAdmin: user.isAdmin },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                phone: user.phone,
                name: user.name,
                email: user.email,
                isAdmin: user.isAdmin
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Token tekshirish
router.get('/verify', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ error: 'Token yo\'q' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        res.json({ success: true, user });
    } catch (err) {
        res.status(401).json({ error: 'Token noto\'g\'ri' });
    }
});

module.exports = router;
