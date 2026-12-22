
// Complete Cafe Menu

const menu = [

    {
        name: "Burger",
        price: 60,
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600"
    },

    {
        name: "Pizza",
        price: 90,
        image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600"
    },

    {
        name: "Cold Coffee",
        price: 80,
        image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600"
    },

    {
        name: "French Fries",
        price: 50,
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600"
    },

    {
        name: "Sandwich",
        price: 70,
        image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600"
    },

    {
        name: "Chocolate Cake",
        price: 100,
        image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600"
    },

    {
        name: "Pasta",
        price: 120,
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=600"
    },

    {
        name: "Ice Cream",
        price: 60,
        image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600"
    },

    {
        name: "Momos",
        price: 80,
        image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?w=600"
    },

    {
        name: "Cold Drink",
        price: 40,
        image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600"
    },

    {
        name: "Brownie",
        price: 90,
        image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600"
    },

    {
        name: "Cappuccino",
        price: 100,
        image: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600"
    }

];

const CART_STORAGE_KEY = "python-cafe-cart";

function loadCart() {
    try {
        const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");

        if (!Array.isArray(savedCart)) {
            return [];
        }

        return savedCart.flatMap(savedItem => {
            const menuItem = menu.find(item => item.name === savedItem.name);
            const quantity = Number(savedItem.quantity);

            if (!menuItem || !Number.isInteger(quantity) || quantity <= 0) {
                return [];
            }

            return [{ name: menuItem.name, price: menuItem.price, quantity }];
        });
    } catch {
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
        // The menu still works when browser storage is unavailable.
    }
}

let cart = loadCart();

let quantities = Array(menu.length).fill(0);
const paymentUpiId = "jashbir.p@ptyes";


// Display Menu

function displayMenu() {

    const container = document.getElementById("menu-container");

    container.innerHTML = "";

    menu.forEach((item, index) => {

        container.innerHTML += `

            <div class="food-card">

                <img src="${item.image}" alt="${item.name}">

                <h3>${item.name}</h3>

                <p class="price">₹${item.price}</p>

                <div class="quantity-control">

                    <button onclick="changeMenuQty(${index}, -1)">−</button>

                    <span>${quantities[index]}</span>

                    <button onclick="changeMenuQty(${index}, 1)">+</button>

                </div>

                <button class="btn" onclick="addToCart(${index})">

                    Add to Cart

                </button>

            </div>

        `;

    });

}


// Menu Quantity

function changeMenuQty(index, change) {

    quantities[index] = Math.max(0, quantities[index] + change);

    displayMenu();

}


// Add to Cart

function addToCart(index) {

    const quantity = quantities[index];

    if (quantity === 0) {

        alert("Please select quantity first!");

        return;

    }

    const item = menu[index];

    const existing = cart.find(
        product => product.name === item.name
    );

    if (existing) {

        existing.quantity += quantity;

    } else {

        cart.push({

            name: item.name,
            price: item.price,
            quantity: quantity

        });

    }

    document.getElementById("order-confirmation").hidden = true;

    displayMenu();

    updateCart();

}


// Update Cart

function updateCart() {

    const cartItems = document.getElementById("cart-items");

    let total = 0;

    let count = 0;

    cartItems.innerHTML = "";

    if (cart.length === 0) {

        cartItems.innerHTML = '<p class="empty">Your cart is empty!</p>';

    }

    cart.forEach((item, index) => {

        const subtotal = item.price * item.quantity;

        total += subtotal;

        count += item.quantity;

        cartItems.innerHTML += `

            <div class="cart-row">

                <div class="cart-info">

                    <strong>${item.name}</strong>

                    <p>₹${item.price} × ${item.quantity} = ₹${subtotal}</p>

                </div>

                <div class="cart-actions">

                    <button onclick="changeCartQty(${index}, -1)">−</button>

                    <span>${item.quantity}</span>

                    <button onclick="changeCartQty(${index}, 1)">+</button>

                    <button class="remove-btn"
                    onclick="removeItem(${index})">Remove</button>

                </div>

            </div>

        `;

    });

    document.getElementById("total").innerText = total;

    document.getElementById("cart-count").innerText = count;
    saveCart();

}


// Cart Quantity

function changeCartQty(index, change) {

    cart[index].quantity += change;

    if (cart[index].quantity <= 0) {

        cart.splice(index, 1);

    }

    updateCart();

}


// Remove Item

function removeItem(index) {

    cart.splice(index, 1);

    updateCart();

}


// Place Order

async function placeOrder() {

    if (cart.length === 0) {

        alert("Your cart is empty!");

        return;

    }

    let serverAvailable = false;
    try {
        const response = await fetch("/api/session", { cache: "no-store" });
        serverAvailable = response.ok;
    } catch {
        serverAvailable = false;
    }

    if (!serverAvailable) {
        const confirmation = document.getElementById("order-confirmation");
        confirmation.innerHTML = "<h3>You're offline</h3><p>Your cart is saved on this device, but this order has not been sent. Reconnect before placing the order.</p>";
        confirmation.hidden = false;
        return;
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const orderItems = cart.map(item => ({ ...item }));
    const paymentMethod = document.getElementById("payment-method").value;
    const orderTime = new Date();
    const arrivalStart = new Date(orderTime.getTime() + 30 * 60 * 1000);
    const arrivalEnd = new Date(orderTime.getTime() + 45 * 60 * 1000);
    const formatTime = date => date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
    const confirmation = document.getElementById("order-confirmation");
    const receiptItems = orderItems.map(item => `
        <div class="receipt-row">
            <span>${item.name} × ${item.quantity}</span>
            <span>₹${item.price * item.quantity}</span>
        </div>
    `).join("");

    let upiUrl;
    let paymentDetails = "<p>Payment: Cash on Delivery</p>";

    if (paymentMethod === "upi") {
        upiUrl = new URL("upi://pay");
        upiUrl.searchParams.set("pa", paymentUpiId);
        upiUrl.searchParams.set("pn", "PYTHON CAFE");
        upiUrl.searchParams.set("am", total.toFixed(2));
        upiUrl.searchParams.set("cu", "INR");
        upiUrl.searchParams.set("tn", "PYTHON CAFE order");

        paymentDetails = `
            <p>Payment: UPI QR</p>
            <p>UPI ID: ${paymentUpiId}</p>
            <p class="payment-note">Scan to pay. Payment is not automatically verified.</p>
            <div id="order-qr" class="order-qr"></div>
            <a class="upi-link" href="${upiUrl.toString()}">Open UPI app</a>
        `;
    }

    confirmation.innerHTML = `
        <h3>Order Summary</h3>
        <p>Order time: ${formatTime(orderTime)}</p>
        <p>Estimated arrival: ${formatTime(arrivalStart)}–${formatTime(arrivalEnd)}</p>
        <div class="receipt-items">${receiptItems}</div>
        <div class="receipt-total"><strong>Total bill</strong><strong>₹${total}</strong></div>
        ${paymentDetails}
    `;
    confirmation.hidden = false;

    if (upiUrl && typeof QRCode !== "undefined") {
        new QRCode(document.getElementById("order-qr"), {
            text: upiUrl.toString(),
            width: 200,
            height: 200,
            correctLevel: QRCode.CorrectLevel.M
        });
    }

    cart = [];
    quantities.fill(0);
    saveCart();

    displayMenu();
    updateCart();

}


// Start Website

displayMenu();

updateCart();
