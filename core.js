const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
    tg.expand();
    tg.setHeaderColor('#081224');
}

let balance = Number(localStorage.getItem('kuziq_balance') || 0);
let usedCodes = JSON.parse(localStorage.getItem('kuziq_used_codes') || '[]');

function updateBalanceUI() {
    document.getElementById('user-balance').textContent = balance.toLocaleString('ru-RU');
    localStorage.setItem('kuziq_balance', balance);
}
updateBalanceUI();

function setBet(inputId, val) {
    const input = document.getElementById(inputId);
    input.value = val === 'all' ? balance : val;
}

function openGame(name) {
    document.getElementById('lobby-view').classList.add('hidden');
    document.getElementById('game-view').classList.remove('hidden');
    const games = ['upgrade', 'rocket', 'mines', 'coin', 'dice'];
    for (let i = 0; i < games.length; i++) {
        document.getElementById('screen-' + games[i]).classList.toggle('hidden', games[i] !== name);
    }
}

function backToLobby() {
    document.getElementById('game-view').classList.add('hidden');
    document.getElementById('lobby-view').classList.remove('hidden');
}

function openTopupModal() {
    closeModals();
    document.getElementById('topup-modal').classList.add('open');
}

function openAdminTg() {
    if (tg && tg.openTelegramLink) {
        tg.openTelegramLink('https://t.me');
    }
}

function switchToRedeem() {
    closeModals();
    openRedeemModal();
}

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
    if (navigator.clipboard) navigator.clipboard.writeText(code);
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
    document.querySelectorAll('.modal-overlay').forEach(function(m) { m.classList.remove('open'); });
}

const canvas = document.getElementById('snow-canvas');
const ctx = canvas.getContext('2d');
let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const flakes = Array.from({ length: 50 }, function() {
    return { x: Math.random() * width, y: Math.random() * height, r: Math.random() * 2.6 + 1, s: Math.random() * 1.1 + 0.4 };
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
