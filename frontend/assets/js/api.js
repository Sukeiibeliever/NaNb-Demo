var NaNbApi = (function () {
    var API_BASE = window.NANB_API_BASE || '';
    var SESSION_KEY = 'nanb_session';
    var USERS_KEY = 'nanb_users';
    var LEGACY_CART_KEY = 'nanb_cart';
    var LEGACY_WISHLIST_KEY = 'nanb_wishlist';
    var LEGACY_ORDERS_KEY = 'nanb_orders';
    var LEGACY_LAST_ORDER_ID_KEY = 'nanb_last_order_id';
    var LAST_USER_EMAIL_KEY = 'nanb_last_user_email';

    function buildUrl(path, params) {        var url = API_BASE + path;
        if (params) {
            var qs = new URLSearchParams(params).toString();
            if (qs) url += '?' + qs;
        }
        return url;
    }

    async function request(path, options) {
        var response = await fetch(buildUrl(path), Object.assign({
            headers: { 'Content-Type': 'application/json' }
        }, options || {}));

        var data = await response.json().catch(function () {
            return {};
        });

        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }

        return data;
    }

    function readStorageItem(key, useSession) {
        try {
            if (useSession) {
                return sessionStorage.getItem(key);
            }
            return localStorage.getItem(key) || sessionStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function getSession() {
        try {
            var raw = readStorageItem(SESSION_KEY, false);
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function normalizeUserEmail(email) {
        return String(email || '').toLowerCase().trim();
    }

    function userStorageSuffix(email) {
        return normalizeUserEmail(email).replace(/[^a-z0-9@._-]/g, '_');
    }

    function getUserCartKey(email) {
        var normalized = normalizeUserEmail(email || (getCurrentUser() && getCurrentUser().email));
        if (!normalized) return null;
        return 'nanb_cart__' + userStorageSuffix(normalized);
    }

    function getUserWishlistKey(email) {
        var normalized = normalizeUserEmail(email || (getCurrentUser() && getCurrentUser().email));
        if (!normalized) return null;
        return 'nanb_wishlist__' + userStorageSuffix(normalized);
    }

    function getUserOrdersKey(email) {
        var normalized = normalizeUserEmail(email || (getCurrentUser() && getCurrentUser().email));
        if (!normalized) return null;
        return 'nanb_orders__' + userStorageSuffix(normalized);
    }

    function getUserLastOrderIdKey(email) {
        var normalized = normalizeUserEmail(email || (getCurrentUser() && getCurrentUser().email));
        if (!normalized) return null;
        return 'nanb_last_order_id__' + userStorageSuffix(normalized);
    }

    function clearLegacyShoppingData() {
        localStorage.removeItem(LEGACY_CART_KEY);
        localStorage.removeItem(LEGACY_WISHLIST_KEY);
        localStorage.removeItem(LEGACY_ORDERS_KEY);
        localStorage.removeItem(LEGACY_LAST_ORDER_ID_KEY);
    }

    function migrateLegacyDataForUser(email) {
        var cartKey = getUserCartKey(email);
        var wishlistKey = getUserWishlistKey(email);
        var ordersKey = getUserOrdersKey(email);
        var lastOrderKey = getUserLastOrderIdKey(email);
        if (!cartKey || !wishlistKey || !ordersKey || !lastOrderKey) return;

        try {
            var legacyCart = localStorage.getItem(LEGACY_CART_KEY);
            if (legacyCart && !localStorage.getItem(cartKey)) {
                localStorage.setItem(cartKey, legacyCart);
            }
        } catch (error) {}

        try {
            var legacyWishlist = localStorage.getItem(LEGACY_WISHLIST_KEY);
            if (legacyWishlist && !localStorage.getItem(wishlistKey)) {
                localStorage.setItem(wishlistKey, legacyWishlist);
            }
        } catch (error) {}

        try {
            var legacyOrders = localStorage.getItem(LEGACY_ORDERS_KEY);
            if (legacyOrders && !localStorage.getItem(ordersKey)) {
                localStorage.setItem(ordersKey, legacyOrders);
            }
        } catch (error) {}

        try {
            var legacyLastOrderId = localStorage.getItem(LEGACY_LAST_ORDER_ID_KEY);
            if (legacyLastOrderId && !localStorage.getItem(lastOrderKey)) {
                localStorage.setItem(lastOrderKey, legacyLastOrderId);
            }
        } catch (error) {}

        clearLegacyShoppingData();
    }

    function handleUserLogin(user) {
        if (!user || !user.email) return;
        var email = normalizeUserEmail(user.email);
        migrateLegacyDataForUser(email);
        localStorage.setItem(LAST_USER_EMAIL_KEY, email);
        clearLegacyShoppingData();
    }

    function handleUserLogout() {
        clearLegacyShoppingData();
        localStorage.removeItem(LAST_USER_EMAIL_KEY);
        window.dispatchEvent(new CustomEvent('nanb:cart-updated', { detail: [] }));
        window.dispatchEvent(new CustomEvent('nanb:wishlist-updated', { detail: [] }));
        window.dispatchEvent(new CustomEvent('nanb:orders-updated', { detail: [] }));
    }

    function setSession(user, remember) {
        var payload = JSON.stringify({
            name: user.name,
            email: user.email
        });
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        if (remember) {
            localStorage.setItem(SESSION_KEY, payload);
        } else {
            sessionStorage.setItem(SESSION_KEY, payload);
        }
        handleUserLogin(user);
        window.dispatchEvent(new CustomEvent('nanb:auth-changed', { detail: user }));
    }

    function clearSession() {
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        handleUserLogout();
        window.dispatchEvent(new CustomEvent('nanb:auth-changed', { detail: null }));
    }

    function getCurrentUser() {
        return getSession();
    }

    function isLoggedIn() {
        return !!getCurrentUser();
    }

    function requireLogin(message) {
        if (isLoggedIn()) return true;
        window.dispatchEvent(new CustomEvent('nanb:auth-required', {
            detail: { message: message || 'Please login to purchase items.' }
        }));
        return false;
    }

    function getLocalUsers() {
        try {
            var users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            return Array.isArray(users) ? users : [];
        } catch (error) {
            return [];
        }
    }

    function saveLocalUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function signupLocal(payload) {
        var name = String(payload.name || '').trim();
        var email = String(payload.email || '').toLowerCase().trim();
        if (!name) {
            throw new Error('Name is required');
        }
        if (/^\d+$/.test(name.replace(/\s+/g, ''))) {
            throw new Error('Name cannot contain only numbers');
        }
        var users = getLocalUsers();
        if (users.some(function (user) { return user.email === email; })) {
            throw new Error('An account with this email already exists');
        }
        var user = {
            name: String(payload.name || '').trim(),
            email: email,
            password: String(payload.password || '')
        };
        users.push(user);
        saveLocalUsers(users);
        return {
            success: true,
            message: 'Account created successfully',
            user: { name: user.name, email: user.email }
        };
    }

    function loginLocal(payload) {
        var email = String(payload.email || '').toLowerCase().trim();
        var password = String(payload.password || '');
        var user = getLocalUsers().find(function (entry) {
            return entry.email === email && entry.password === password;
        });
        if (!user) {
            throw new Error('Invalid email or password');
        }
        return {
            success: true,
            message: 'Login successful',
            user: { name: user.name, email: user.email }
        };
    }

    async function loadProductsFromJson() {        var response = await fetch('assets/js/Products.json');
        if (!response.ok) throw new Error('Failed to load Products.json');
        var products = await response.json();
        return NaNbProductTransform.transformProducts(products);
    }

    async function loadProducts(params) {
        try {
            var response = await fetch(buildUrl('/api/products', params || {}));
            var data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Failed to load products');
            return data.products || [];
        } catch (error) {
            console.warn('NaNb API unavailable, using Products.json.', error);
            return loadProductsFromJson();
        }
    }

    async function login(payload) {
        try {
            return await request('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        } catch (error) {
            var message = error && error.message ? error.message : '';
            if (message && message !== 'Request failed' && message !== 'Failed to fetch') {
                throw error;
            }
            console.warn('NaNb login API unavailable, using local accounts.', error);
            return loginLocal(payload);
        }
    }

    async function signup(payload) {
        try {
            return await request('/api/auth/signup', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        } catch (error) {
            if (error.message && error.message !== 'Request failed' && error.message !== 'Failed to fetch') {
                throw error;
            }
            console.warn('NaNb signup API unavailable, saving account locally.', error);
            return signupLocal(payload);
        }
    }

    function resetPasswordLocal(payload) {
        var email = String(payload.email || '').toLowerCase().trim();
        var password = String(payload.password || '');
        if (!email || !password) {
            throw new Error('Email and password are required');
        }
        if (password.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }
        var users = getLocalUsers();
        var userIndex = users.findIndex(function (entry) {
            return entry.email === email;
        });
        if (userIndex === -1) {
            throw new Error('No account found with this email');
        }
        users[userIndex].password = password;
        saveLocalUsers(users);
        return {
            success: true,
            message: 'Password updated successfully'
        };
    }

    async function emailExists(email) {
        var normalized = normalizeUserEmail(email);
        if (!normalized) return false;
        if (getLocalUsers().some(function (user) {
            return user.email === normalized;
        })) {
            return true;
        }
        try {
            var response = await fetch(buildUrl('/api/auth/check-email'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: normalized })
            });
            var data = await response.json().catch(function () {
                return {};
            });
            if (response.ok) return !!data.exists;
        } catch (error) {}
        return false;
    }

    async function resetPassword(payload) {
        try {
            return await request('/api/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        } catch (error) {
            if (error.message && error.message !== 'Request failed' && error.message !== 'Failed to fetch') {
                throw error;
            }
            console.warn('NaNb reset password API unavailable, using local accounts.', error);
            return resetPasswordLocal(payload);
        }
    }
    function getLocalOrders() {
        if (!isLoggedIn()) return [];

        var storageKey = getUserOrdersKey();
        if (!storageKey) return [];

        try {
            var saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
            return Array.isArray(saved) ? saved : [];
        } catch (error) {
            return [];
        }
    }

    function getUserLastOrderId() {
        if (!isLoggedIn()) return null;

        var storageKey = getUserLastOrderIdKey();
        if (!storageKey) return null;

        return localStorage.getItem(storageKey);
    }

    function setUserLastOrderId(orderId) {
        var storageKey = getUserLastOrderIdKey();
        if (!storageKey) return;
        localStorage.setItem(storageKey, orderId);
    }

    function normalizeOrderRecord(order) {
        if (!order) return null;
        var items = Array.isArray(order.items) ? order.items : [];
        var itemSummary = order.item || (items.length === 1
            ? items[0].name
            : (items.length ? items.length + ' items (' + items[0].name + ')' : 'NaNb acquisition'));
        var detail = order.detail || items.map(function (item) {
            return item.name + (item.selectedSize ? ' / ' + item.selectedSize : '') + ' x' + (item.qty || 1);
        }).join(' | ');

        return {
            orderId: order.orderId,
            status: order.status || 'Pending',
            item: itemSummary,
            brand: order.brand || (items[0] ? items[0].brand : ''),
            category: order.category || (items[0] ? items[0].category : 'sneakers'),
            price: Number(order.grandTotal || order.price || 0),
            grade: order.grade || '',
            detail: detail || 'Verified purchase from NaNb vault.',
            updatedAt: order.updatedAt || order.createdAt || new Date().toISOString().slice(0, 10)
        };
    }

    function mergeOrders(primary, secondary) {
        var merged = [];
        var seen = {};

        primary.concat(secondary).forEach(function (order) {
            var normalized = normalizeOrderRecord(order);
            if (!normalized || seen[normalized.orderId]) return;
            seen[normalized.orderId] = true;
            merged.push(normalized);
        });

        return merged.sort(function (a, b) {
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
    }

    async function loadOrdersFromJson() {
        var response = await fetch('assets/js/Orders.json');
        if (!response.ok) throw new Error('Failed to load Orders.json');
        return response.json();
    }

    async function loadOrders() {
        if (!isLoggedIn()) return [];

        var localOrders = getLocalOrders().map(normalizeOrderRecord).filter(Boolean);

        try {
            var response = await fetch(buildUrl('/api/orders'));
            var data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Failed to load orders');
            return mergeOrders(localOrders, data.orders || []);
        } catch (error) {
            console.warn('NaNb orders API unavailable, using saved account orders.', error);
            return localOrders;
        }
    }

    function saveLocalOrder(order) {
        if (!isLoggedIn()) return;

        var storageKey = getUserOrdersKey();
        if (!storageKey) return;

        var saved = [];
        try {
            saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch (error) {
            saved = [];
        }
        saved.unshift(order);
        localStorage.setItem(storageKey, JSON.stringify(saved));
        if (order && order.orderId) {
            setUserLastOrderId(order.orderId);
        }
        window.dispatchEvent(new CustomEvent('nanb:orders-updated', { detail: saved }));
    }

    function getLocalOrder(orderId) {
        if (!isLoggedIn()) return null;

        try {
            return getLocalOrders().find(function (order) {
                return order.orderId.toUpperCase() === String(orderId).toUpperCase();
            }) || null;
        } catch (error) {
            return null;
        }
    }

    async function trackOrder(orderId) {
        if (!isLoggedIn()) throw new Error('Login required to track orders');

        var normalizedId = String(orderId || '').trim();
        if (!normalizedId) throw new Error('Order not found');

        var localOrder = getLocalOrder(normalizedId);
        if (localOrder) {
            return { success: true, order: normalizeOrderRecord(localOrder) };
        }

        try {
            var response = await fetch(buildUrl('/api/orders/' + encodeURIComponent(normalizedId)));
            var data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Order not found');
            return data;
        } catch (error) {
            throw error;
        }
    }

    async function checkoutCart(payload) {
        try {
            return await request('/api/orders/checkout', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
        } catch (error) {
            console.warn('Checkout API unavailable, saving order locally.', error);

            var items = payload.items || [];
            if (!items.length) throw new Error('Cart is empty');

            var orderId = 'NANB-2026-' + Math.random().toString(36).slice(2, 6).toUpperCase();
            var itemSummary = items.length === 1
                ? items[0].name
                : items.length + ' items (' + items[0].name + ')';
            var detail = items.map(function (item) {
                return item.name + ' x' + item.qty;
            }).join(' | ');

            var order = {
                orderId: orderId,
                status: 'Pending',
                item: itemSummary,
                brand: items[0] ? items[0].brand : '',
                category: items[0] ? items[0].category : 'sneakers',
                price: payload.grandTotal || 0,
                grade: '',
                detail: detail,
                updatedAt: new Date().toISOString().slice(0, 10)
            };

            saveLocalOrder(order);
            return { success: true, message: 'Checkout completed securely', order: order };
        }
    }

    return {
        loadProducts: loadProducts,
        login: login,
        signup: signup,
        resetPassword: resetPassword,
        emailExists: emailExists,
        logout: clearSession,
        getCurrentUser: getCurrentUser,
        isLoggedIn: isLoggedIn,
        requireLogin: requireLogin,
        setSession: setSession,
        getUserCartKey: getUserCartKey,
        getUserWishlistKey: getUserWishlistKey,
        getUserOrdersKey: getUserOrdersKey,
        getUserLastOrderId: getUserLastOrderId,
        trackOrder: trackOrder,
        loadOrders: loadOrders,
        checkoutCart: checkoutCart,
        getLocalOrder: getLocalOrder,
        getLocalOrders: getLocalOrders,
        getLocalUsers: getLocalUsers,
        saveLocalOrder: saveLocalOrder
    };
})();