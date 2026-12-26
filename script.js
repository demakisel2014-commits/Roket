// 1. АПГРЕЙД
let currentMult = 10;
let currentChance = 9;
let currentRotation = 0;

function setMultiplier(mult, chance, btn) {
    currentMult = mult;
    currentChance = chance;
    document.querySelectorAll('.mult-btn').forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    document.getElementById('chance-text').textContent = chance + '%';
    const deg = Math.round((chance / 100) * 360);
    document.getElementById('wheel-ring').style.background =
        'conic-gradient(#22d3ee 0deg ' + deg + 'deg, rgba(15, 23, 42, 0.85) ' + deg + 'deg 360deg)';
}

function spinUpgrade() {
    const bet = Number(document.getElementById('bet-input').value);
    const status = document.getElementById('upgrade-status');
    if (bet <= 0 || bet > balance) {
        status.style.color = '#f87171';
        status.textContent = 'Недостаточно звёзд!';
        return;
    }
    balance -= bet;
    updateBalanceUI();
    status.textContent = '';

    const win = Math.random() * 100 < currentChance;
    const winSectorDeg = (currentChance / 100) * 360;
    const targetAngle = win ? Math.random() * (winSectorDeg - 4) + 2 : winSectorDeg + 10 + Math.random() * (340 - winSectorDeg);

    currentRotation += 1440 + (360 - targetAngle) - (currentRotation % 360);
    document.getElementById('wheel-ring').style.transform = 'rotate(' + currentRotation + 'deg)';

    setTimeout(function() {
        if (win) {
            const prize = Math.round(bet * currentMult);
            balance += prize;
            updateBalanceUI();
            status.style.color = '#4ade80';
            status.textContent = '❄️ Победа! +' + prize.toLocaleString('ru-RU') + ' ⭐';
        } else {
            status.style.color = '#f87171';
            status.textContent = 'Не повезло! Попробуй ещё ❄️';
        }
    }, 2250);
}

// 2. РАКЕТА
let rocketInterval = null;
let rocketRunning = false;
let rocketMult = 1.00;
let rocketCrashPoint = 1.00;
let activeRocketBet = 0;

function toggleRocket() {
    const btn = document.getElementById('rocket-btn');
    const status = document.getElementById('rocket-status');
    const multDisplay = document.getElementById('rocket-mult');

    if (!rocketRunning) {
        const bet = Number(document.getElementById('rocket-bet').value);
        if (bet <= 0 || bet > balance) {
            status.style.color = '#f87171';
            status.textContent = 'Недостаточно звёзд!';
            return;
        }
        balance -= bet;
        updateBalanceUI();
        activeRocketBet = bet;
        rocketRunning = true;
        rocketMult = 1.00;
        rocketCrashPoint = Number((1 + Math.random() * 3.5).toFixed(2));
        status.textContent = '';
        btn.textContent = '💰 ЗАБРАТЬ ВЫИГРЫШ';

        rocketInterval = setInterval(function() {
            rocketMult = Number((rocketMult + 0.04).toFixed(2));
            multDisplay.textContent = rocketMult.toFixed(2) + 'x';
            if (rocketMult >= rocketCrashPoint) {
                clearInterval(rocketInterval);
                rocketRunning = false;
                btn.textContent = '🚀 ЗАПУСТИТЬ РАКЕТУ';
                status.style.color = '#f87171';
                status.textContent = '💥 Улетела на ' + rocketCrashPoint.toFixed(2) + 'x!';
            }
        }, 120);
    } else {
        clearInterval(rocketInterval);
        rocketRunning = false;
        const win = Math.round(activeRocketBet * rocketMult);
        balance += win;
        updateBalanceUI();
        btn.textContent = '🚀 ЗАПУСТИТЬ РАКЕТУ';
        status.style.color = '#4ade80';
        status.textContent = '❄️ Успел! +' + win.toLocaleString('ru-RU') + ' ⭐';
    }
}

// 3. МИНЫ
let minesActive = false;
let minesBetAmount = 0;
let minesBombs = new Array();
let minesOpened = 0;
let minesCurrentMult = 1.00;

function renderMinesBoard(revealAll) {
    const grid = document.getElementById('mines-grid');
    grid.innerHTML = '';
    for (let i = 0; i < 25; i++) {
        const cell = document.createElement('div');
        cell.className = 'mine-cell';
        if (revealAll && minesBombs.includes(i)) {
            cell.classList.add('bomb');
            cell.textContent = '💣';
        }
        cell.onclick = function() { clickMineCell(i, cell); };
        grid.appendChild(cell);
    }
}
renderMinesBoard(false);

function handleMinesBtn() {
    const status = document.getElementById('mines-status');
    const btn = document.getElementById('mines-btn');

    if (!minesActive) {
        const bet = Number(document.getElementById('mines-bet').value);
        if (bet <= 0 || bet > balance) {
            status.style.color = '#f87171';
            status.textContent = 'Недостаточно звёзд!';
            return;
        }
        balance -= bet;
        updateBalanceUI();
        minesBetAmount = bet;
        minesActive = true;
        minesOpened = 0;
        minesCurrentMult = 1.00;
        minesBombs = new Array();
        while (minesBombs.length < 3) {
            const r = Math.floor(Math.random() * 25);
            if (!minesBombs.includes(r)) minesBombs.push(r);
        }
        renderMinesBoard(false);
        document.getElementById('mines-mult').textContent = 'x1.00';
        btn.textContent = '💰 ЗАБРАТЬ (' + bet + ' ⭐)';
        status.textContent = '';
    } else if (minesOpened > 0) {
        minesActive = false;
        const win = Math.round(minesBetAmount * minesCurrentMult);
        balance += win;
        updateBalanceUI();
        renderMinesBoard(true);
        btn.textContent = '💣 НАЧАТЬ ИГРУ';
        status.style.color = '#4ade80';
        status.textContent = '❄️ Выигрыш: +' + win.toLocaleString('ru-RU') + ' ⭐!';
    }
}

function clickMineCell(idx, cell) {
    if (!minesActive || cell.classList.contains('safe')) return;
    const status = document.getElementById('mines-status');
    const btn = document.getElementById('mines-btn');

    if (minesBombs.includes(idx)) {
        minesActive = false;
        renderMinesBoard(true);
        btn.textContent = '💣 НАЧАТЬ ИГРУ';
        status.style.color = '#f87171';
        status.textContent = '💥 Бум! Вы попали на мину.';
    } else {
        cell.classList.add('safe');
        cell.textContent = '💎';
        minesOpened++;
        minesCurrentMult = Number((1 + minesOpened * 0.24).toFixed(2));
        document.getElementById('mines-mult').textContent = 'x' + minesCurrentMult.toFixed(2);
        btn.textContent = '💰 ЗАБРАТЬ (' + Math.round(minesBetAmount * minesCurrentMult) + ' ⭐)';
    }
}

// 4. МОНЕТКА
let selectedCoinSide = 'heads';
let coinSpinning = false;

function pickCoinSide(side) {
    selectedCoinSide = side;
    document.getElementById('pick-heads').classList.toggle('active', side === 'heads');
    document.getElementById('pick-tails').classList.toggle('active', side === 'tails');
}

function flipCoin() {
    if (coinSpinning) return;
    const bet = Number(document.getElementById('coin-bet').value);
    const status = document.getElementById('coin-status');
    const disc = document.getElementById('coin-disc');

    if (bet <= 0 || bet > balance) {
        status.style.color = '#f87171';
        status.textContent = 'Недостаточно звёзд!';
        return;
    }

    balance -= bet;
    updateBalanceUI();
    coinSpinning = true;
    status.textContent = '';
    disc.classList.add('flipping');

    setTimeout(function() {
        disc.classList.remove('flipping');
        coinSpinning = false;
        const result = Math.random() < 0.5 ? 'heads' : 'tails';
        disc.textContent = result === 'heads' ? '❄️' : '🔥';

        if (result === selectedCoinSide) {
            const win = Math.round(bet * 1.95);
            balance += win;
            updateBalanceUI();
            status.style.color = '#4ade80';
            status.textContent = '🎉 Угадал! +' + win.toLocaleString('ru-RU') + ' ⭐';
        } else {
            status.style.color = '#f87171';
            status.textContent = 'Не выпало! Попробуй снова ❄️';
        }
    }, 700);
}

// 5. КУБИК
function updateDiceSlider(val) {
    document.getElementById('dice-chance-val').textContent = val + '%';
    document.getElementById('dice-target').textContent = val;
    document.getElementById('dice-mult-val').textContent = 'x' + (98 / Number(val)).toFixed(2);
}

function rollDice() {
    const bet = Number(document.getElementById('dice-bet').value);
    const chance = Number(document.getElementById('dice-slider').value);
    const status = document.getElementById('dice-status');
    const rollDisplay = document.getElementById('dice-roll-num');

    if (bet <= 0 || bet > balance) {
        status.style.color = '#f87171';
        status.textContent = 'Недостаточно звёзд!';
        return;
    }

    balance -= bet;
    updateBalanceUI();

    const rolled = Math.floor(Math.random() * 100) + 1;
    rollDisplay.textContent = rolled;

    if (rolled <= chance) {
        const win = Math.round(bet * (98 / chance));
        balance += win;
        updateBalanceUI();
        rollDisplay.style.color = '#4ade80';
        status.style.color = '#4ade80';
        status.textContent = '🎲 Выпало ' + rolled + '! +' + win.toLocaleString('ru-RU') + ' ⭐';
    } else {
        rollDisplay.style.color = '#f87171';
        status.style.color = '#f87171';
        status.textContent = 'Выпало ' + rolled + ' (нужно ≤ ' + chance + ')';
    }
}
<script src="core.js"></script>
    <script src="script.js"></script>
</body>
</html>
