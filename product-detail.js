const API_URL = 'http://localhost:3000/api';
const DB_KEYS = {
    USER: 'phone_store_user',
    CART: 'phone_store_cart',
    WISHLIST: 'phone_store_wishlist',
    COMPARE: 'phone_store_compare'
};

let currentUser = null;
let cart = [];
let wishlist = [];
let compareList = [];
let currentProduct = null;
let selectedRating = 5;

// URL dan mahsulot ID olish
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

// DOM elementlari
const authModal = document.get

function loadUser()