document.addEventListener('DOMContentLoaded', () => {
    // Security Check
    const isAuthenticated = sessionStorage.getItem('isAdmin');
    
    if (!isAuthenticated) {
        const password = prompt('Enter Admin Password:');
        if (password === 'admin123') {
            sessionStorage.setItem('isAdmin', 'true');
        } else {
            alert('Access Denied');
            window.location.href = 'index.html';
            return; // Stop execution
        }
    }

    const uploadForm = document.getElementById('upload-form');

    uploadForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // 1. Get Values
        const name = document.getElementById('product-name').value;
        const price = parseFloat(document.getElementById('product-price').value);
        const category = document.getElementById('product-category').value;
        const description = document.getElementById('product-description').value;
        const image = document.getElementById('product-image').value;
        const filename = document.getElementById('product-file').value;

        // 2. Create Product Object
        const newProduct = {
            id: Date.now(), // Simple unique ID
            name,
            price,
            category,
            description,
            image,
            filename
        };

        // 3. Save to LocalStorage
        saveProduct(newProduct);

        // 4. Feedback
        alert('Product uploaded successfully!');
        uploadForm.reset();
    });
});

function saveProduct(product) {
    // Get existing custom products
    let customProducts = JSON.parse(localStorage.getItem('customProducts')) || [];
    
    // Add new product
    customProducts.push(product);
    
    // Save back
    localStorage.setItem('customProducts', JSON.stringify(customProducts));
    
    console.log('Product saved:', product);
    console.log('Total custom products:', customProducts.length);
}
