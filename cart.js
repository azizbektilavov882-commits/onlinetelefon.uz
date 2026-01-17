const API_URL = 'http://localhost:3000/api';
const DB_KEYS = {
    USER: 'phone_store_user',
    CART: 'phone_store_cart'
};

let currentUser = null;
let cart = [];
let deliveryFee = 0;

// DOM elementlari
const cartContent = document.getElementById('cartContent');
const cartEmpty = document.getElementById('cartEmpty');
const cartItems = document.getElementById('cartItems');
const cartSummary = document.getElementById('cartSummary');
const checkoutModal = document.getElementById('checkoutModal');

document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initializeEventListeners();
    renderCart();
});

function loadData() {
    const savedUser = localStorage.getItem(DB_KEYS.USER);
    const savedCart = localStorage.getItem(DB_KEYS.CART);

    currentUser = savedUser ? JSON.parse(savedUser) : null;
    cart = savedCart ? JSON.parse(savedCart) : [];

    updateUserUI();
}

function saveCart() {
    localStorage.setItem(DB_KEYS.CART, JSON.stringify(cart));
}

function initializeEventListeners() {
    // User button
    document.getElementById('userBtn').addEventListener('click', () => {
        if (!currentUser) {
            window.location.href = 'index.html';
        }
    });

    // Checkout
    document.getElementById('checkoutBtn').addEventListener('click', () => {
        if (!currentUser) {
            alert('Iltimos avval tizimga kiring!');
            window.location.href = 'index.html';
            return;
        }
        openModal(checkoutModal);
        updateCheckoutTotal();
    });

    // Checkout modal
    document.getElementById('closeCheckoutModal').addEventListener('click', () => closeModal(checkoutModal));
    document.getElementById('cancelCheckout').addEventListener('click', () => closeModal(checkoutModal));
    document.getElementById('checkoutForm').addEventListener('submit', handleCheckout);

    // Delivery options
    document.querySelectorAll('input[name="delivery"]').forEach(radio => {
        radio.addEventListener('change', handleDeliveryChange);
    });
}

function renderCart() {
    if (cart.length === 0) {
        cartEmpty.style.display = 'block';
        cartItems.style.display = 'none';
        cartSummary.style.display = 'none';
        return;
    }

    cartEmpty.style.display = 'none';
    cartItems.style.display = 'block';
    cartSummary.style.display = 'block';

    cartItems.innerHTML = cart.map(item => createCartItemHTML(item)).join('');
    updateCartSummary();
}

function createCartItemHTML(item) {
    return `
        <div class="cart-item" data-id="${item.id}">
            <div class="item-image">
                <img src="${item.image}" alt="${item.name}">
            </div>
            <div class="item-info">
                <h3 class="item-name">${item.name}</h3>
                <div class="item-price">${formatPrice(item.price)} so'm</div>
            </div>
            <div class="item-controls">
                <div class="quantity-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                </div>
                <div class="item-total">${formatPrice(item.price * item.quantity)} so'm</div>
                <button class="remove-btn" onclick="removeFromCart(${item.id})">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

function updateQuantity(productId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(productId);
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
}

function updateCartSummary() {
    const itemsTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const grandTotal = itemsTotal + deliveryFee;

    document.getElementById('itemsTotal').textContent = formatPrice(itemsTotal) + ' so\'m';
    document.getElementById('deliveryFee').textContent = deliveryFee > 0 ? formatPrice(deliveryFee) + ' so\'m' : 'Bepul';
    document.getElementById('grandTotal').textContent = formatPrice(grandTotal) + ' so\'m';
}

function handleDeliveryChange(e) {
    const deliveryType = e.target.value;
    const addressSection = document.getElementById('addressSection');

    switch (deliveryType) {
        case 'office':
            deliveryFee = 0;
            addressSection.style.display = 'none';
            break;
        case 'courier':
            deliveryFee = 50000;
            addressSection.style.display = 'block';
            break;
        case 'post':
            deliveryFee = 30000;
            addressSection.style.display = 'block';
            break;
    }

    updateCartSummary();
    updateCheckoutTotal();
}

function updateCheckoutTotal() {
    const itemsTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const grandTotal = itemsTotal + deliveryFee;
    document.getElementById('checkoutTotal').textContent = formatPrice(grandTotal) + ' so\'m';
}

async function handleCheckout(e) {
    e.preventDefault();

    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        return;
    }

    const formData = new FormData(e.target);
    const deliveryType = formData.get('delivery');
    const paymentType = formData.get('payment');
    const address = document.getElementById('addressInput').value;
    const notes = document.getElementById('notesInput').value;

    const orderData = {
        items: cart.map(item => ({
            productId: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            image: item.image
        })),
        total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0) + deliveryFee,
        delivery: {
            type: deliveryType,
            address: address,
            phone: currentUser.phone,
            notes: notes
        },
        payment: {
            type: paymentType
        }
    };

    try {
        const token = localStorage.getItem('auth_token');
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();

        if (data.success) {
            // Savatni tozalash
            cart = [];
            saveCart();
            
            alert('Buyurtma muvaffaqiyatli berildi! ✅');
            closeModal(checkoutModal);
            window.location.href = 'index.html';
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Buyurtma berish xatosi:', err);
        alert('Buyurtma berishda xato yuz berdi');
    }
}

function updateUserUI() {
    const userName = document.getElementById('userName');
    if (currentUser) {
        userName.textContent = currentUser.name;
    } else {
        userName.textContent = 'Kirish';
    }
}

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

// Modal tashqarisiga bosilganda yopish
window.addEventListener('click', (e) => {
    if (e.target === checkoutModal) closeModal(checkoutModal);
});