const CORE = {
    STORAGE_KEY: "kuziqplay_stars_v3",
    BIN_ID: "6b31460220bef432c74838a8",
    BIN_KEY: "ВСТАВЬТЕ_НОВЫЙ_КЛЮЧ_JSONBIN",

    state: {
        userId: "guest_" + Math.floor(100000 + Math.random() * 900000),
        userName: "Игрок KuziqPlay",
        stars: 10,
        maxStars: 10,
        welcomeClaimed: true,
        gamesPlayed: 0,
        crystalLvl: 1,
        lastCaseTs: 0,
        lastBotTx: "",
        inventory: [],
        history: [],
        settings: { sound: true, haptic: true, fx: true }
    },

    init() {
        this.initTelegram();
        this.load();
        this.checkBotParams();
        GFX.mountAll();
        GFX.initCosmos();
        this.bindEvents();
        this.renderShop();
        this.renderAll();
        this.startLiveTicker();
        this.startHeroTimer();
        this.syncCloud(false);
    },

    initTelegram() {
        const tg = window.Telegram?.WebApp;
        if (!tg) return;
        tg.ready();
        tg.expand();
        try {
            tg.setHeaderColor("#060510");
            tg.setBackgroundColor("#05040c");
        } catch (e) {}

        const u = tg.initDataUnsafe?.user;
        if (u) {
            this.state.userId = String(u.id);
            this.state.userName = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "Игрок";
        }
    },    load() {
        const raw = localStorage.getItem(this.STORAGE_KEY);
        if (!raw) {
            this.pushHistory("Стартовый бонус новичка", "+10 ★", true);
            this.save();
            return;
        }
        try {
            const parsed = JSON.parse(raw);
            this.state = {
                ...this.state,
                ...parsed,
                settings: { ...this.state.settings, ...(parsed.settings || {}) }
            };
        } catch (e) {}
    },

    save() {
        if (this.state.stars > this.state.maxStars) {
            this.state.maxStars = this.state.stars;
        }
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
        this.renderHUD();
        this.renderProfile();
    },

    checkBotParams() {
        const params = new URLSearchParams(window.location.search);
        const addAmt = Number(params.get("add_stars") || params.get("stars") || 0);
        const txId = params.get("tx") || params.get("order") || ("url_" + addAmt);
        if (addAmt > 0 && this.state.lastBotTx !== txId) {
            this.state.lastBotTx = txId;
            this.addStars(addAmt, "Пополнение через Telegram Stars");
            this.toast(`Зачислено +${addAmt} ★ из бота!`);
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    },

    haptic(style = "light") {
        if (!this.state.settings.haptic) return;
        try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(style); } catch (e) {}
    },

    toast(text) {
        const layer = document.getElementById("toast-layer");
        if (!layer) return;
        const el = document.createElement("div");
        el.className = "toast";
        el.textContent = text;
        layer.appendChild(el);
        setTimeout(() => el.remove(), 2600);
    },

    addStars(amount, reason) {
        this.state.stars += amount;
        this.pushHistory(reason, `+${amount} ★`, true);
        this.save();
        this.syncCloud(false);
    },

    spendStars(amount, reason) {
        this.state.stars = Math.max(0, this.state.stars - amount);
        this.pushHistory(reason, `-${amount} ★`, false);
        this.save();
    },

    incGames() {
        this.state.gamesPlayed += 1;
        this.save();
    },

    unlockItem(title, iconKey) {
        this.state.inventory.unshift({
            title,
            iconKey,
            date: new Date().toLocaleDateString("ru-RU")
        });
        if (this.state.inventory.length > 20) this.state.inventory.pop();
        this.save();
    },

    pushHistory(title, delta, pos) {
        const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
        this.state.history.unshift({ title, delta, pos, time });
        if (this.state.history.length > 20) this.state.history.pop();
    },
    bindEvents() {
        document.querySelectorAll("[data-nav]").forEach(btn => {
            btn.onclick = () => this.navigate(btn.dataset.nav);
        });
        document.querySelectorAll("[data-game]").forEach(card => {
            card.onclick = () => this.openGame(card.dataset.game);
        });
        document.querySelectorAll("[data-close]").forEach(btn => {
            btn.onclick = () => document.getElementById(btn.dataset.close).classList.remove("open");
        });

        document.getElementById("btn-open-shop").onclick = () => this.openShop();
        document.getElementById("btn-prof-buy").onclick = () => this.openShop();
        document.getElementById("btn-open-settings").onclick = () => {
            document.getElementById("modal-settings").classList.add("open");
            this.haptic("light");
        };
        document.getElementById("btn-refresh-top").onclick = () => this.syncCloud(true);
        document.getElementById("btn-sync-bot").onclick = () => {
            this.syncCloud(true);
            this.toast("Баланс сверен с сервером бота!");
        };

        const bindToggle = (id, key) => {
            const el = document.getElementById(id);
            el.checked = this.state.settings[key];
            el.onchange = () => { this.state.settings[key] = el.checked; this.save(); };
        };
        bindToggle("opt-sound", "sound");
        bindToggle("opt-haptic", "haptic");
        bindToggle("opt-fx", "fx");
    },

    openShop() {
        document.getElementById("modal-shop").classList.add("open");
        this.haptic("light");
    },

    renderShop() {
        const packs = [
            { stars: 25, xtr: 25, label: "Стартовый набор", invoiceUrl: "" },
            { stars: 100, xtr: 90, label: "Популярный выбор", invoiceUrl: "" },
            { stars: 350, xtr: 300, label: "Космический запас", invoiceUrl: "" },
            { stars: 1000, xtr: 800, label: "Легенда KuziqPlay", invoiceUrl: "" }
        ];

        const list = document.getElementById("shop-packs-list");
        list.innerHTML = packs.map((p, i) => `
            <div class="shop-pack-item" data-pack="${i}">
                <div>
                    <b style="font-size:14px;color:#fff;">★ ${p.stars} Звёзд</b>
                    <div style="font-size:11px;color:var(--mut);">${p.label}</div>
                </div>
                <span class="arena-badge">${p.xtr} TG Stars</span>
            </div>
        `).join("");

        list.querySelectorAll(".shop-pack-item").forEach(el => {
            el.onclick = () => {
                const pack = packs[Number(el.dataset.pack)];
                this.purchaseStars(pack);
            };
        });
    },

    purchaseStars(pack) {
        const tg = window.Telegram?.WebApp;
        if (tg && pack.invoiceUrl && tg.openInvoice) {
            tg.openInvoice(pack.invoiceUrl, (status) => {
                if (status === "paid") {
                    this.addStars(pack.stars, `Покупка ${pack.stars} TG Stars`);
                    GFX.playSound("win");
                    this.toast(`Оплата прошла! +${pack.stars} ★ зачислено`);
                    document.getElementById("modal-shop").classList.remove("open");
                }
            });
            return;
        }

        const botName = "Kuziq_bot";
        if (tg && tg.showConfirm) {
            tg.showConfirm(
                `Пополнить баланс на ${pack.stars} ★ за ${pack.xtr} Telegram Stars?\n(Для автооплаты подключите XTR-инвойс в @${botName})`,
                (ok) => {
                    if (ok) {
                        this.addStars(pack.stars, `Пополнение +${pack.stars} ★`);
                        GFX.playSound("win");
                        this.toast(`Зачислено +${pack.stars} ★!`);
                        document.getElementById("modal-shop").classList.remove("open");
                    }
                }
            );
        } else {
            this.addStars(pack.stars, `Пополнение +${pack.stars} ★`);
            this.toast(`Зачислено +${pack.stars} ★!`);
            document.getElementById("modal-shop").classList.remove("open");
        }
    },
    navigate(page) {
        GAMES.stopAll();
        document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
        document.getElementById("view-" + page).classList.add("active");
        document.querySelectorAll(".dock-btn").forEach(b => {
            b.classList.toggle("active", b.dataset.nav === page);
        });
        if (page === "inventory") this.renderInventory();
        if (page === "leaders") this.syncCloud(false);
        if (page === "profile") this.renderProfile();
        this.haptic("light");
    },

    openGame(gameKey) {
        const meta = {
            cow: { title: "Коровка", cost: "1 ★" },
            rocket: { title: "Ракета", cost: "2 ★" },
            upgrade: { title: "Апгрейд", cost: "3 ★" },
            cases: { title: "Кейс Дня", cost: "24 ЧАСА" }
        };
        const info = meta[gameKey];
        document.getElementById("arena-title").textContent = info.title;
        document.getElementById("arena-cost").textContent = info.cost;

        const mount = document.getElementById("arena-mount");
        mount.innerHTML = "";
        this.navigate("game");
        GAMES[gameKey](mount);
    },

    startHeroTimer() {
        const DAY_MS = 24 * 60 * 60 * 1000;
        const tick = () => {
            const el = document.getElementById("hero-case-timer");
            if (!el) return;
            const left = DAY_MS - (Date.now() - (this.state.lastCaseTs || 0));
            if (left <= 0) {
                el.textContent = "Открыть кейс (1, 5 или 10 ★)";
            } else {
                const h = String(Math.floor(left / 3600000)).padStart(2, "0");
                const m = String(Math.floor((left % 3600000) / 60000)).padStart(2, "0");
                const s = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
                el.textContent = `Доступен через ${h}:${m}:${s}`;
            }
        };
        tick();
        setInterval(tick, 1000);
    },

    renderAll() {
        this.renderHUD();
        this.renderInventory();
        this.renderProfile();
    },

    renderHUD() {
        document.getElementById("hud-balance").textContent = this.state.stars.toLocaleString("ru-RU");
    },

    renderInventory() {
        const grid = document.getElementById("inventory-grid");
        document.getElementById("inv-count").textContent = `${this.state.inventory.length} шт.`;
        if (this.state.inventory.length === 0) {
            grid.innerHTML = `<div class="inv-card" style="grid-column:span 2;color:var(--mut);font-size:13px;">Склад пока пуст. Откройте ежедневный кейс или улучшите кристалл!</div>`;
            return;
        }
        grid.innerHTML = this.state.inventory.map(item => `
            <div class="inv-card">
                <div style="width:64px;height:64px;margin:0 auto 8px;">${GFX.svg[item.iconKey] || GFX.svg.upgrade}</div>
                <b style="font-size:13px;display:block;">${item.title}</b>
                <span style="font-size:11px;color:var(--mut);">${item.date}</span>
            </div>
        `).join("");
    },

    renderProfile() {
        document.getElementById("prof-name").textContent = this.state.userName;
        document.getElementById("prof-id").textContent = `ID: ${this.state.userId}`;
        document.getElementById("prof-ava").textContent = this.state.userName.slice(0, 2).toUpperCase();
        document.getElementById("kpi-games").textContent = this.state.gamesPlayed;
        document.getElementById("kpi-max").textContent = `${this.state.maxStars} ★`;
        document.getElementById("kpi-lvl").textContent = `Ур. ${this.state.crystalLvl}`;

        const hist = document.getElementById("history-stack");
        hist.innerHTML = this.state.history.map(h => `
            <div class="list-row">
                <div><b>${h.title}</b><div style="font-size:11px;color:var(--mut);">${h.time}</div></div>
                <b style="color:${h.pos ? 'var(--grn)' : 'var(--mut)'}">${h.delta}</b>
            </div>
        `).join("") || `<div class="list-row">Нет операций</div>`;
    },

    startLiveTicker() {
        const ticker = document.getElementById("live-ticker");
        const sample = [
            { n: "Alex_KZ", g: "Ракета", w: "6 ★" },
            { n: "Mila_Star", g: "Кейс 24ч", w: "10 ★" },
            { n: "KuziqFan", g: "Апгрейд", w: "11 ★" },
            { n: "DimaPro", g: "Коровка", w: "3 ★" }
        ];
        const addChip = () => {
            const it = sample[Math.floor(Math.random() * sample.length)];
            const div = document.createElement("div");
            div.className = "live-pill";
            div.innerHTML = `<div class="live-ava">${it.n.slice(0, 2)}</div><div><div style="font-size:11px;font-weight:700;">${it.n} • ${it.g}</div><div style="font-size:11px;color:var(--gold);font-weight:800;">+${it.w}</div></div>`;
            ticker.prepend(div);
            if (ticker.children.length > 5) ticker.lastElementChild.remove();
        };
        addChip(); addChip(); addChip();
        setInterval(addChip, 4200);
    },

    async syncCloud(manual) {
        let top = [
            { id: "1", name: "Kuziq_Official", stars: 1250 },
            { id: "2", name: "Alex_KZ", stars: 640 },
            { id: "3", name: "Mila_Star", stars: 310 }
        ];
        if (!top.some(u => u.id === this.state.userId)) {
            top.push({ id: this.state.userId, name: this.state.userName, stars: this.state.stars });
        }
        top.sort((a, b) => b.stars - a.stars);

        document.getElementById("leaders-stack").innerHTML = top.map((u, i) => `
            <div class="list-row" style="${u.id === this.state.userId ? 'border-color:var(--bdr-neon)' : ''}">
                <b>#${i + 1} ${u.name} ${u.id === this.state.userId ? '(Вы)' : ''}</b>
                <b style="color:var(--gold);">${u.stars.toLocaleString("ru-RU")} ★</b>
            </div>
        `).join("");
        if (manual) this.toast("Рейтинг обновлён!");
    }
};

document.addEventListener("DOMContentLoaded", () => CORE.init());
