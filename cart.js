const API_URL = 'http://localhost:3000/api';
const DB_KEYS = {
    USER: 'phone_store_user',
    CART: 'phone_store_cart',
    PRODUCTS: 'phone_store_products'
};

let currentUser = null;
let cart = [];
let products = [];
let deliveryFee = 0;
let discount = 0;
let currentStep = 1;

// Promo codes
const promoCodes = {
    'TEZFON10': { discount: 10, type: 'percent', description: '10% chegirma' },
    'YANGI2026': { discount: 50000, type: 'fixed', description: '50,000 so\'m chegirma' },
    'BIRINCHI': { discount: 15, type: 'percent', description: '15% chegirma yangi mijozlar uchun' }
};

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initializeEventListeners();
    renderCart();
    loadRecommendedProducts();
});

function loadData() {
    const savedUser = localStorage.getItem(DB_KEYS.USER);
    const savedCart = localStorage.getItem(DB_KEYS.CART);
    const savedProducts = localStorage.getItem(DB_KEYS.PRODUCTS);

    currentUser = savedUser ? JSON.parse(savedUser) : null;
    cart = savedCart ? JSON.parse(savedCart) : [];
    products = savedProducts ? JSON.parse(savedProducts) : [];
}

function saveCart() {
    localStorage.setItem(DB_KEYS.CART, JSON.stringify(cart));
}

function initializeEventListeners() {
    // Clear cart
    document.getElementById('clearCartBtn').addEventListener('click', clearCart);
    
    // Save cart
    document.getElementById('saveCartBtn').addEventListener('click', saveCartToServer);
    
    // Promo code
    document.getElementById('applyPromoBtn').addEventListener('click', applyPromoCode);
    
    // Delivery options
    document.querySelectorAll('input[name="delivery"]').forEach(radio => {
        radio.addEventListener('change', handleDeliveryChange);
    });
    
    // Checkout
    document.getElementById('checkoutBtn').addEventListener('click', openCheckout);
    document.getElementById('closeCheckoutModal').addEventListener('click', () => closeModal(document.getElementById('checkoutModal')));
    
    // Checkout steps
    document.getElementById('nextStepBtn').addEventListener('click', nextStep);
    document.getElementById('prevStepBtn').addEventListener('click', prevStep);
    document.getElementById('checkoutForm').addEventListener('submit', handleCheckout);
}

function renderCart() {
    const cartItems = document.getElementById('cartItems');
    const emptyCart = document.getElementById('emptyCart');
    const cartContent = document.querySelector('.cart-content');
    
    if (cart.length === 0) {
        emptyCart.style.display = 'flex';
        cartContent.style.display = 'none';
        return;
    }
    
    emptyCart.style.display = 'none';
    cartContent.style.display = 'flex';
    
    cartItems.innerHTML = cart.map(item => createCartItemHTML(item)).join('');
    updateCartSummary();
    updateItemsCount();
}

function createCartItemHTML(item) {
    const itemTotal = item.price * item.quantity;
    const savings = item.oldPrice ? (item.oldPrice - item.price) * item.quantity : 0;
    
    return `
        <div class="cart-item" data-id="${item.id}">
            <div class="item-image">
                <img src="${item.image}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/100x100?text=No+Image'">
                ${item.oldPrice ? `<div class="item-discount">-${Math.round(((item.oldPrice - item.price) / item.oldPrice) * 100)}%</div>` : ''}
            </div>
            <div class="item-details">
                <h3 class="item-name">${item.name}</h3>
                <div class="item-price">
                    ${item.oldPrice ? `<span class="old-price">${formatPrice(item.oldPrice)} so'm</span>` : ''}
                    <span class="current-price">${formatPrice(item.price)} so'm</span>
                </div>
                ${savings > 0 ? `<div class="item-savings">Tejovingiz: ${formatPrice(savings)} so'm</div>` : ''}
                <div class="item-actions">
                    <button class="btn-link" onclick="moveToWishlist(${item.id})">❤️ Sevimlilarga</button>
                    <button class="btn-link" onclick="removeFromCart(${item.id})">🗑️ O'chirish</button>
                </div>
            </div>
            <div class="item-controls">
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, ${item.quantity - 1})" ${item.quantity <= 1 ? 'disabled' : ''}>-</button>
                    <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="10" onchange="updateQuantity(${item.id}, this.value)">
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, ${item.quantity + 1})" ${item.quantity >= 10 ? 'disabled' : ''}>+</button>
                </div>
                <div class="item-total">
                    <strong>${formatPrice(itemTotal)} so'm</strong>
                </div>
            </div>
        </div>
    `;
}

function updateQuantity(productId, newQuantity) {
    newQuantity = parseInt(newQuantity);
    
    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    if (newQuantity > 10) {
        alert('Maksimal miqdor: 10 ta');
        return;
    }

    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity = newQuantity;
        saveCart();
        renderCart();
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    renderCart();
    
    // Show notification
    showNotification('Mahsulot savatdan o\'chirildi', 'info');
}

// Sevimlilar funksiyasini qo'shamiz
async function moveToWishlist(productId) {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        return;
    }

    const item = cart.find(item => item.id === productId);
    if (item) {
        try {
            // Wishlist API ga qo'shish
            const response = await fetch(`${API_URL}/wishlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: currentUser.id,
                    productId: item.id
                })
            });

            const data = await response.json();
            
            if (data.success) {
                removeFromCart(productId);
                showNotification('❤️ Mahsulot sevimlilarga ko\'chirildi', 'success');
            } else {
                // Fallback - mahalliy saqlash
                let wishlist = JSON.parse(localStorage.getItem('phone_store_wishlist') || '[]');
                if (!wishlist.find(w => w.id === item.id)) {
                    wishlist.push(item);
                    localStorage.setItem('phone_store_wishlist', JSON.stringify(wishlist));
                }
                removeFromCart(productId);
                showNotification('❤️ Mahsulot sevimlilarga ko\'chirildi', 'success');
            }
        } catch (err) {
            console.error('Wishlist xatosi:', err);
            // Fallback - mahalliy saqlash
            let wishlist = JSON.parse(localStorage.getItem('phone_store_wishlist') || '[]');
            if (!wishlist.find(w => w.id === item.id)) {
                wishlist.push(item);
                localStorage.setItem('phone_store_wishlist', JSON.stringify(wishlist));
            }
            removeFromCart(productId);
            showNotification('❤️ Mahsulot sevimlilarga ko\'chirildi', 'success');
        }
    }
}

function clearCart() {
    if (cart.length === 0) {
        alert('Savat allaqachon bo\'sh!');
        return;
    }
    
    if (confirm('Savatdagi barcha mahsulotlarni o\'chirmoqchimisiz?')) {
        cart = [];
        saveCart();
        renderCart();
        showNotification('Savat tozalandi', 'info');
    }
}

function updateCartSummary() {
    const itemsTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalSavings = cart.reduce((sum, item) => {
        if (item.oldPrice) {
            return sum + ((item.oldPrice - item.price) * item.quantity);
        }
        return sum;
    }, 0);
    
    const discountAmount = discount;
    const grandTotal = Math.max(0, itemsTotal + deliveryFee - discountAmount);
    
    // Update summary
    document.getElementById('totalItems').textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('itemsTotal').textContent = formatPrice(itemsTotal) + ' so\'m';
    
    // Discount
    const discountRow = document.getElementById('discountRow');
    if (discountAmount > 0) {
        discountRow.style.display = 'flex';
        document.getElementById('discountAmount').textContent = '-' + formatPrice(discountAmount) + ' so\'m';
    } else {
        discountRow.style.display = 'none';
    }
    
    // Delivery
    document.getElementById('deliveryFee').textContent = deliveryFee > 0 ? formatPrice(deliveryFee) + ' so\'m' : 'Bepul';
    
    // Total
    document.getElementById('grandTotal').textContent = formatPrice(grandTotal) + ' so\'m';
    
    // Savings
    const totalSavingsEl = document.getElementById('totalSavings');
    const combinedSavings = totalSavings + discountAmount;
    if (combinedSavings > 0) {
        totalSavingsEl.style.display = 'block';
        totalSavingsEl.querySelector('.savings-amount').textContent = formatPrice(combinedSavings) + ' so\'m';
    } else {
        totalSavingsEl.style.display = 'none';
    }
    
    // Enable/disable checkout
    const checkoutBtn = document.getElementById('checkoutBtn');
    checkoutBtn.disabled = cart.length === 0;
}

function updateItemsCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('itemsCount').textContent = `${totalItems} ta mahsulot`;
}

function handleDeliveryChange(e) {
    const deliveryType = e.target.value;
    
    switch (deliveryType) {
        case 'free':
            deliveryFee = 0;
            break;
        case 'express':
            deliveryFee = 50000;
            break;
        case 'pickup':
            deliveryFee = 0;
            break;
    }
    
    updateCartSummary();
}

function applyPromoCode() {
    const promoInput = document.getElementById('promoCode');
    const promoMessage = document.getElementById('promoMessage');
    const code = promoInput.value.trim().toUpperCase();
    
    if (!code) {
        promoMessage.textContent = 'Kodni kiriting';
        promoMessage.className = 'promo-message error';
        return;
    }
    
    if (promoCodes[code]) {
        const promo = promoCodes[code];
        const itemsTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        if (promo.type === 'percent') {
            discount = Math.round(itemsTotal * promo.discount / 100);
        } else {
            discount = promo.discount;
        }
        
        promoMessage.textContent = `✅ ${promo.description} qo'llanildi!`;
        promoMessage.className = 'promo-message success';
        promoInput.disabled = true;
        document.getElementById('applyPromoBtn').textContent = 'Qo\'llanildi';
        document.getElementById('applyPromoBtn').disabled = true;
        
        updateCartSummary();
    } else {
        promoMessage.textContent = 'Noto\'g\'ri kod';
        promoMessage.className = 'promo-message error';
        discount = 0;
        updateCartSummary();
    }
}

function loadRecommendedProducts() {
    // Get random products that are not in cart
    const cartProductIds = cart.map(item => item.id);
    const available = products.filter(p => !cartProductIds.includes(p.id));
    const recommended = available.sort(() => 0.5 - Math.random()).slice(0, 3);
    
    const container = document.getElementById('recommendedProducts');
    container.innerHTML = recommended.map(product => `
        <div class="recommended-item">
            <img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
            <div class="recommended-info">
                <h4>${product.name}</h4>
                <div class="recommended-price">${formatPrice(product.price)} so'm</div>
                <button class="btn btn-sm btn-outline" onclick="addRecommendedToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    Savatga
                </button>
            </div>
        </div>
    `).join('');
}

function addRecommendedToCart(product) {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    saveCart();
    renderCart();
    loadRecommendedProducts();
    showNotification('Mahsulot savatga qo\'shildi', 'success');
}

// Checkout functions
function openCheckout() {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        window.location.href = 'index.html';
        return;
    }
    
    if (cart.length === 0) {
        alert('Savat bo\'sh!');
        return;
    }
    
    // Pre-fill user data
    document.getElementById('customerName').value = currentUser.name || '';
    document.getElementById('customerPhone').value = currentUser.phone || '';
    
    openModal(document.getElementById('checkoutModal'));
    showStep(1);
}

function showStep(step) {
    currentStep = step;
    
    // Hide all steps
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    
    // Show current step
    document.querySelector(`[data-step="${step}"]`).classList.add('active');
    
    // Update buttons
    const prevBtn = document.getElementById('prevStepBtn');
    const nextBtn = document.getElementById('nextStepBtn');
    const submitBtn = document.getElementById('submitOrderBtn');
    
    prevBtn.style.display = step > 1 ? 'block' : 'none';
    nextBtn.style.display = step < 3 ? 'block' : 'none';
    submitBtn.style.display = step === 3 ? 'block' : 'none';
}

function nextStep() {
    if (validateStep(currentStep)) {
        showStep(currentStep + 1);
    }
}

function prevStep() {
    showStep(currentStep - 1);
}

function validateStep(step) {
    switch (step) {
        case 1:
            const name = document.getElementById('customerName').value.trim();
            const phone = document.getElementById('customerPhone').value.trim();
            
            if (!name) {
                alert('Ism familiyani kiriting');
                return false;
            }
            if (!phone) {
                alert('Telefon raqamni kiriting');
                return false;
            }
            return true;
            
        case 2:
            const delivery = document.querySelector('input[name="delivery"]:checked').value;
            
            if (delivery !== 'pickup') {
                const city = document.getElementById('city').value;
                const address = document.getElementById('address').value.trim();
                
                if (!city) {
                    alert('Shaharni tanlang');
                    return false;
                }
                if (!address) {
                    alert('Manzilni kiriting');
                    return false;
                }
            }
            return true;
            
        default:
            return true;
    }
}

async function handleCheckout(e) {
    e.preventDefault();
    
    if (!validateStep(3)) return;
    
    const formData = new FormData(e.target);
    const itemsTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const grandTotal = itemsTotal + deliveryFee - discount;
    
    const orderData = {
        userId: currentUser.id,
        items: cart,
        total: grandTotal,
        delivery: {
            type: formData.get('delivery'),
            city: document.getElementById('city').value,
            address: document.getElementById('address').value,
            note: document.getElementById('orderNote').value
        },
        payment: formData.get('payment'),
        discount: discount,
        deliveryFee: deliveryFee
    };
    
    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            cart = [];
            saveCart();
            
            alert('✅ Buyurtma muvaffaqiyatli berildi!\\n\\nBuyurtma raqami: ' + data.order.id);
            closeModal(document.getElementById('checkoutModal'));
            window.location.href = 'index.html';
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Buyurtma xatosi:', err);
        alert('Buyurtma berishda xato yuz berdi');
    }
}

async function saveCartToServer() {
    if (!currentUser) {
        alert('Tizimga kiring');
        return;
    }
    
    // This would save cart to server for later retrieval
    showNotification('Savat saqlandi', 'success');
}

// Utility functions
function openModal(modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Show and auto-hide
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

// Modal events
window.addEventListener('click', (e) => {
    const checkoutModal = document.getElementById('checkoutModal');
    if (e.target === checkoutModal) {
        closeModal(checkoutModal);
    }
});