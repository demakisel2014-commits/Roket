const GAMES = {
    rocketInterval: null,

    cleanup() {
        if (this.rocketInterval) {
            clearInterval(this.rocketInterval);
            this.rocketInterval = null;
        }
    },

    // 1. ИГРА «КОРОВКА»
    renderCow(container) {
        let sessionMilk = 0;
        const tapPower = 5;

        container.innerHTML = `
            <div style="text-align:center;">
                <span class="section-subtitle">Нажимай на коровку, чтобы собирать звёзды</span>
                <h3 style="margin-top:10px; font-size:22px;">Собрано за сессию: <span id="cow-session" style="color:var(--gold-star);">0</span></h3>
            </div>
            <div class="cow-tap-zone" id="cow-tap-btn">${ICONS.cow}</div>
            <div style="width:100%; display:flex; flex-direction:column; gap:10px;">
                <button class="game-action-btn success" id="cow-collect-btn">Забрать на баланс (+0)</button>
            </div>
        `;

        const tapBtn = document.getElementById("cow-tap-btn");
        const sessionEl = document.getElementById("cow-session");
        const collectBtn = document.getElementById("cow-collect-btn");

        tapBtn.addEventListener("click", (e) => {
            sessionMilk += tapPower;
            sessionEl.textContent = sessionMilk;
            collectBtn.textContent = `Забрать на баланс (+${sessionMilk})`;
            haptic("light");

            const rect = tapBtn.getBoundingClientRect();
            const plus = document.createElement("div");
            plus.className = "floating-plus";
            plus.textContent = `+${tapPower}`;
            plus.style.left = `${e.clientX - rect.left - 12}px`;
            plus.style.top = `${e.clientY - rect.top - 12}px`;
            tapBtn.appendChild(plus);
            setTimeout(() => plus.remove(), 750);
        });

        collectBtn.addEventListener("click", () => {
            if (sessionMilk <= 0) {
                showToast("Сначала накликай немного звёзд!", "warn");
                return;
            }
            addStars(sessionMilk, "Игра «Коровка»");
            recordGamePlayed("cow");
            showToast(`Получено +${sessionMilk} звёзд!`, "success");
            sessionMilk = 0;
            sessionEl.textContent = "0";
            collectBtn.textContent = "Забрать на баланс (+0)";
            haptic("medium");
        });
    },

    // 2. ИГРА «РАКЕТА»
    renderRocket(container) {
        let isFlying = false;
        let multiplier = 1.00;
        const entryPoints = 100;
        let crashPoint = 1.00;

        container.innerHTML = `
            <div class="rocket-sky">
                <div class="rocket-multiplier" id="rocket-mult">1.00x</div>
                <div class="rocket-craft" id="rocket-ship">${ICONS.rocket}</div>
            </div>
            <div style="width:100%; text-align:center; margin:12px 0;">
                <span style="font-size:13px; color:var(--text-muted);">Игровые очки раунда: <b style="color:#fff;">${entryPoints} звёзд</b></span>
            </div>
            <button class="game-action-btn" id="rocket-main-btn">Запустить ракету (100)</button>
        `;

        const multEl = document.getElementById("rocket-mult");
        const shipEl = document.getElementById("rocket-ship");
        const btnEl = document.getElementById("rocket-main-btn");

        btnEl.addEventListener("click", () => {
            if (!isFlying) {
                if (state.stars < entryPoints) {
                    showToast("Недостаточно звёзд! Нажмите + в шапке для бесплатного бонуса.", "warn");
                    return;
                }
                spendStars(entryPoints, "Старт в игре «Ракета»");
                recordGamePlayed("rocket");

                isFlying = true;
                multiplier = 1.00;
                crashPoint = Number((1.15 + Math.random() * 3.8).toFixed(2));
                multEl.style.color = "#38bdf8";
                btnEl.className = "game-action-btn success";
                btnEl.textContent = `Забрать (${entryPoints})`;
                haptic("medium");

                this.rocketInterval = setInterval(() => {
                    multiplier = Number((multiplier + 0.04).toFixed(2));
                    multEl.textContent = `${multiplier.toFixed(2)}x`;
                    const currentReward = Math.floor(entryPoints * multiplier);
                    btnEl.textContent = `Забрать (+${currentReward})`;

                    const offset = Math.min((multiplier - 1) * 42, 130);
                    shipEl.style.transform = `translate(${offset * 1.4}px, -${offset}px) rotate(12deg)`;

                    if (multiplier >= crashPoint) {
                        clearInterval(this.rocketInterval);
                        isFlying = false;
                        multEl.style.color = "#f43f5e";
                        multEl.textContent = `Улетела на ${crashPoint.toFixed(2)}x`;
                        btnEl.className = "game-action-btn";
                        btnEl.textContent = "Запустить снова (100)";
                        shipEl.style.transform = "translate(0px, 0px)";
                        haptic("heavy");
                    }
                }, 90);
            } else {
                clearInterval(this.rocketInterval);
                isFlying = false;
                const winAmount = Math.floor(entryPoints * multiplier);
                addStars(winAmount, `Ракета (${multiplier.toFixed(2)}x)`);
                showToast(`Успех! Получено +${winAmount} звёзд (${multiplier.toFixed(2)}x)`, "success");
                multEl.style.color = "#10b981";
                btnEl.className = "game-action-btn";
                btnEl.textContent = "Запустить снова (100)";
                shipEl.style.transform = "translate(0px, 0px)";
                haptic("medium");
            }
        });
    },

    // 3. ИГРА «АПГРЕЙД»
    renderUpgrade(container) {
        let selectedChance = 50;
        const cost = 150;

        const updateView = () => {
            const reward = Math.floor(cost * (100 / selectedChance) * 0.9);
            container.innerHTML = `
                <div style="text-align:center;">
                    <span class="section-subtitle">Уровень кристалла: <b style="color:var(--cyan-accent);">Ур. ${state.artifactLevel}</b></span>
                </div>
                <div class="upgrade-ring-wrap">
                    <div class="upgrade-center-art">${ICONS.upgrade}</div>
                </div>
                <div style="text-align:center; font-size:13px; color:var(--text-muted);">
                    Стоимость попытки: <b style="color:#fff;">${cost}</b> • Награда: <b style="color:var(--gold-star);">+${reward}</b>
                </div>
                <div class="chance-pills">
                    <button class="chance-pill ${selectedChance === 75 ? 'active' : ''}" data-ch="75">75% Шанс</button>
                    <button class="chance-pill ${selectedChance === 50 ? 'active' : ''}" data-ch="50">50% Шанс</button>
                    <button class="chance-pill ${selectedChance === 25 ? 'active' : ''}" data-ch="25">25% Шанс</button>
                </div>
                <button class="game-action-btn" id="btn-do-upgrade">Улучшить артефакт (${cost})</button>
            `;

            container.querySelectorAll(".chance-pill").forEach(pill => {
                pill.addEventListener("click", () => {
                    selectedChance = Number(pill.dataset.ch);
                    updateView();
                });
            });

            document.getElementById("btn-do-upgrade").addEventListener("click", () => {
                if (state.stars < cost) {
                    showToast("Недостаточно звёзд для апгрейда!", "warn");
                    return;
                }
                spendStars(cost, "Попытка апгрейда");
                recordGamePlayed("upgrade");

                const roll = Math.random() * 100;
                if (roll <= selectedChance) {
                    state.artifactLevel += 1;
                    addStars(reward, `Успешный апгрейд (Ур. ${state.artifactLevel})`);
                    showToast(`Апгрейд успешен! Артефакт теперь Ур. ${state.artifactLevel} (+${reward})`, "success");
                    haptic("medium");
                } else {
                    showToast("Энергия рассеялась! Попробуйте ещё раз.", "info");
                    haptic("light");
                }
                saveState();
                updateView();
            });
        };

        updateView();
    },

    // 4. ИГРА «КЕЙСЫ»
    renderCases(container) {
        const caseCost = 200;
        const rewardsPool =;

        container.innerHTML = `
            <div style="text-align:center;">
                <span class="section-subtitle">Бесплатный космический бокс</span>
                <h3 style="margin-top:8px;">Испытай удачу</h3>
            </div>
            <div class="case-showcase" id="case-box-art">${ICONS.cases}</div>
            <div class="case-loot-grid">
                <div class="loot-item">Обычный<b>100 - 150</b></div>
                <div class="loot-item">Редкий<b>250 - 350</b></div>
                <div class="loot-item">Легенда<b>500 - 800</b></div>
            </div>
            <button class="game-action-btn" id="btn-open-case">Открыть кейс (${caseCost})</button>
        `;

        const boxArt = document.getElementById("case-box-art");
        const openBtn = document.getElementById("btn-open-case");

        openBtn.addEventListener("click", () => {
            if (state.stars < caseCost) {
                showToast("Недостаточно звёзд! Пополните демо-баланс кнопкой +", "warn");
                return;
            }
            spendStars(caseCost, "Открытие кейса");
            recordGamePlayed("cases");
            state.casesOpened += 1;

            openBtn.disabled = true;
            boxArt.classList.add("shake");
            haptic("medium");

setTimeout(() => {
boxArt.classList.remove("shake");
openBtn.disabled = false;
const prize = rewardsPool[Math.floor(Math.random() * rewardsPool.length)];
addStars(prize, "Награда из кейса");
showToast(Из кейса выпало +${prize} звёзд!, "success");
haptic("heavy");
saveState();
}, 900);
});
}
};
