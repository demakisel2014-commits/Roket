const GAMES = {
    rocketInterval: null,
    smokeInterval: null,

    cleanup() {
        if (this.rocketInterval) { clearInterval(this.rocketInterval); this.rocketInterval = null; }
        if (this.smokeInterval) { clearInterval(this.smokeInterval); this.smokeInterval = null; }
    },

    spawnParticle(parent, x, y, color, size = 10, dy = -45) {
        const p = document.createElement("div");
        p.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:50%;background:${color};pointer-events:none;z-index:3;transition:all 0.65s ease-out;opacity:0.95;`;
        parent.appendChild(p);
        requestAnimationFrame(() => {
            p.style.transform = `translate(${(Math.random() - 0.5) * 44}px, ${dy}px) scale(2.2)`;
            p.style.opacity = "0";
        });
        setTimeout(() => p.remove(), 660);
    },

    // 1. ИГРА «КОРОВКА»
    renderCow(container) {
        let sessionMilk = 0;
        const tapPower = 5;

        container.innerHTML = `
            <div style="text-align:center;">
                <span class="section-subtitle">Нажимай на коровку, чтобы собирать звёзды</span>
                <h3 style="margin-top:10px; font-size:22px;">Собрано: <span id="cow-session" style="color:var(--gold-star);">0</span></h3>
            </div>
            <div class="cow-tap-zone" id="cow-tap-btn" style="box-shadow:0 0 35px rgba(244,114,182,0.35);">
                ${ICONS.cow}
            </div>
            <div style="width:100%;">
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
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // Брызги молока и золотые искры
            for (let i = 0; i < 4; i++) {
                this.spawnParticle(tapBtn, x, y, i % 2 === 0 ? "#ffffff" : "#fbbf24", 8, -50);
            }

            const plus = document.createElement("div");
            plus.className = "floating-plus";
            plus.textContent = `+${tapPower}`;
            plus.style.left = `${x - 14}px`;
            plus.style.top = `${y - 16}px`;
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
    },    // 2. ИГРА «РАКЕТА» С ДЫМОМ ИЗ СОПЛА
    renderRocket(container) {
        let isFlying = false;
        let multiplier = 1.00;
        const entryPoints = 100;
        let crashPoint = 1.00;

        container.innerHTML = `
            <div class="rocket-sky" id="rocket-sky-box">
                <div class="rocket-multiplier" id="rocket-mult">1.00x</div>
                <div class="rocket-craft" id="rocket-ship">${ICONS.rocket}</div>
            </div>
            <div style="width:100%; text-align:center; margin:12px 0;">
                <span style="font-size:13px; color:var(--text-muted);">Игровые очки раунда: <b style="color:#fff;">${entryPoints} звёзд</b></span>
            </div>
            <button class="game-action-btn" id="rocket-main-btn">Запустить ракету (100)</button>
        `;

        const skyEl = document.getElementById("rocket-sky-box");
        const multEl = document.getElementById("rocket-mult");
        const shipEl = document.getElementById("rocket-ship");
        const btnEl = document.getElementById("rocket-main-btn");

        btnEl.addEventListener("click", () => {
            if (!isFlying) {
                if (state.stars < entryPoints) {
                    showToast("Недостаточно звёзд! Нажмите + в шапке.", "warn");
                    return;
                }
                spendStars(entryPoints, "Старт в игре «Ракета»");
                recordGamePlayed("rocket");

                isFlying = true;
                multiplier = 1.00;
                crashPoint = Number((1.25 + Math.random() * 3.6).toFixed(2));
                multEl.style.color = "#38bdf8";
                btnEl.className = "game-action-btn success";
                btnEl.textContent = `Забрать (${entryPoints})`;
                haptic("medium");

                // Генератор дыма и огня из сопла ракеты
                this.smokeInterval = setInterval(() => {
                    const shipRect = shipEl.getBoundingClientRect();
                    const skyRect = skyEl.getBoundingClientRect();
                    const sx = shipRect.left - skyRect.left + 14;
                    const sy = shipRect.top - skyRect.top + 48;
                    this.spawnParticle(skyEl, sx, sy, "rgba(226, 232, 240, 0.75)", 14, 35);
                    this.spawnParticle(skyEl, sx + 6, sy - 4, "#f97316", 7, 25);
                }, 65);

                this.rocketInterval = setInterval(() => {
                    multiplier = Number((multiplier + 0.04).toFixed(2));
                    multEl.textContent = `${multiplier.toFixed(2)}x`;
                    const currentReward = Math.floor(entryPoints * multiplier);
                    btnEl.textContent = `Забрать (+${currentReward})`;

                    const offset = Math.min((multiplier - 1) * 44, 132);
                    const shakeY = Math.sin(Date.now() / 40) * 2;
                    shipEl.style.transform = `translate(${offset * 1.45}px, ${-offset + shakeY}px) rotate(18deg)`;

                    if (multiplier >= crashPoint) {
                        this.cleanup();
                        isFlying = false;
                        multEl.style.color = "#f43f5e";
                        multEl.textContent = `Улетела на ${crashPoint.toFixed(2)}x`;
                        btnEl.className = "game-action-btn";
                        btnEl.textContent = "Запустить снова (100)";
                        shipEl.style.transform = "translate(0px, 0px)";
                        haptic("heavy");
                    }
                }, 85);
            } else {
                this.cleanup();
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
                <div class="upgrade-ring-wrap" id="upg-stage" style="filter:drop-shadow(0 0 22px rgba(168,85,247,0.45));">
                    <div class="upgrade-center-art">${ICONS.upgrade}</div>
                </div>
                <div style="text-align:center; font-size:13px; color:var(--text-muted);">
                    Стоимость: <b style="color:#fff;">${cost}</b> • Награда: <b style="color:var(--gold-star);">+${reward}</b>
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

                if (Math.random() * 100 <= selectedChance) {
                    state.artifactLevel += 1;
                    addStars(reward, `Успешный апгрейд (Ур. ${state.artifactLevel})`);
                    showToast(`Апгрейд успешен! Артефакт Ур. ${state.artifactLevel} (+${reward})`, "success");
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
            <div class="case-showcase" id="case-box-art" style="filter:drop-shadow(0 12px 24px rgba(124,58,237,0.5));">${ICONS.cases}</div>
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
                showToast("Недостаточно звёзд! Нажмите + в шапке.", "warn");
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
                for (let i = 0; i < 8; i++) {
                    this.spawnParticle(boxArt, 70, 70, "#fbbf24", 10, -60);
                }
                const prize = rewardsPool[Math.floor(Math.random() * rewardsPool.length)];
                addStars(prize, "Награда из кейса");
                showToast(`Из кейса выпало +${prize} звёзд!`, "success");
                haptic("heavy");
                saveState();
            }, 900);
        });
    }
};
