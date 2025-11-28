const API_URL = 'http://localhost:3000/api';
window.API_URL = API_URL;

console.log('Auth script loaded');

// DOM Elements - Select them dynamically inside init to ensure they exist
let loginForm, signupForm, userBtn, menuBtn, navLinks, logoutBtn;

// Initialize
function initAuth() {
    console.log('Initializing Auth...');
    
    loginForm = document.getElementById('login-form');
    signupForm = document.getElementById('signup-form');
    userBtn = document.getElementById('user-btn');
    menuBtn = document.getElementById('menu-btn');
    navLinks = document.querySelector('.nav-links');
    logoutBtn = document.getElementById('logout-btn');
    const userDropdown = document.getElementById('user-dropdown');

    updateAuthUI();
    
    if (loginForm) {
        console.log('Login form found, attaching listener');
        loginForm.addEventListener('submit', handleLogin);
    } else {
        console.log('Login form not found on this page');
    }
    
    if (signupForm) {
        console.log('Signup form found, attaching listener');
        signupForm.addEventListener('submit', handleSignup);
    } else {
        console.log('Signup form not found on this page');
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    if (userBtn) {
        userBtn.addEventListener('click', (e) => handleUserClick(e, userDropdown));
    }

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (userDropdown && userBtn && !userBtn.contains(e.target) && !userDropdown.contains(e.target)) {
            userDropdown.classList.remove('active');
        }
    });

    if (menuBtn && navLinks) {
        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }
    
    // Handle Logout from Dropdown
    const logoutBtnDropdown = document.getElementById('logout-btn-dropdown');
    if (logoutBtnDropdown) {
        logoutBtnDropdown.addEventListener('click', () => {
            logout();
        });
    }

    // Handle Demo Login Button
    const demoLoginBtn = document.getElementById('demo-login-btn');
    if (demoLoginBtn) {
        demoLoginBtn.addEventListener('click', handleDemoLogin);
    }
}

// Update UI based on auth state
function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('user'));
    
    // Update navigation if elements exist
    if (userBtn) {
        if (user) {
            // Optional: Change icon color or add a badge to indicate logged in
            userBtn.style.color = 'var(--primary)';
            userBtn.setAttribute('title', `Logged in as ${user.name}`);
        } else {
            // Reset style
            userBtn.style.color = '';
            userBtn.setAttribute('title', 'Sign In / Sign Up');
        }
    }
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('error-msg');
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'index.html';
        } else {
            throw new Error(data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login Error:', error);
        if (errorMsg) {
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
        }
        // Fallback for demo purposes if no server
        if (error.message.includes('Failed to fetch')) {
             alert('Server not reachable. Logging in as demo user.');
             const demoUser = { name: 'Demo User', email: email };
             localStorage.setItem('user', JSON.stringify(demoUser));
             window.location.href = 'index.html';
        }
    }
}

// Handle Signup
async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('error-msg');

    try {
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'index.html';
        } else {
            throw new Error(data.message || 'Signup failed');
        }
    } catch (error) {
        console.error('Signup Error:', error);
        if (errorMsg) {
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
        }
         // Fallback for demo purposes if no server
        if (error.message.includes('Failed to fetch')) {
             alert('Server not reachable. Signing up as demo user.');
             const demoUser = { name: name, email: email };
             localStorage.setItem('user', JSON.stringify(demoUser));
             window.location.href = 'index.html';
        }
    }
}

// Handle User Icon Click
function handleUserClick(e, userDropdown) {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user) {
        // Toggle Dropdown
        if (userDropdown) {
            userDropdown.classList.toggle('active');
        } else {
            window.location.href = 'profile.html';
        }
    } else {
        window.location.href = 'login.html';
    }
}

// Global Logout
window.logout = function() {
    localStorage.removeItem('user');
    window.location.href = 'index.html';
};

function handleLogout() {
    window.logout();
}

// Handle Demo Login
function handleDemoLogin() {
    const demoUser = { 
        name: 'Demo User', 
        email: 'demo@example.com',
        picture: 'https://ui-avatars.com/api/?name=Demo+User&background=random' 
    };
    localStorage.setItem('user', JSON.stringify(demoUser));
    window.location.href = 'index.html';
}

// Google Auth Handler
function handleCredentialResponse(response) {
    console.log('Google Auth Response received');
    
    // Check if running on file protocol
    if (window.location.protocol === 'file:') {
        const confirmDemo = confirm(
            'Google Sign-In does not work on "file://" protocol due to security restrictions.\n\n' +
            'Would you like to login as a Demo User instead?'
        );
        
        if (confirmDemo) {
            const demoUser = { 
                name: 'Google Demo User', 
                email: 'google.demo@example.com',
                picture: 'https://lh3.googleusercontent.com/a/default-user=s96-c' 
            };
            localStorage.setItem('user', JSON.stringify(demoUser));
            window.location.href = 'index.html';
        }
        return;
    }

    fetch(`${API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: response.credential })
    })
    .then(res => res.json())
    .then(data => {
        if (data.user) {
            localStorage.setItem('user', JSON.stringify(data.user));
            window.location.href = 'index.html';
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    })
    .catch(err => {
        console.error('Error:', err);
        // Fallback for demo purposes
        alert('Server not reachable or Google Sign-In failed. Logging in as Demo User.');
        const demoUser = { 
            name: 'Google Demo User', 
            email: 'google.demo@example.com',
            picture: 'https://lh3.googleusercontent.com/a/default-user=s96-c' 
        };
        localStorage.setItem('user', JSON.stringify(demoUser));
        window.location.href = 'index.html';
    });
}
window.handleCredentialResponse = handleCredentialResponse;

// Run
document.addEventListener('DOMContentLoaded', initAuth);
