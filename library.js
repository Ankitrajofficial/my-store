const API_URL = 'http://localhost:3000/api';
const libraryGrid = document.getElementById('library-grid');
const currentUser = JSON.parse(localStorage.getItem('user'));

async function initLibrary() {
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/library?userId=${currentUser.id}`);
        const data = await res.json();

        if (res.ok) {
            renderLibrary(data.library);
        } else {
            libraryGrid.innerHTML = `<p style="color: red;">Error loading library: ${data.error}</p>`;
        }
    } catch (err) {
        libraryGrid.innerHTML = `<p style="color: red;">Failed to connect to server.</p>`;
    }
}

function renderLibrary(items) {
    if (items.length === 0) {
        libraryGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 4rem 0;">
                <p style="font-size: 1.2rem; color: var(--text-muted); margin-bottom: 1.5rem;">You haven't purchased any items yet.</p>
                <a href="index.html#products" class="btn btn-primary">Browse Store</a>
            </div>
        `;
        return;
    }

    libraryGrid.innerHTML = items.map(item => `
        <article class="product-card">
            <img src="${item.image}" alt="${item.name}" class="product-image">
            <div class="product-info">
                <div class="product-category">${item.category}</div>
                <h3 class="product-title">${item.name}</h3>
                <p class="product-description">${item.description}</p>
                <div class="product-footer">
                    <button class="btn btn-primary" style="width: 100%;" onclick="downloadItem(${item.id})">
                        Download
                    </button>
                </div>
            </div>
        </article>
    `).join('');
}

window.downloadItem = function(itemId) {
    const url = `${API_URL}/download?userId=${currentUser.id}&productId=${itemId}`;
    window.location.href = url;
};

document.addEventListener('DOMContentLoaded', initLibrary);
