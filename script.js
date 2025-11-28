// Products Data
const API_URL = 'http://localhost:3000/api';
let products = [];

const DEFAULT_PRODUCTS = [
  {
    "id": 1,
    "name": "Premium UI Kit",
    "price": 49.99,
    "description": "A comprehensive UI kit for modern web applications. Includes 500+ components, dark mode support, and Figma files.",
    "image": "https://placehold.co/600x400/2563eb/ffffff?text=UI+Kit",
    "category": "Design",
    "filename": "premium-ui-kit.zip"
  },
  {
    "id": 2,
    "name": "Icon Pack Pro",
    "price": 29.99,
    "description": "Over 2000+ vector icons in 3 styles: Outline, Filled, and Duotone. Perfect for any project.",
    "image": "https://placehold.co/600x400/7c3aed/ffffff?text=Icons",
    "category": "Design",
    "filename": "icon-pack-pro.zip"
  },
  {
    "id": 3,
    "name": "SaaS Starter Template",
    "price": 99.99,
    "description": "Production-ready Next.js template with authentication, stripe integration, and dashboard.",
    "image": "https://placehold.co/600x400/059669/ffffff?text=SaaS+Template",
    "category": "Development",
    "filename": "saas-starter.zip"
  },
  {
    "id": 4,
    "name": "E-book: Mastering CSS",
    "price": 19.99,
    "description": "Deep dive into modern CSS techniques, Grid, Flexbox, and animations.",
    "image": "https://placehold.co/600x400/db2777/ffffff?text=CSS+Book",
    "category": "Education",
    "filename": "mastering-css.pdf"
  },
  {
    "id": 5,
    "name": "Productivity Dashboard",
    "price": 39.99,
    "description": "A React-based dashboard template to boost your productivity app development.",
    "image": "https://placehold.co/600x400/ea580c/ffffff?text=Dashboard",
    "category": "Development",
    "filename": "productivity-dashboard.zip"
  },
  {
    "id": 6,
    "name": "Abstract 3D Pack",
    "price": 59.99,
    "description": "High-quality 3D abstract shapes and backgrounds for your landing pages.",
    "image": "https://placehold.co/600x400/0891b2/ffffff?text=3D+Pack",
    "category": "Design",
    "filename": "abstract-3d-pack.zip"
  },
  {
    "id": 7,
    "name": "Instagram Post Templates Bundle",
    "price": 24.99,
    "description": "50+ professionally designed Instagram post templates. Editable in Canva and Photoshop.",
    "image": "https://placehold.co/600x400/E1306C/ffffff?text=Insta+Posts",
    "category": "Instagram",
    "filename": "insta-posts.zip"
  },
  {
    "id": 8,
    "name": "Viral Instagram Reels Pack",
    "price": 34.99,
    "description": "Engaging video templates for Instagram Reels. Boost your reach with these trendy designs.",
    "image": "https://placehold.co/600x400/833AB4/ffffff?text=Insta+Reels",
    "category": "Instagram",
    "filename": "insta-reels.zip"
  }
];

// ...



// State
let cart = [];
let isCartOpen = false;

// DOM Elements
// DOM Elements
let productsGrid;
let cartBtn;
let cartOverlay;
let closeCartBtn;
let cartItemsContainer;
let cartCount;
let cartTotal;
let checkoutBtn;
let searchInput;
let categoryFilter;

// Initialize
import { products as importedProducts } from './products.js';

// Initialize
async function init() {
    // Initialize DOM Elements
    productsGrid = document.getElementById('products-grid');
    cartBtn = document.getElementById('cart-btn');
    cartOverlay = document.getElementById('cart-overlay');
    closeCartBtn = document.getElementById('close-cart');
    cartItemsContainer = document.getElementById('cart-items');
    cartCount = document.getElementById('cart-count');
    cartTotal = document.getElementById('cart-total');
    checkoutBtn = document.getElementById('checkout-btn');
    searchInput = document.getElementById('search-input');
    categoryFilter = document.getElementById('category-filter');

    // Load products directly
    const customProducts = JSON.parse(localStorage.getItem('customProducts')) || [];
    products = [...importedProducts, ...customProducts];
    
    console.log('Products loaded. Static:', importedProducts.length, 'Custom:', customProducts.length, 'Total:', products.length);
    renderProducts();
    
    setupEventListeners();
    loadCart();
}

// Removed loadLocalProducts as it is no longer needed

// Render Products
function renderProducts(filterText = '', category = 'all') {
    productsGrid.innerHTML = '';
    
    const filteredProducts = products.filter(product => {
        const matchesText = product.name.toLowerCase().includes(filterText.toLowerCase()) || 
                            product.description.toLowerCase().includes(filterText.toLowerCase());
        const matchesCategory = category === 'all' || product.category === category;
        
        // Map 'Design' to UI Kits/Icons for better UX if needed, or keep strict
        // For now, strict matching based on value
        
        return matchesText && matchesCategory;
    });

    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No products found.</p>';
        return;
    }

    filteredProducts.forEach(product => {
        const productCard = document.createElement('article'); // Changed to article for semantic HTML
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-footer">
                    <span class="product-price">$${product.price}</span>
                    <button class="btn btn-add add-to-cart-btn" data-id="${product.id}">
                        Add to Cart
                    </button>
                </div>
            </div>
        `;
        productsGrid.appendChild(productCard);
    });

    // Re-attach event listeners for new buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const productId = parseInt(e.target.dataset.id);
            addToCart(productId);
        });
    });
}

// Cart Logic
window.addToCart = function(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        cart.push(product);
        updateCart();
        openCart();
        saveCart();
    }
};

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCart();
    saveCart();
}

window.removeFromCart = removeFromCart;

function updateCart() {
    // Update Count
    cartCount.textContent = cart.length;
    
    // Update Items
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p style="text-align: center; color: var(--text-muted);">Your cart is empty</p>';
    } else {
        cartItemsContainer.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.name}</div>
                    <div class="cart-item-price">$${item.price}</div>
                    <button onclick="removeFromCart(${index})" style="color: red; border: none; background: none; font-size: 0.8rem; margin-top: 0.5rem; padding: 0;">Remove</button>
                </div>
            </div>
        `).join('');
    }

    // Update Total
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    cartTotal.textContent = `$${total.toFixed(2)}`;
}

function toggleCart() {
    isCartOpen = !isCartOpen;
    if (isCartOpen) {
        cartOverlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    } else {
        cartOverlay.classList.remove('open');
        document.body.style.overflow = '';
    }
}

function openCart() {
    isCartOpen = true;
    cartOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    isCartOpen = false;
    cartOverlay.classList.remove('open');
    document.body.style.overflow = '';
}

// Local Storage
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function loadCart() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCart();
    }
}

// Event Listeners
function setupEventListeners() {
    cartBtn.addEventListener('click', toggleCart);
    closeCartBtn.addEventListener('click', closeCart);
    
    cartOverlay.addEventListener('click', (e) => {
        if (e.target === cartOverlay) {
            closeCart();
        }
    });

    // Search & Filter Logic
    function handleFilter() {
        const text = searchInput.value;
        const category = categoryFilter.value;
        renderProducts(text, category);
    }

    if (searchInput) {
        searchInput.addEventListener('input', handleFilter);
    }
    if (categoryFilter) {
        categoryFilter.addEventListener('change', handleFilter);
    }

    // Initialize Cashfree
    let cashfree;
    if (typeof Cashfree !== 'undefined') {
        cashfree = Cashfree({
            mode: "sandbox",
        });
    } else {
        console.warn('Cashfree SDK not loaded. Checkout will not work.');
    }

    checkoutBtn.addEventListener('click', async () => {
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }

        const currentUser = JSON.parse(localStorage.getItem('user'));
        if (!currentUser) {
            alert('Please sign in to checkout.');
            window.location.href = 'login.html';
            return;
        }

        try {
            // 1. Create Order
            const res = await fetch(`${API_URL}/create-order`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: currentUser.id, items: cart })
            });

            const data = await res.json();

            if (res.ok && data.payment_session_id) {
                // 2. Open Cashfree Checkout
                if (cashfree) {
                    const checkoutOptions = {
                        paymentSessionId: data.payment_session_id,
                        redirectTarget: "_self",
                    };
                    cashfree.checkout(checkoutOptions);
                } else {
                    alert('Payment gateway not initialized. Please check your internet connection.');
                }
            } else {
                alert(`Checkout failed: ${data.error || 'Unknown error'}`);
            }
        } catch (err) {
            console.error(err);
            alert('Checkout failed. Is the server running?');
        }
    });
}


// Start
document.addEventListener('DOMContentLoaded', init);
