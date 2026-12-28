const GAMES = {
    t1: null,
    t2: null,
    caseTimer: null,

    stopAll() {
        if (this.t1) { clearInterval(this.t1); this.t1 = null; }
        if (this.t2) { clearInterval(this.t2); this.t2 = null; }
        if (this.caseTimer) { clearInterval(this.caseTimer); this.caseTimer = null; }
    },

    // 1. КОРОВКА (1 ★ за раунд)
    cow(box) {
        let active = false;
        let taps = 0;
        let timeLeft = 8;

        box.innerHTML = `
            <div style="text-align:center;">
                <span class="block-hint">Раунд 8 сек • Вход: 1 ★</span>
                <h3 style="margin-top:10px;font-size:20px;" id="cow-hud">Нажми «Начать» за 1 ★</h3>
            </div>
            <div class="cow-orb" id="cow-orb">
                <div style="width:132px;height:132px;">${GFX.svg.cow}</div>
            </div>
            <button class="btn-play-3d" id="cow-start">Начать сбор (1 ★)</button>
        `;

        const orb = document.getElementById("cow-orb");
        const hud = document.getElementById("cow-hud");
        const btn = document.getElementById("cow-start");

        orb.onclick = (e) => {
            if (!active) return;
            taps++;
            hud.innerHTML = `Время: <b style="color:var(--cyan)">${timeLeft}с</b> • Кликов: <b style="color:var(--gold)">${taps}</b>`;
            GFX.playSound("tap");
            CORE.haptic("light");
            const r = orb.getBoundingClientRect();
            for (let i = 0; i < 4; i++) {
                GFX.spawnParticle(orb, e.clientX - r.left, e.clientY - r.top, i % 2 ? "#ffffff" : "#fbbf24", 8, -55);
            }
        };

        btn.onclick = () => {
            if (active) return;
            if (CORE.state.stars < 1) {
                CORE.toast("Недостаточно звёзд! Пополните баланс через +");
                CORE.openShop();
                return;
            }
            CORE.spendStars(1, "Игра «Коровка»");
            CORE.incGames();
            active = true;
            taps = 0;
            timeLeft = 8;
            btn.disabled = true;
            btn.textContent = "Кликай по коровке!";
            hud.innerHTML = `Время: <b style="color:var(--cyan)">8с</b> • Кликов: <b style="color:var(--gold)">0</b>`;

            this.t1 = setInterval(() => {
                timeLeft--;
                hud.innerHTML = `Время: <b style="color:var(--cyan)">${timeLeft}с</b> • Кликов: <b style="color:var(--gold)">${taps}</b>`;
                if (timeLeft <= 0) {
                    this.stopAll();
                    active = false;
                    btn.disabled = false;
                    btn.textContent = "Играть снова (1 ★)";
                    const reward = taps >= 35 ? 3 : (taps >= 20 ? 2 : 1);
                    CORE.addStars(reward, `Коровка (${taps} кликов)`);
                    GFX.playSound("win");
                    CORE.haptic("medium");
                    CORE.toast(`Раунд завершён! Награда: +${reward} ★`);
                    hud.innerHTML = `Собрано <b style="color:var(--gold)">+${reward} ★</b> (${taps} кликов)`;
                }
            }, 1000);
        };
    },

    // 2. РАКЕТА (2 ★ за полёт)
    rocket(box) {
        let flying = false;
        let mult = 1.00;
        let crash = 1.00;
        const cost = 2;

        box.innerHTML = `
            <div class="rocket-viewport" id="r-sky">
                <canvas id="r-cv" width="420" height="225" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
                <div class="rocket-mult" id="r-mult">1.00x</div>
                ${GFX.svg.rocket}</div>
            </div>
            <span style="font-size:12px;color:var(--mut);">Запуск ракеты: <b style="color:#fff;">2 ★</b></span>
            <button class="btn-play-3d" id="r-btn">Запустить ракету (2 ★)</button>
        `;

        const sky = document.getElementById("r-sky");
        const multEl = document.getElementById("r-mult");
        const ship = document.getElementById("r-ship");
        const btn = document.getElementById("r-btn");
        const cv = document.getElementById("r-cv");
        const ctx = cv.getContext("2d");

        const stars = Array.from({ length: 36 }, () => ({
            x: Math.random() * 420, y: Math.random() * 225, s: 1 + Math.random() * 2, v: 0.6 + Math.random() * 1.4
        }));

        const loop = () => {
            ctx.clearRect(0, 0, 420, 225);
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            stars.forEach(s => {
                ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.28); ctx.fill();
                if (flying) {
                    s.x -= s.v * 3.2; s.y += s.v * 1.6;
                    if (s.x < 0) s.x = 420;
                    if (s.y > 225) s.y = 0;
                }
            });
            if (document.getElementById("r-cv")) requestAnimationFrame(loop);
        };
        loop();

        btn.onclick = () => {
            if (!flying) {
                if (CORE.state.stars < cost) {
                    CORE.toast("Недостаточно звёзд! Пополните баланс.");
                    CORE.openShop();
                    return;
                }
                CORE.spendStars(cost, "Запуск Ракеты");
                CORE.incGames();
                flying = true;
                mult = 1.00;
                crash = Number((1.20 + Math.random() * 3.2).toFixed(2));
                multEl.style.color = "#38bdf8";
                btn.className = "btn-play-3d green";
                btn.textContent = "Забрать (2 ★)";
                GFX.playSound("tap");
                CORE.haptic("medium");

                this.t2 = setInterval(() => {
                    const sr = ship.getBoundingClientRect();
                    const kr = sky.getBoundingClientRect();
                    GFX.spawnParticle(sky, sr.left - kr.left + 10, sr.top - kr.top + 50, "rgba(226,232,240,0.85)", 15, 36);
                    GFX.spawnParticle(sky, sr.left - kr.left + 15, sr.top - kr.top + 45, "#f97316", 8, 22);
                }, 60);

                this.t1 = setInterval(() => {
                    mult = Number((mult + 0.04).toFixed(2));
                    multEl.textContent = mult.toFixed(2) + "x";
                    const curWin = Math.max(2, Math.floor(cost * mult));
                    btn.textContent = `Забрать (+${curWin} ★)`;
                    const off = Math.min((mult - 1) * 42, 125);
                    ship.style.transform = `translate(${off * 1.45}px, ${-off}px) rotate(22deg)`;

                    if (mult >= crash) {
                        this.stopAll();
                        flying = false;
                        multEl.style.color = "#f43f5e";
                        multEl.textContent = `Улетела ${crash.toFixed(2)}x`;
                        btn.className = "btn-play-3d";
                        btn.textContent = "Запустить снова (2 ★)";
                        ship.style.transform = "none";
                        GFX.playSound("boom");
                        CORE.haptic("heavy");
                    }
                }, 90);
            } else {
                this.stopAll();
                flying = false;
                const win = Math.max(2, Math.floor(cost * mult));
                CORE.addStars(win, `Ракета (${mult.toFixed(2)}x)`);
                GFX.playSound("win");
                CORE.toast(`Успех! Получено +${win} ★`);
                multEl.style.color = "#10b981";
                btn.className = "btn-play-3d";
                btn.textContent = "Запустить снова (2 ★)";
                ship.style.transform = "none";
            }
        };
    },    // 3. АПГРЕЙД (3 ★ за синтез)
    upgrade(box) {
        let chance = 50;
        const cost = 3;

        const render = () => {
            const win = chance === 75 ? 4 : (chance === 50 ? 6 : 11);
            box.innerHTML = `
                <div style="text-align:center;">
                    <span class="block-hint">Уровень кристалла: Ур. ${CORE.state.crystalLvl}</span>
                </div>
                <div style="width:136px;height:136px;filter:drop-shadow(0 0 26px rgba(168,85,247,0.6));" id="upg-gem">
                    ${GFX.svg.upgrade}
                </div>
                <div style="font-size:13px;color:var(--mut);">
                    Вход: <b style="color:#fff;">3 ★</b> • Награда: <b style="color:var(--gold);">+${win} ★</b>
                </div>
                <div class="chance-row">
                    <button class="chance-btn ${chance === 75 ? 'active' : ''}" data-c="75">75% (+4 ★)</button>
                    <button class="chance-btn ${chance === 50 ? 'active' : ''}" data-c="50">50% (+6 ★)</button>
                    <button class="chance-btn ${chance === 25 ? 'active' : ''}" data-c="25">25% (+11 ★)</button>
                </div>
                <button class="btn-play-3d" id="upg-go">Синтезировать (3 ★)</button>
            `;

            box.querySelectorAll(".chance-btn").forEach(b => {
                b.onclick = () => { chance = Number(b.dataset.c); render(); };
            });

            document.getElementById("upg-go").onclick = () => {
                if (CORE.state.stars < cost) {
                    CORE.toast("Недостаточно звёзд! Нужно 3 ★.");
                    CORE.openShop();
                    return;
                }
                CORE.spendStars(cost, "Синтез Апгрейда");
                CORE.incGames();

                if (Math.random() * 100 <= chance) {
                    CORE.state.crystalLvl += 1;
                    CORE.addStars(win, `Апгрейд (Ур. ${CORE.state.crystalLvl})`);
                    CORE.unlockItem(`Кристалл Ур. ${CORE.state.crystalLvl}`, "upgrade");
                    GFX.playSound("win");
                    CORE.haptic("medium");
                    CORE.toast(`Успех! Кристалл Ур. ${CORE.state.crystalLvl} (+${win} ★)`);
                } else {
                    GFX.playSound("boom");
                    CORE.haptic("light");
                    CORE.toast("Энергия рассеялась! Попробуй ещё раз.");
                }
                CORE.save();
                render();
            };
        };
        render();
    },

    // 4. ЕЖЕДНЕВНЫЙ КЕЙС (РАЗ В 24 ЧАСА: 1, 5 или 10 ★)
    cases(box) {
        const DAY_MS = 24 * 60 * 60 * 1000;
        const rewards = new Array(1, 5, 10);

        const updateCaseUI = () => {
            const now = Date.now();
            const last = CORE.state.lastCaseTs || 0;
            const left = DAY_MS - (now - last);
            const ready = left <= 0;

            let timerStr = "Доступен прямо сейчас!";
            if (!ready) {
                const h = String(Math.floor(left / 3600000)).padStart(2, "0");
                const m = String(Math.floor((left % 3600000) / 60000)).padStart(2, "0");
                const s = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
                timerStr = `Следующий через ${h}:${m}:${s}`;
            }

            box.innerHTML = `
                <div style="text-align:center;">
                    <span class="block-hint">Бесплатно 1 раз в 24 часа</span>
                    <h3 style="margin-top:8px;font-size:18px;" id="case-status">${timerStr}</h3>
                </div>
                <div style="width:150px;height:150px;filter:drop-shadow(0 14px 26px rgba(124,58,237,0.6));" id="case-model">
                    ${GFX.svg.cases}
                </div>
                <div style="display:flex;gap:8px;width:100%;">
                    <div class="kpi-card" style="flex:1;text-align:center;padding:8px;"><span>Обычный</span><b style="color:var(--gold)">1 ★</b></div>
                    <div class="kpi-card" style="flex:1;text-align:center;padding:8px;"><span>Редкий</span><b style="color:var(--gold)">5 ★</b></div>
                    <div class="kpi-card" style="flex:1;text-align:center;padding:8px;"><span>Джекпот</span><b style="color:var(--gold)">10 ★</b></div>
                </div>
                <button class="btn-play-3d ${ready ? 'green' : ''}" id="case-open-btn" ${ready ? '' : 'disabled'}>
                    ${ready ? 'Открыть ежедневный кейс' : 'Ожидание 24 часа'}
                </button>
            `;

            const openBtn = document.getElementById("case-open-btn");
            const model = document.getElementById("case-model");

            if (openBtn && ready) {
                openBtn.onclick = () => {
                    openBtn.disabled = true;
                    model.classList.add("shake-box");
                    GFX.playSound("tap");
                    CORE.haptic("medium");

                    setTimeout(() => {
                        model.classList.remove("shake-box");
                        const prize = rewards[Math.floor(Math.random() * rewards.length)];
                        CORE.state.lastCaseTs = Date.now();
                        CORE.addStars(prize, "Ежедневный кейс (24ч)");
                        CORE.unlockItem(`Трофей дня (+${prize} ★)`, "cases");
                        GFX.playSound("win");
                        CORE.haptic("heavy");
                        CORE.toast(`Из ежедневного кейса выпало +${prize} ★!`);
                        updateCaseUI();
                    }, 950);
                };
            }
        };

        updateCaseUI();
        this.caseTimer = setInterval(() => {
            if (document.getElementById("case-status")) updateCaseUI();
        }, 1000);
    }
};
