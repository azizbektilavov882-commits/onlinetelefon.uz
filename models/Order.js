const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        quantity: Number,
        image: String
    }],
    total: { type: Number, required: true },
    status: { 
        type: String, 
        enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending' 
    },
    delivery: {
        type: { type: String, enum: ['courier', 'aps', 'office'], default: 'office' },
        address: { type: String },
        phone: { type: String },
        notes: { type: String }
    },
    payment: {
        type: { type: String, enum: ['cash', 'card', 'click', 'payme'], default: 'cash' },
        status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Order', orderSchema);
