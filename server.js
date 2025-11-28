require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname)); // Serve static files from current directory

// Helper to read users
const readUsers = () => {
    if (!fs.existsSync(DB_FILE)) {
        return [];
    }
    const data = fs.readFileSync(DB_FILE);
    return JSON.parse(data);
};

// Helper to write users
const writeUsers = (users) => {
    fs.writeFileSync(DB_FILE, JSON.stringify(users, null, 2));
};

// Routes
app.post('/api/signup', (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const users = readUsers();

    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'User already exists' });
    }

    const newUser = { id: Date.now(), name, email, password };
    users.push(newUser);
    writeUsers(users);

    res.status(201).json({ message: 'User created successfully', user: { id: newUser.id, name: newUser.name, email: newUser.email } });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const users = readUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
});

const { OAuth2Client } = require('google-auth-library');
const GOOGLE_CLIENT_ID = '603456067130-cgnsgkgd9jkv0ssbstqcugbfinllk3j7.apps.googleusercontent.com';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

app.post('/api/auth/google', async (req, res) => {
    const { token } = req.body;
    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        
        const { email, name, sub: googleId } = payload;
        
        // Check if user exists in database.json
        const users = readUsers();
        let user = users.find(u => u.email === email);
        
        if (!user) {
            // Create new user
            user = { id: Date.now(), name, email, googleId };
            users.push(user);
            writeUsers(users);
        } else if (!user.googleId) {
            // Link Google ID to existing user if email matches
            user.googleId = googleId;
            // Update user in array (find returns reference, so this works, but let's be safe)
            const index = users.findIndex(u => u.email === email);
            users[index] = user;
            writeUsers(users);
        }
        
        res.json({ message: 'Login successful', user });
    } catch (error) {
        console.error('Google Auth Error:', error);
        res.status(401).json({ error: 'Invalid token' });
    }
});

const { Cashfree } = require('cashfree-pg');

// Initialize Cashfree
Cashfree.XClientId = process.env.CASHFREE_APP_ID;
Cashfree.XClientSecret = process.env.CASHFREE_SECRET_KEY;
Cashfree.XEnvironment = Cashfree.Environment[process.env.CASHFREE_ENV || 'SANDBOX'];

if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
    console.warn('WARNING: Cashfree API keys not found in .env file. Payments will not work.');
}

app.post('/api/create-order', async (req, res) => {
    const { userId, items } = req.body;

    if (!userId || !items || !Array.isArray(items)) {
        return res.status(400).json({ error: 'Invalid data' });
    }

    const users = readUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => sum + item.price, 0);
    const orderId = `ORDER_${Date.now()}_${userId}`;

    const request = {
        order_amount: totalAmount,
        order_currency: 'INR',
        order_id: orderId,
        customer_details: {
            customer_id: `CUST_${userId}`,
            customer_phone: '9999999999',
            customer_name: user.name,
            customer_email: user.email
        },
        order_meta: {
            return_url: `http://localhost:3000/library.html?order_id={order_id}`
        }
    };

    try {
        const response = await Cashfree.PGCreateOrder('2023-08-01', request);
        res.json(response.data);
    } catch (error) {
        console.error('Error creating order:', error.response?.data?.message || error.message);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

app.post('/api/verify-payment', async (req, res) => {
    const { orderId } = req.body;

    try {
        const response = await Cashfree.PGOrderFetchPayments('2023-08-01', orderId);
        const payments = response.data;
        
        // Check if any payment is successful
        const successfulPayment = payments.find(p => p.payment_status === 'SUCCESS');

        if (successfulPayment) {
             // In a real app, you would add items to the library here based on the order
             // For this demo, we'll assume the client handles the library update or we'd need to store order details
             res.json({ status: 'SUCCESS' });
        } else {
            res.json({ status: 'PENDING' });
        }
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ error: 'Failed to verify payment' });
    }
});

app.post('/api/purchase', (req, res) => {
    const { userId, items } = req.body;

    if (!userId || !items || !Array.isArray(items)) {
        return res.status(400).json({ error: 'Invalid data' });
    }

    const users = readUsers();
    const userIndex = users.findIndex(u => u.id === userId);

    if (userIndex === -1) {
        return res.status(404).json({ error: 'User not found' });
    }

    // Initialize library if not exists
    if (!users[userIndex].library) {
        users[userIndex].library = [];
    }

    // Add items avoiding duplicates
    items.forEach(item => {
        if (!users[userIndex].library.find(i => i.id === item.id)) {
            users[userIndex].library.push(item);
        }
    });

    writeUsers(users);
    res.json({ message: 'Purchase successful', library: users[userIndex].library });
});

app.get('/api/library', (req, res) => {
    const userId = parseInt(req.query.userId);

    if (!userId) {
        return res.status(400).json({ error: 'User ID required' });
    }

    const users = readUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    res.json({ library: user.library || [] });
});

// Get Products
app.get('/api/products', (req, res) => {
    const productsPath = path.join(__dirname, 'products.json');
    if (fs.existsSync(productsPath)) {
        const products = JSON.parse(fs.readFileSync(productsPath));
        res.json(products);
    } else {
        res.status(404).json({ error: 'Products not found' });
    }
});

// Secure Download Endpoint
app.get('/api/download', (req, res) => {
    const userId = parseInt(req.query.userId);
    const productId = parseInt(req.query.productId);

    if (!userId || !productId) {
        return res.status(400).send('Missing userId or productId');
    }

    const users = readUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
        return res.status(404).send('User not found');
    }

    // Check if user owns the product
    const hasProduct = user.library && user.library.find(p => p.id === productId);

    if (!hasProduct) {
        return res.status(403).send('Access denied: You have not purchased this product.');
    }

    // Get filename from products.json
    const productsPath = path.join(__dirname, 'products.json');
    const products = JSON.parse(fs.readFileSync(productsPath));
    const product = products.find(p => p.id === productId);

    if (!product || !product.filename) {
        return res.status(404).send('File not found');
    }

    const filePath = path.join(__dirname, 'assets', 'downloads', product.filename);

    if (fs.existsSync(filePath)) {
        res.download(filePath);
    } else {
        res.status(404).send('File not found on server');
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
