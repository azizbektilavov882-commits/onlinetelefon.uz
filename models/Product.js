const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    brand: { type: String, required: true },
    price: { type: Number, required: true },
    oldPrice: { type: Number },
    images: [{ type: String }],
    category: { type: String, enum: ['budget', 'premium', 'flagship'], default: 'budget' },
    description: { type: String },
    specs: {
        screen: { type: String },
        processor: { type: String },
        ram: { type: String },
        storage: { type: String },
        camera: { type: String },
        battery: { type: String },
        os: { type: String }
    },
    colors: [{ type: String }],
    stock: { type: Number, default: 0 },
    isPromo: { type: Boolean, default: false },
    promoEnd: { type: Date },
    views: { type: Number, default: 0 },
    sales: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);
