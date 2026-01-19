
const ADMIN_PHONE = '+998948802545';
const API_URL = 'http://localhost:3000/api';

const DB_KEYS = {
    PRODUCTS: 'phone_store_products',
    USER: 'phone_store_user',
    CART: 'phone_store_cart',
    COMMENTS: 'phone_store_comments',
    WISHLIST: 'phone_store_wishlist'
};

const initialProducts = [
    {
        id: 1,
        name: 'iPhone 15 Pro Max',
        price: 14999000,
        oldPrice: 16999000,
        image: 'https://images.unsplash.com/photo-1696446702098-389f0b60d0bc?w=400&h=400&fit=crop',
        isPromo: true,
        promoEnd: Date.now() + 86400000 * 3,
        views: 450,
        sales: 89,
        rating: 4.8,
        category: 'flagship'
    },
    {
        id: 2,
        name: 'Samsung Galaxy S24 Ultra',
        price: 13499000,
        oldPrice: 14999000,
        image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400&h=400&fit=crop',
        isPromo: true,
        promoEnd: Date.now() + 86400000 * 2,
        views: 380,
        sales: 72,
        rating: 4.7,
        category: 'flagship'
    },
    {
        id: 3,
        name: 'Xiaomi 14 Pro',
        price: 6999000,
        oldPrice: 7999000,
        image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop',
        isPromo: false,
        views: 520,
        sales: 145,
        rating: 4.6,
        category: 'premium'
    },
    {
        id: 4,
        name: 'Redmi Note 13 Pro',
        price: 3299000,
        oldPrice: 3799000,
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
        isPromo: true,
        promoEnd: Date.now() + 86400000 * 5,
        views: 890,
        sales: 234,
        rating: 4.5,
        category: 'budget'
    },
    {
        id: 5,
        name: 'OPPO Find X6 Pro',
        price: 8499000,
        oldPrice: 9499000,
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
        isPromo: false,
        views: 320,
        sales: 67,
        rating: 4.4,
        category: 'premium'
    },
    {
        id: 6,
        name: 'Realme GT 5',
        price: 4299000,
        oldPrice: 4799000,
        image: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop',
        isPromo: false,
        views: 450,
        sales: 123,
        rating: 4.3,
        category: 'budget'
    }
];

// Global o'zgaruvchilar
let currentUser = null;
let products = [];
let cart = [];
let comments = {};
let wishlist = [];
let activeTab = 'all';
let searchQuery = '';
let selectedProductForComment = null;
let selectedRating = 5;

// DOM elementlari
const authModal = document.getElementById('authModal');
const adminModal = document.getElementById('adminModal');
const commentModal = document.getElementById('commentModal');
const mobileMenu = document.getElementById('mobileMenu');

// Sahifa yuklanganda
document.addEventListener('DOMContentLoaded', async () => {
    loadData();
    initializeEventListeners();
    
    // Serverdan mahsulotlarni yuklash
    try {
        const response = await fetch(`${API_URL}/products`);
        const serverProducts = await response.json();
        if (serverProducts.length > 0) {
            products = serverProducts;
            saveData(DB_KEYS.PRODUCTS, products);
        }
    } catch (err) {
        console.error('Mahsulotlarni yuklash xatosi:', err);
    }
    
    renderAll();
    updateTimers();
    setInterval(updateTimers, 1000);
});


function loadData() {
    const savedProducts = localStorage.getItem(DB_KEYS.PRODUCTS);
    const savedUser = localStorage.getItem(DB_KEYS.USER);
    const savedCart = localStorage.getItem(DB_KEYS.CART);
    const savedComments = localStorage.getItem(DB_KEYS.COMMENTS);
    const savedWishlist = localStorage.getItem(DB_KEYS.WISHLIST);

    products = savedProducts ? JSON.parse(savedProducts) : initialProducts;
    currentUser = savedUser ? JSON.parse(savedUser) : null;
    cart = savedCart ? JSON.parse(savedCart) : [];
    comments = savedComments ? JSON.parse(savedComments) : {};
    wishlist = savedWishlist ? JSON.parse(savedWishlist) : [];

    if (!savedProducts) {
        saveData(DB_KEYS.PRODUCTS, products);
    }

    updateUserUI();
    updateCartCount();
    updateWishlistCount();
}


function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}


function initializeEventListeners() {
    // Auth modal
    document.getElementById('userBtn').addEventListener('click', handleUserButtonClick);
    document.getElementById('closeAuthModal').addEventListener('click', () => closeModal(authModal));
    document.getElementById('cancelAuth').addEventListener('click', () => closeModal(authModal));
    document.getElementById('authForm').addEventListener('submit', handleLogin);

    // Admin modal
    document.getElementById('closeAdminModal').addEventListener('click', () => closeModal(adminModal));
    document.getElementById('addProductForm').addEventListener('submit', handleAddProduct);
    document.getElementById('setPromoBtn').addEventListener('click', handleSetPromo);

    // Comment modal
    document.getElementById('closeCommentModal').addEventListener('click', () => closeModal(commentModal));
    document.getElementById('submitComment').addEventListener('click', handleSubmitComment);

    // Rating select
    document.querySelectorAll('#ratingSelect .star').forEach(star => {
        star.addEventListener('click', (e) => {
            selectedRating = parseInt(e.target.dataset.rating);
            updateRatingUI();
        });
    });

    // Tabs
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            activeTab = e.currentTarget.dataset.tab;
            updateTabsUI();
            renderProducts();
        });
    });

    // Search
    document.getElementById('searchInput').addEventListener('input', handleSearch);
    document.getElementById('mobileSearchInput').addEventListener('input', handleSearch);

    // Mobile menu
    document.getElementById('mobileMenuBtn').addEventListener('click', toggleMobileMenu);
    document.getElementById('cartBtn').addEventListener('click', showCart);
}

// User tugmasi bosilganda
function handleUserButtonClick() {
    if (currentUser) {
        if (currentUser.isAdmin) {
            openModal(adminModal);
            updateAdminProductsList();
        }
    } else {
        openModal(authModal);
    }
}

// Login
async function handleLogin(e) {
    e.preventDefault();
    
    const phoneInput = document.getElementById('phoneInput');
    const nameInput = document.getElementById('nameInput');
    
    if (!phoneInput || !nameInput) {
        console.error('Form elementlari topilmadi');
        alert('Formada xato');
        return;
    }
    
    const phone = phoneInput.value.trim();
    const name = nameInput.value.trim();

    if (!phone || !name) {
        alert('Telefon va ism kerak');
        return;
    }

    try {
        console.log('Login so\'rov yuborilmoqda:', { phone, name, url: API_URL });
        
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, name })
        });

        console.log('Server javob status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP xato: ${response.status}`);
        }

        const data = await response.json();
        console.log('Login response:', data);

        if (data.success && data.user) {
            currentUser = data.user;
            saveData(DB_KEYS.USER, currentUser);
            updateUserUI();
            closeModal(authModal);
            phoneInput.value = '';
            nameInput.value = '';

            if (currentUser.isAdmin) {
                alert('Admin sifatida kirdingiz! ✅');
            } else {
                alert(`Assalamu alaykum, ${currentUser.name}!`);
            }
        } else if (data.error) {
            alert(`Xato: ${data.error}`);
        } else {
            alert('Login xatosi - Serverdan noto\'g\'ri javob');
        }
    } catch (err) {
        console.error('Login xatosi:', err);
        alert(`Xato: ${err.message}`);
        
        // Fallback - mahalliy login
        if (confirm('Mahalliy tizimda kirilsinmi?')) {
            currentUser = { 
                id: Date.now(), 
                phone, 
                name, 
                isAdmin: phone.replace(/\D/g, '').includes('948802545') 
            };
            saveData(DB_KEYS.USER, currentUser);
            updateUserUI();
            closeModal(authModal);
            phoneInput.value = '';
            nameInput.value = '';
            alert(currentUser.isAdmin ? 'Admin sifatida kirdingiz! ✅' : `Assalamu alaykum, ${name}!`);
        }
    }
}

// Mahsulot qo'shish (Admin)
async function handleAddProduct(e) {
    e.preventDefault();
    
    if (!currentUser || !currentUser.isAdmin) {
        alert('Faqat admin mahsulot qo\'sha oladi!');
        return;
    }

    const name = document.getElementById('productName').value;
    const price = document.getElementById('productPrice').value;
    const oldPrice = document.getElementById('productOldPrice').value;
    const image = document.getElementById('productImage').value;
    const category = document.getElementById('productCategory').value;

    try {
        const response = await fetch(`${API_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone: currentUser.phone,
                name,
                price,
                oldPrice,
                image,
                category
            })
        });

        const data = await response.json();

        if (data.success) {
            products.push(data.product);
            saveData(DB_KEYS.PRODUCTS, products);
            renderAll();
            document.getElementById('addProductForm').reset();
            updateAdminProductsList();
            alert('Mahsulot muvaffaqiyatli qo\'shildi!');
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Mahsulot qo\'shish xatosi:', err);
        alert('Mahsulot qo\'shishda xato');
    }
}

// Aksiya belgilash
async function handleSetPromo() {
    const productId = parseInt(document.getElementById('promoProduct').value);
    const days = parseInt(document.getElementById('promoDays').value);

    if (!productId || !days) return;

    if (!currentUser || !currentUser.isAdmin) {
        alert('Faqat admin aksiya belgilashi mumkin!');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products/${productId}/promo`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                phone: currentUser.phone,
                days
            })
        });

        const data = await response.json();

        if (data.success) {
            const product = products.find(p => p.id === productId);
            if (product) {
                product.isPromo = data.product.isPromo;
                product.promoEnd = data.product.promoEnd;
                saveData(DB_KEYS.PRODUCTS, products);
                renderAll();
                alert(product.isPromo ? 'Aksiya belgilandi!' : 'Aksiya olib tashlandi!');
            }
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Aksiya belgilash xatosi:', err);
        alert('Aksiya belgilashda xato');
    }
}

// Admin products listini yangilash
function updateAdminProductsList() {
    const select = document.getElementById('promoProduct');
    select.innerHTML = '<option value="">Mahsulotni tanlang</option>';
    products.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.textContent = `${p.name} ${p.isPromo ? '(Aksiyada)' : ''}`;
        select.appendChild(option);
    });
}

// Savatga qo'shish
async function addToCart(product) {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        openModal(authModal);
        return;
    }

    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveData(DB_KEYS.CART, cart);
    updateCartCount();
    renderProducts();
    alert('Mahsulot savatga qo\'shildi!');
}

// Izoh qo'shish
async function handleSubmitComment() {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        closeModal(commentModal);
        openModal(authModal);
        return;
    }

    const commentText = document.getElementById('commentText').value.trim();
    
    if (!commentText || !selectedProductForComment) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                productId: selectedProductForComment,
                userId: currentUser.id,
                userName: currentUser.name,
                text: commentText,
                rating: selectedRating
            })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('commentText').value = '';
            selectedRating = 5;
            updateRatingUI();
            renderComments(selectedProductForComment);
            renderProducts();
            alert('Izoh qo\'shildi!');
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Izoh qo\'shish xatosi:', err);
        alert('Izoh qo\'shishda xato');
    }
}

// Izohlarni ko'rsatish
async function showComments(productId) {
    selectedProductForComment = productId;
    
    try {
        const response = await fetch(`${API_URL}/comments/${productId}`);
        const productComments = await response.json();
        comments[productId] = productComments;
        renderComments(productId);
        openModal(commentModal);
    } catch (err) {
        console.error('Izohlarni yuklash xatosi:', err);
        renderComments(productId);
        openModal(commentModal);
    }
}

function renderComments(productId) {
    const productComments = comments[productId] || [];
    const commentsList = document.getElementById('commentsList');
    
    if (productComments.length === 0) {
        commentsList.innerHTML = '<p style="text-align: center; color: #999;">Hozircha izohlar yo\'q</p>';
        return;
    }

    commentsList.innerHTML = productComments.map(comment => `
        <div class="comment-item">
            <div class="comment-header">
                <span class="comment-user">${comment.userName || comment.user}</span>
                <div class="comment-rating">
                    ${[...Array(5)].map((_, i) => 
                        `<span class="star ${i < comment.rating ? 'filled' : 'empty'}">★</span>`
                    ).join('')}
                </div>
            </div>
            <p class="comment-text">${comment.text}</p>
            <span class="comment-date">${comment.createdAt ? new Date(comment.createdAt).toLocaleDateString('uz-UZ') : comment.date}</span>
        </div>
    `).join('');
}

// Qidiruv
function handleSearch(e) {
    searchQuery = e.target.value.toLowerCase();
    renderProducts();
}

// Filtrlangan mahsulotlarni olish
function getFilteredProducts() {
    let filtered = [...products];

    // Qidiruv
    if (searchQuery) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(searchQuery)
        );
    }

    // Kategoriya bo'yicha
    switch (activeTab) {
        case 'promo':
            filtered = filtered.filter(p => p.isPromo && p.promoEnd > Date.now());
            break;
        case 'trend':
            filtered = filtered.filter(p => p.views > 400).sort((a, b) => b.views - a.views);
            break;
        case 'bestseller':
            filtered = filtered.filter(p => p.sales > 50).sort((a, b) => b.sales - a.sales);
            break;
        case 'cheap':
            filtered = filtered.filter(p => p.price < 5000000).sort((a, b) => a.price - b.price);
            break;
    }

    return filtered;
}

// Render funksiyalari
function renderAll() {
    renderPromoSection();
    renderProducts();
}

function renderPromoSection() {
    const promoProducts = products.filter(p => p.isPromo && p.promoEnd > Date.now());
    const promoSection = document.getElementById('promoSection');
    const promoGrid = document.getElementById('promoGrid');

    if (promoProducts.length === 0) {
        promoSection.style.display = 'none';
        return;
    }

    promoSection.style.display = 'block';
    promoGrid.innerHTML = promoProducts.map(product => createPromoCard(product)).join('');
    // init carousel (small timeout to ensure DOM nodes exist)
    setTimeout(() => initPromoCarousel(), 50);
}

function renderProducts() {
    const productsGrid = document.getElementById('productsGrid');
    const filtered = getFilteredProducts();

    if (filtered.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #999;">Mahsulotlar topilmadi</p>';
        return;
    }

    productsGrid.innerHTML = filtered.map(product => createProductCard(product)).join('');
}

function createPromoCard(product) {
    const discount = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
    
    return `
        <div class="promo-card">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}">
                <div class="discount-badge">-${discount}%</div>
                <div class="promo-timer" data-end="${product.promoEnd}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span class="timer-text"></span>
                </div>
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <div class="product-price">
                    <span class="old-price">${formatPrice(product.oldPrice)} so'm</span>
                    <span class="current-price">${formatPrice(product.price)} so'm</span>
                </div>
                <button class="add-to-cart-btn" onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    Savatga
                </button>
            </div>
        </div>
    `;
}

function createProductCard(product) {
    const productComments = comments[product.id] || [];
    const inWishlist = isInWishlist(product.id);
    
    return `
        <div class="product-card">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}">
                ${product.oldPrice ? `<div class="discount-badge">-${Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)}%</div>` : ''}
                <button class="wishlist-toggle ${inWishlist ? 'active' : ''}" onclick="toggleWishlist(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    <svg viewBox="0 0 24 24" fill="${inWishlist ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                    </svg>
                </button>
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <div class="product-rating">
                    <div class="rating-stars">
                        <span class="star filled">★</span>
                        <span class="rating-text">${product.rating.toFixed(1)}</span>
                    </div>
                    <span class="comment-count">(${productComments.length})</span>
                </div>
                <div class="product-price">
                    ${product.oldPrice ? `<span class="old-price">${formatPrice(product.oldPrice)} so'm</span>` : ''}
                    <span class="current-price">${formatPrice(product.price)} so'm</span>
                </div>
                <div class="product-stats">
                    <span>👁 ${product.views}</span>
                    <span>🛒 ${product.sales}</span>
                </div>
                <button class="add-to-cart-btn" onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                    Savatga qo'shish
                </button>
                <button class="comments-btn" onclick="showComments(${product.id})">
                    Izohlar (${productComments.length})
                </button>
            </div>
        </div>
    `;
}

// UI yangilash funksiyalari
function updateUserUI() {
    const userName = document.getElementById('userName');
    const userBtn = document.getElementById('userBtn');
    const mobileUserInfo = document.getElementById('mobileUserInfo');

    if (currentUser) {
        userName.textContent = currentUser.name;
        userBtn.onclick = handleUserButtonClick;
        mobileUserInfo.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.75rem; padding: 1rem; background: #f5f5f5; border-radius: 8px;">
                <svg style="width: 24px; height: 24px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <div>
                    <div style="font-weight: 600;">${currentUser.name}</div>
                    <div style="font-size: 0.85rem; color: #666;">${currentUser.phone}</div>
                </div>
            </div>
            ${currentUser.isAdmin ? '<button class="btn btn-primary" style="margin-top: 0.75rem; width: 100%;" onclick="openModal(adminModal); updateAdminProductsList(); toggleMobileMenu();">Admin Panel</button>' : ''}
        `;
    } else {
        userName.textContent = 'Kirish';
        userBtn.onclick = () => openModal(authModal);
        mobileUserInfo.innerHTML = `
            <button class="btn btn-primary" style="width: 100%;" onclick="openModal(authModal); toggleMobileMenu();">
                Tizimga kirish
            </button>
        `;
    }
}

function updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
}

function updateTabsUI() {
    document.querySelectorAll('.tab').forEach(tab => {
        if (tab.dataset.tab === activeTab) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
}

function updateRatingUI() {
    document.querySelectorAll('#ratingSelect .star').forEach((star, index) => {
        if (index < selectedRating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

function updateTimers() {
    document.querySelectorAll('.promo-timer').forEach(timer => {
        const endTime = parseInt(timer.dataset.end);
        const diff = endTime - Date.now();
        
        if (diff > 0) {
            const days = Math.floor(diff / 86400000);
            const hours = Math.floor((diff % 86400000) / 3600000);
            const mins = Math.floor((diff % 3600000) / 60000);
            const secs = Math.floor((diff % 60000) / 1000);
            
            const timerText = timer.querySelector('.timer-text');
            if (timerText) {
                timerText.textContent = `${days}k ${hours}s ${mins}d ${secs}s`;
            }
        } else {
            renderAll();
        }
    });
}

// Promo carousel functionality
let promoCarousel = {
    index: 0,
    total: 0,
    intervalId: null,
    isHover: false
};

function initPromoCarousel() {
    const promoGrid = document.getElementById('promoGrid');
    if (!promoGrid) return;

    const cards = promoGrid.querySelectorAll('.promo-card');
    promoCarousel.total = cards.length;
    promoCarousel.index = 0;

    const dotsContainer = document.getElementById('carouselDots');
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < promoCarousel.total; i++) {
            const btn = document.createElement('button');
            btn.dataset.index = i;
            btn.addEventListener('click', () => goToPromoSlide(i));
            dotsContainer.appendChild(btn);
        }
    }

    document.getElementById('carouselPrev').onclick = () => goToPromoSlide(promoCarousel.index - 1);
    document.getElementById('carouselNext').onclick = () => goToPromoSlide(promoCarousel.index + 1);

    const viewport = document.querySelector('.promo-viewport');
    if (!viewport || promoCarousel.total === 0) return;

    // pause on hover
    viewport.addEventListener('mouseenter', () => { promoCarousel.isHover = true; stopPromoAutoplay(); });
    viewport.addEventListener('mouseleave', () => { promoCarousel.isHover = false; startPromoAutoplay(); });

    goToPromoSlide(0);
    startPromoAutoplay();
    window.addEventListener('resize', () => goToPromoSlide(promoCarousel.index));
}

// Delivery Functions
function openGoogleMaps() {
    const url = 'https://www.google.com/maps/search/Toshkent,+Uzbekistan';
    window.open(url, '_blank');
}

function showAPSInfo() {
    alert('APS Pochta:\n\nTezkor va xavfsiz yetkazib berish\n\n📞 +998 (71) 200-20-20\n📧 info@aps.uz\n\nYetkazib berish vaqti: 2-3 kun');
}

function showOfficeInfo() {
    alert('TezFon Ofisi:\n\nToshkent: Amir Temur ko\'chasi, 100\n\nIshchi vaqti:\nDushanba - Juma: 9:00 - 21:00\nShanba - Yakshanba: 10:00 - 20:00\n\n☎️ +998 (94) 880-25-45');
}

// Reviews Section
const reviews = [
    { name: 'Ali Madomirov', rating: 5, text: 'Juda yaxshi sayt! Tez yetkazib berildi va mahsulot sifatli.' },
    { name: 'Fatima Xalimova', rating: 5, text: 'Admin tez javob berdi. Mahsulot asliydir va arzon narxda.' },
    { name: 'Sardor Tojiboev', rating: 4, text: 'Saytdan mahsulot olgan edim. Yaxshi xizmat berdilar.' },
    { name: 'Zarina Sabirova', rating: 5, text: 'Boshqa do\'konlardan arzonroq va sifatli telefonlar mavjud.' },
];

function renderReviews() {
    const reviewsGrid = document.getElementById('reviewsGrid');
    if (!reviewsGrid) return;
    
    reviewsGrid.innerHTML = reviews.map((review, idx) => `
        <div class="review-card">
            <div class="review-header">
                <div class="review-avatar">${review.name.charAt(0)}</div>
                <div>
                    <div class="review-author">${review.name}</div>
                    <div class="review-rating">${'⭐'.repeat(review.rating)}</div>
                </div>
            </div>
            <p class="review-text">"${review.text}"</p>
        </div>
    `).join('');

    // Init reviews carousel
    setTimeout(() => initReviewsCarousel(), 50);
}

let reviewsCarousel = { index: 0, total: 0 };

function initReviewsCarousel() {
    const reviewsGrid = document.getElementById('reviewsGrid');
    if (!reviewsGrid) return;
    
    reviewsCarousel.total = reviewsGrid.querySelectorAll('.review-card').length;
    
    document.getElementById('reviewsPrev').onclick = () => slideReviews(-1);
    document.getElementById('reviewsNext').onclick = () => slideReviews(1);
    
    slideReviews(0);
}

function slideReviews(dir) {
    reviewsCarousel.index += dir;
    if (reviewsCarousel.index < 0) reviewsCarousel.index = reviewsCarousel.total - 1;
    if (reviewsCarousel.index >= reviewsCarousel.total) reviewsCarousel.index = 0;
    
    const reviewsGrid = document.getElementById('reviewsGrid');
    if (!reviewsGrid) return;
    
    const cardWidth = 320;
    const gap = 24;
    const offset = (cardWidth + gap) * reviewsCarousel.index;
    reviewsGrid.style.transform = `translateX(-${offset}px)`;
}

// Update renderAll function to include reviews
const originalRenderAll = renderAll;
renderAll = function() {
    originalRenderAll();
    renderReviews();
};

function getCardGap(promoGrid) {
    const cs = getComputedStyle(promoGrid);
    const gap = parseFloat(cs.gap || cs.columnGap || '32') || 32;
    return gap;
}

function goToPromoSlide(i) {
    const promoGrid = document.getElementById('promoGrid');
    if (!promoGrid) return;
    const cards = promoGrid.querySelectorAll('.promo-card');
    if (cards.length === 0) return;

    if (i < 0) i = promoCarousel.total - 1;
    if (i >= promoCarousel.total) i = 0;
    promoCarousel.index = i;

    const firstCard = cards[0];
    const cardWidth = firstCard.getBoundingClientRect().width;
    const gap = getCardGap(promoGrid);
    const offset = (cardWidth + gap) * i;

    promoGrid.style.transform = `translateX(-${offset}px)`;

    // update dots
    const dots = document.querySelectorAll('.carousel-dots button');
    dots.forEach(d => d.classList.remove('active'));
    if (dots[i]) dots[i].classList.add('active');
}

function startPromoAutoplay() {
    stopPromoAutoplay();
    promoCarousel.intervalId = setInterval(() => {
        if (!promoCarousel.isHover) goToPromoSlide(promoCarousel.index + 1);
    }, 4000);
}

function stopPromoAutoplay() {
    if (promoCarousel.intervalId) {
        clearInterval(promoCarousel.intervalId);
        promoCarousel.intervalId = null;
    }
}

// Modal funksiyalari
function openModal(modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modal) {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function toggleMobileMenu() {
    mobileMenu.classList.toggle('active');
}

// Savat
function showCart() {
    // Savatga o'tish (alohida sahifa)
    window.location.href = 'cart.html';
}

// Sevimlilar funksiyalari
async function toggleWishlist(product) {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        openModal(authModal);
        return;
    }

    try {
        const response = await fetch(`${API_URL}/wishlist`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                productId: product.id
            })
        });

        const data = await response.json();

        if (data.success) {
            if (data.action === 'added') {
                wishlist.push(product);
                alert('❤️ Sevimlilarga qo\'shildi!');
            } else {
                wishlist = wishlist.filter(w => w.id !== product.id);
                alert('💔 Sevimlilardan o\'chirildi!');
            }
            
            saveData(DB_KEYS.WISHLIST, wishlist);
            updateWishlistCount();
            renderProducts();
        } else {
            alert('Xato: ' + data.error);
        }
    } catch (err) {
        console.error('Wishlist xatosi:', err);
        
        // Fallback - mahalliy saqlash
        const existingIndex = wishlist.findIndex(w => w.id === product.id);
        if (existingIndex >= 0) {
            wishlist.splice(existingIndex, 1);
            alert('💔 Sevimlilardan o\'chirildi!');
        } else {
            wishlist.push(product);
            alert('❤️ Sevimlilarga qo\'shildi!');
        }
        
        saveData(DB_KEYS.WISHLIST, wishlist);
        updateWishlistCount();
        renderProducts();
    }
}

function updateWishlistCount() {
    const wishlistCount = document.getElementById('wishlistCount');
    if (wishlistCount) {
        wishlistCount.textContent = wishlist.length;
        wishlistCount.style.display = wishlist.length > 0 ? 'flex' : 'none';
    }
}

function isInWishlist(productId) {
    return wishlist.some(w => w.id === productId);
}

function showWishlist() {
    if (!currentUser) {
        alert('Iltimos avval tizimga kiring!');
        openModal(authModal);
        return;
    }

    if (wishlist.length === 0) {
        alert('Sevimlilar ro\'yxati bo\'sh!');
        return;
    }

    const wishlistItems = wishlist.map(item => 
        `❤️ ${item.name} - ${formatPrice(item.price)} so'm`
    ).join('\n');
    
    alert(`SEVIMLILAR:\n\n${wishlistItems}\n\nJami: ${wishlist.length} ta mahsulot`);
}

// Yordamchi funksiyalar
function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

// Modal tashqarisiga bosilganda yopish
window.addEventListener('click', (e) => {
    if (e.target === authModal) closeModal(authModal);
    if (e.target === adminModal) closeModal(adminModal);
    if (e.target === commentModal) closeModal(commentModal);
});