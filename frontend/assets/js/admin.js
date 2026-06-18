(function () {
    var ADMIN_SESSION_KEY = 'nanb_admin_session';
    var ADMIN_CREDENTIALS = {
        username: 'admin',
        password: 'admin@2026'
    };

    function escapeHtml(text) {
        var div = document.createElement('div');
        div.textContent = text == null ? '' : String(text);
        return div.innerHTML;
    }

    function formatPrice(price) {
        return Number(price || 0).toLocaleString();
    }

    function getAdminSession() {
        try {
            var raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function setAdminSession(username) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
            username: username,
            loggedInAt: new Date().toISOString()
        }));
    }

    function clearAdminSession() {
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }

    function isAdminLoggedIn() {
        return !!getAdminSession();
    }

    function showLogin() {
        document.getElementById('adminLoginSection').classList.remove('d-none');
        document.getElementById('adminDashboardSection').classList.add('d-none');
        document.getElementById('adminLogoutBtn').classList.add('d-none');
        document.getElementById('adminBackBtn').classList.add('d-none');
    }

    function showDashboard() {
        document.getElementById('adminLoginSection').classList.add('d-none');
        document.getElementById('adminDashboardSection').classList.remove('d-none');
        document.getElementById('adminLogoutBtn').classList.remove('d-none');
        document.getElementById('adminBackBtn').classList.remove('d-none');
    }

    function getLocalUsers() {
        if (window.NaNbApi && typeof NaNbApi.getLocalUsers === 'function') {
            return NaNbApi.getLocalUsers();
        }
        try {
            return JSON.parse(localStorage.getItem('nanb_users') || '[]');
        } catch (error) {
            return [];
        }
    }

    function getNewsletterSubscribers() {
        try {
            var list = JSON.parse(localStorage.getItem('newsletterSubscribers') || '[]');
            return Array.isArray(list) ? list : [];
        } catch (error) {
            return [];
        }
    }

    function collectLocalOrders() {
        var orders = [];
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var key = localStorage.key(i);
                if (!key || key.indexOf('nanb_orders__') !== 0) continue;
                var customerEmail = key.slice('nanb_orders__'.length);
                var parsed = JSON.parse(localStorage.getItem(key) || '[]');
                if (!Array.isArray(parsed)) continue;
                parsed.forEach(function (order) {
                    orders.push(Object.assign({}, order, { customerEmail: customerEmail }));
                });
            }
        } catch (error) {}

        orders.sort(function (a, b) {
            return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
        });
        return orders;
    }

    async function loadProducts() {
        if (window.NaNbApi && typeof NaNbApi.loadProducts === 'function') {
            try {
                return await NaNbApi.loadProducts();
            } catch (error) {
                console.warn('API products unavailable, using local catalog.', error);
            }
        }

        if (window.NANB_PRODUCTS && window.NANB_PRODUCTS.length) {
            return window.NANB_PRODUCTS;
        }

        try {
            var response = await fetch('assets/data/products.json');
            if (response.ok) {
                var data = await response.json();
                if (window.NaNbProductTransform && typeof NaNbProductTransform.transformProducts === 'function') {
                    return NaNbProductTransform.transformProducts(data);
                }
                return data;
            }
        } catch (error) {}

        return [];
    }

    function renderEmptyRow(colspan, message) {
        return '<tr><td colspan="' + colspan + '" class="text-center text-muted py-4">' + escapeHtml(message) + '</td></tr>';
    }

    async function renderDashboard() {
        var products = await loadProducts();
        var users = getLocalUsers();
        var orders = collectLocalOrders();
        var subscribers = getNewsletterSubscribers();

        document.getElementById('statProducts').textContent = products.length;
        document.getElementById('statUsers').textContent = users.length;
        document.getElementById('statOrders').textContent = orders.length;
        document.getElementById('statNewsletter').textContent = subscribers.length;

        document.getElementById('adminProductBadge').textContent = products.length + ' items';
        document.getElementById('adminOrderBadge').textContent = orders.length + ' orders';
        document.getElementById('adminUserBadge').textContent = users.length + ' users';
        document.getElementById('adminNewsletterBadge').textContent = subscribers.length + ' emails';

        var productsBody = document.getElementById('adminProductsBody');
        if (products.length) {
            productsBody.innerHTML = products.slice(0, 50).map(function (product) {
                return (
                    '<tr>' +
                        '<td class="ps-3 small text-muted">' + escapeHtml(product.id) + '</td>' +
                        '<td class="fw-semibold">' + escapeHtml(product.name) + '</td>' +
                        '<td>' + escapeHtml(product.brand || '—') + '</td>' +
                        '<td class="text-capitalize">' + escapeHtml(product.category || '—') + '</td>' +
                        '<td class="pe-3 text-end fw-bold">' + formatPrice(product.price) + '</td>' +
                    '</tr>'
                );
            }).join('');
            if (products.length > 50) {
                productsBody.innerHTML += renderEmptyRow(5, 'Showing first 50 of ' + products.length + ' products.');
            }
        } else {
            productsBody.innerHTML = renderEmptyRow(5, 'No products found.');
        }

        var ordersBody = document.getElementById('adminOrdersBody');
        if (orders.length) {
            ordersBody.innerHTML = orders.slice(0, 30).map(function (order) {
                return (
                    '<tr>' +
                        '<td class="ps-3 fw-bold">#' + escapeHtml(order.orderId || '—') + '</td>' +
                        '<td class="small">' + escapeHtml(order.customerEmail || '—') + '</td>' +
                        '<td>' + escapeHtml(order.item || '—') + '</td>' +
                        '<td><span class="badge bg-light text-dark border">' + escapeHtml(order.status || 'Pending') + '</span></td>' +
                        '<td class="pe-3 text-end fw-bold">' + formatPrice(order.price) + '</td>' +
                    '</tr>'
                );
            }).join('');
        } else {
            ordersBody.innerHTML = renderEmptyRow(5, 'No local orders stored yet.');
        }

        var usersBody = document.getElementById('adminUsersBody');
        if (users.length) {
            usersBody.innerHTML = users.map(function (user) {
                return (
                    '<tr>' +
                        '<td class="ps-3 fw-semibold">' + escapeHtml(user.name || '—') + '</td>' +
                        '<td>' + escapeHtml(user.email || '—') + '</td>' +
                        '<td class="pe-3 text-end small text-muted">Local account</td>' +
                    '</tr>'
                );
            }).join('');
        } else {
            usersBody.innerHTML = renderEmptyRow(3, 'No registered users in local storage.');
        }

        var newsletterBody = document.getElementById('adminNewsletterBody');
        if (subscribers.length) {
            newsletterBody.innerHTML = subscribers.map(function (email, index) {
                return (
                    '<tr>' +
                        '<td class="ps-3 text-muted">' + (index + 1) + '</td>' +
                        '<td class="pe-3">' + escapeHtml(email) + '</td>' +
                    '</tr>'
                );
            }).join('');
        } else {
            newsletterBody.innerHTML = renderEmptyRow(2, 'No newsletter subscribers yet.');
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        var loginForm = document.getElementById('adminLoginForm');
        var loginError = document.getElementById('adminLoginError');
        var logoutBtn = document.getElementById('adminLogoutBtn');
        var refreshBtn = document.getElementById('adminRefreshBtn');

        if (isAdminLoggedIn()) {
            showDashboard();
            renderDashboard();
        } else {
            showLogin();
        }

        loginForm.addEventListener('submit', function (event) {
            event.preventDefault();
            var username = document.getElementById('adminUsername').value.trim().toLowerCase();
            var password = document.getElementById('adminPassword').value;

            if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
                setAdminSession(username);
                loginError.classList.add('d-none');
                showDashboard();
                renderDashboard();
                return;
            }

            loginError.textContent = 'Invalid admin credentials.';
            loginError.classList.remove('d-none');
        });

        logoutBtn.addEventListener('click', function () {
            clearAdminSession();
            loginForm.reset();
            showLogin();
        });

        refreshBtn.addEventListener('click', function () {
            renderDashboard();
        });
    });

    window.NaNbAdmin = {
        isLoggedIn: isAdminLoggedIn,
        refresh: renderDashboard
    };
})();
