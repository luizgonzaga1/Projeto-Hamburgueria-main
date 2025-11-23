const menu = document.getElementById('menu')
const cartBtn = document.getElementById('cart-btn')
const cartModal = document.getElementById('cart-modal')
const cartItemsContainer = document.getElementById('cart-items')
const cartTotal = document.getElementById('cart-total')
const checkoutBtn = document.getElementById('checkout-btn')
const closeModalBtn = document.getElementById('close-modal-btn')
const cartCounter = document.getElementById('cart-count')
const addressInput = document.getElementById('address')
const addressWarn = document.getElementById('address-warn')

let cart = [];

// ------------------------------
//   FUNÇÃO QUE ATUALIZA BOTÕES
// ------------------------------
function updateMenuButtons() {
    document.querySelectorAll(".add-to-cart-btn").forEach(btn => {
        const name = btn.getAttribute("data-name");
        const item = cart.find(i => i.name === name);

        if (item) {
            btn.innerHTML = `
                <div class="flex items-center bg-[#0F172A] rounded-full px-3 py-1 gap-3">
                    <button class="qty-minus text-white font-bold text-lg w-7 h-7 flex items-center justify-center bg-red-500 rounded-full" data-name="${name}">-</button>
                    <span class="text-white font-semibold text-lg">${item.quantity}</span>
                    <button class="qty-plus text-white font-bold text-lg w-7 h-7 flex items-center justify-center bg-green-500 rounded-full" data-name="${name}">+</button>
                </div>
            `;
        } else {
            btn.innerHTML = `<i class="fa fa-cart-plus text-lg text-white"></i>`;
        }
    });
}

// ------------------------------
//     EVENTOS DO MENU
// ------------------------------
menu.addEventListener("click", function (event) {

    // BOTÃO +
    if (event.target.classList.contains("qty-plus")) {
        const name = event.target.getAttribute("data-name");
        addToCart(name, 0);
        return;
    }

    // BOTÃO -
    if (event.target.classList.contains("qty-minus")) {
        const name = event.target.getAttribute("data-name");
        removeItemCart(name);
        return;
    }

    // BOTÃO DO CARRINHO
    const parentButton = event.target.closest(".add-to-cart-btn");
    if (parentButton) {
        const name = parentButton.getAttribute("data-name");
        const price = parseFloat(parentButton.getAttribute("data-price"));
        addToCart(name, price);
        return;
    }
});

// ------------------------------
//     ADICIONAR AO CARRINHO
// ------------------------------
function addToCart(name, price) {

    // Captura a imagem do botão clicado
    const btn = document.querySelector(`.add-to-cart-btn[data-name="${name}"]`);
    const image = btn.getAttribute("data-image");

    const existing = cart.find(item => item.name === name);

    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ name, price, image, quantity: 1 });
    }

    updateCartModal();
    updateMenuButtons();
}


// ------------------------------
//    REMOVER DO CARRINHO
// ------------------------------
function removeItemCart(name) {
    const item = cart.find(i => i.name === name);

    if (!item) return;

    item.quantity -= 1;

    if (item.quantity <= 0) {
        cart = cart.filter(i => i.name !== name);
    }

    updateCartModal();
    updateMenuButtons();
}

// ------------------------------
//     ATUALIZAR MODAL
// ------------------------------
function updateCartModal() {
    cartItemsContainer.innerHTML = "";
    let total = 0;

    cart.forEach(item => {
        const el = document.createElement("div");
        el.classList.add("flex", "justify-between", "mb-4", "flex-col");

        el.innerHTML = `
            <div class='flex items-center justify-between'>
                <div>
                    <div class="flex items-center gap-3">
    <img src="${item.image}" class="w-16 h-16 rounded-md" />
    <div>
        <p class='font-bold'>${item.name}</p>
        <p>Qtd ${item.quantity}</p>
        <p class='font-medium mt-2'>R$ ${item.price.toFixed(2)}</p>
    </div>
</div>

                    <p>Qtd ${item.quantity}</p>
                    <p class='font-medium mt-2'>R$ ${item.price.toFixed(2)}</p>
                </div>
                <button class='remove-from-cart-btn' data-name="${item.name}">
                    Remover
                </button>
            </div>
        `;

        total += item.price * item.quantity;
        cartItemsContainer.appendChild(el);
    });

    cartTotal.textContent = total.toLocaleString("pt-br", {
        style: "currency",
        currency: "BRL"
    });

    cartCounter.textContent = cart.length;
}

// ------------------------------
//     REMOVER NO MODAL
// ------------------------------
cartItemsContainer.addEventListener("click", function (event) {
    if (event.target.classList.contains("remove-from-cart-btn")) {
        const name = event.target.getAttribute("data-name");
        removeItemCart(name);
    }
});

// ------------------------------
//     ENDEREÇO
// ------------------------------
addressInput.addEventListener("input", function (event) {
    if (event.target.value !== "") {
        addressInput.classList.remove("border-red-500");
        addressWarn.classList.add("hidden");
    }
});

// ------------------------------
//   ABRIR E FECHAR O CARRINHO
// ------------------------------
cartBtn.addEventListener("click", () => {
    cartModal.style.display = "flex";
});

closeModalBtn.addEventListener("click", () => {
    cartModal.style.display = "none";
});

// Fechar clicando fora do modal
cartModal.addEventListener("click", (event) => {
    if (event.target === cartModal) {
        cartModal.style.display = "none";
    }
});

// ------------------------------
//         FINALIZAR PEDIDO
// ------------------------------
checkoutBtn.addEventListener("click", async function () {

    if (cart.length === 0) {
        alert("Carrinho vazio!");
        return;
    }

    if (addressInput.value.trim() === "") {
        alert("Digite seu endereço!");
        return;
    }

    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const totalCentavos = Math.round(total * 100);
    const transactionId = crypto.randomUUID();

    try {
        const response = await fetch("http://127.0.0.1:5000/pix", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                amount: totalCentavos,
                payerName: "Cliente",
                payerDocument: "000.000.000-00",
                transactionId
            })
        });

        const res = await response.json();
        const data = res.data || res;

        if (!data.copyPaste) {
            alert("Erro ao gerar PIX.");
            return;
        }

        localStorage.setItem("qrCodeBase64", data.qrCodeBase64 || "");
        localStorage.setItem("copiaCola", data.copyPaste);
        localStorage.setItem("valorPedido", total.toFixed(2));

        window.location.href = "pagamento.html";

    } catch (error) {
        alert("Erro ao gerar PIX.");
        console.error(error);
    }

    cart = [];
    updateCartModal();
});






               

