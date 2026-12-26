const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
    tg.expand();
    tg.setHeaderColor('#071324');
}

let balance = Number(localStorage.getItem('kuziq_balance') || 0);
let usedCodes = JSON.parse(localStorage.getItem('kuziq_used_codes') || '[]');
let currentMult = 10;
let currentChance = 9;
let currentRotation = 0;

function updateBalanceUI() {
    document.getElementById('user-balance').textContent = balance.toLocaleString('ru-RU');
    localStorage.setItem('kuziq_balance', balance);
}
updateBalanceUI();

let clickCount = 0;
let clickTimer = null;

document.getElementById('secret-logo').addEventListener('click', function() {
    clickCount++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(function() { clickCount = 0; }, 2000);

    if (clickCount >= 5) {
        clickCount = 0;
        document.getElementById('admin-pass-input').value = '';
        document.getElementById('pass-status').textContent = '';
        document.getElementById('pass-modal').classList.add('open');
    }
});

function checkAdminPass() {
    const pass = document.getElementById('admin-pass-input').value.trim();
    if (pass === 'Demyankiselevkuzi') {
        closeModals();
        document.getElementById('admin-modal').classList.add('open');
    } else {
        document.getElementById('pass-status').style.color = '#f87171';
        document.getElementById('pass-status').textContent = '❌ Неверный пароль!';
    }
}

function generatePromoCode() {
    const amount = Math.max(1, Number(document.getElementById('admin-stars-input').value) || 0);
    const pin = Math.floor(1000 + Math.random() * 9000);
    const code = 'KZ' + amount + '-' + pin;
    document.getElementById('generated-code').textContent = code;
    document.getElementById('copy-hint').textContent = 'Код создан! Нажми на него, чтобы скопировать 📋';
}

function copyCode() {
    const code = document.getElementById('generated-code').textContent;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(code);
    }
    document.getElementById('copy-hint').textContent = '✅ Скопировано: ' + code;
}

function openRedeemModal() {
    document.getElementById('promo-input').value = '';
    document.getElementById('redeem-status').textContent = '';
    document.getElementById('redeem-modal').classList.add('open');
}

function redeemPromo() {
    const raw = document.getElementById('promo-input').value.trim().toUpperCase();
    const statusEl = document.getElementById('redeem-status');
    const match = raw.match(/^KZ(\d+)-(\d{4})$/);

    if (!match) {
        statusEl.style.color = '#f87171';
        statusEl.textContent = '❌ Неверный формат промокода!';
        return;
    }

    if (usedCodes.includes(raw)) {
        statusEl.style.color = '#f87171';
        statusEl.textContent = '⚠️ Этот промокод уже активирован!';
        return;
    }

    const reward = Number(match[1]);
    balance += reward;
    usedCodes.push(raw);
    localStorage.setItem('kuziq_used_codes', JSON.stringify(usedCodes));
    updateBalanceUI();

    statusEl.style.color = '#4ade80';
    statusEl.textContent = '🎉 Начислено +' + reward.toLocaleString('ru-RU') + ' ⭐!';
}

function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach(function(m) {
        m.classList.remove('open');
    });
}

function setMultiplier(mult, chance, btn) {
    currentMult = mult;
    currentChance = chance;
    document.querySelectorAll('.mult-btn').forEach(function(b) {
        b.classList.remove('active');
    });
    btn.classList.add('active');

    document.getElementById('chance-text').textContent = chance + '%';
    const deg = Math.round((chance / 100) * 360);
    document.getElementById('wheel-ring').style.background =
        'conic-gradient(#22d3ee 0deg ' + deg + 'deg, rgba(15, 23, 42, 0.85) ' + deg + 'deg 360deg)';
}

function setBet(val) {
    const input = document.getElementById('bet-input');
    input.value = val === 'all' ? balance : val;
}

function spinUpgrade() {
    const bet = Number(document.getElementById('bet-input').value);
    const status = document.getElementById('upgrade-status');

    if (bet <= 0 || bet > balance) {
        status.style.color = '#f87171';
        status.textContent = 'Недостаточно звёзд на балансе!';
        return;
    }

    balance -= bet;
    updateBalanceUI();
    status.textContent = '';

    const win = Math.random() * 100 < currentChance;
    const winSectorDeg = (currentChance / 100) * 360;
    const targetAngle = win
        ? Math.random() * (winSectorDeg - 4) + 2
        : winSectorDeg + 10 + Math.random() * (340 - winSectorDeg);

    currentRotation += 1440 + (360 - targetAngle) - (currentRotation % 360);
    document.getElementById('wheel-ring').style.transform = 'rotate(' + currentRotation + 'deg)';

    setTimeout(function() {
        if (win) {
            const prize = Math.round(bet * currentMult);
            balance += prize;
            updateBalanceUI();
            status.style.color = '#4ade80';
            status.textContent = '❄️ Победа! Выигрыш: +' + prize.toLocaleString('ru-RU') + ' ⭐';
        } else {
            status.style.color = '#f87171';
            status.textContent = 'Не повезло! Попробуй ещё раз ❄️';
        }
    }, 2250);
}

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
                status.textContent = '💥 Ракета улетела на ' + rocketCrashPoint.toFixed(2) + 'x!';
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
        status.textContent = '❄️ Успел! Выигрыш: +' + win.toLocaleString('ru-RU') + ' ⭐';
    }
}

function switchTab(tab) {
    document.getElementById('tab-rocket').classList.toggle('active', tab === 'rocket');
    document.getElementById('tab-upgrade').classList.toggle('active', tab === 'upgrade');
    document.getElementById('screen-rocket').classList.toggle('hidden', tab !== 'rocket');
    document.getElementById('screen-upgrade').classList.toggle('hidden', tab !== 'upgrade');
}

const canvas = document.getElementById('snow-canvas');
const ctx = canvas.getContext('2d');
let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const flakes = Array.from({ length: 55 }, function() {
    return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.8 + 1,
        s: Math.random() * 1.1 + 0.4
    };
});

function drawSnow() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.beginPath();
    for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        ctx.moveTo(f.x, f.y);
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        f.y += f.s;
        f.x += Math.sin(f.y * 0.015) * 0.4;
        if (f.y > height) { f.y = -5; f.x = Math.random() * width; }
    }
    ctx.fill();
    requestAnimationFrame(drawSnow);
}
drawSnow();

window.addEventListener('resize', function() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});
