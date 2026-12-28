const tg = window.Telegram.WebApp;
tg.expand();

const BIN_ID = '6b31460220bef432c74838a8';
const MASTER_KEY = 'ВСТАВЬТЕ_ВАШ_MASTER_KEY_СЮДА'; 
const BOT_USERNAME = 'Kuziq_bot'; 

const user = tg.initDataUnsafe?.user || { id: 'test_user', first_name: 'Игрок' };
const userId = String(user.id);

let dbData = { users: {}, online: {} };
let currentBalance = 100; // Стартовый баланс для теста

async function loadUserData() {
    updateBalanceUI();
    if (MASTER_KEY === 'ВСТАВЬТЕ_ВАШ_MASTER_KEY_СЮДА') return;

    try {
        const res = await fetch(`https://jsonbin.io{BIN_ID}/latest`, {
            headers: { 'X-Master-Key': MASTER_KEY }
        });
        const json = await res.json();
        dbData = json.record || { users: {}, online: {} };

        if (!dbData.users[userId]) {
            dbData.users[userId] = { name: user.first_name, stars: 50 };
            await saveUserData();
        }
        currentBalance = dbData.users[userId].stars;
        updateBalanceUI();
    } catch (e) {
        console.error('Ошибка БД:', e);
    }
}

async function saveUserData() {
    if (MASTER_KEY === 'ВСТАВЬТЕ_ВАШ_MASTER_KEY_СЮДА') return;
    dbData.users[userId].stars = currentBalance;
    try {
        await fetch(`https://jsonbin.io{BIN_ID}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'X-Master-Key': MASTER_KEY
            },
            body: JSON.stringify(dbData)
        });
    } catch (e) {
        console.error('Ошибка сохранения:', e);
    }
}

function updateBalanceUI() {
    document.getElementById('user-balance').innerText = currentBalance;
}

function openTopUp() {
    tg.showConfirm(
        'Перейти в Kuziq_bot для пополнения баланса через Telegram Stars?',
        (confirmed) => {
            if (confirmed) tg.openTelegramLink(`https://t.me{BOT_USERNAME}?start=pay`);
        }
    );
}

// НАВИГАЦИЯ ПО ВСЕМ 4 ИГРАМ
function openGame(gameName) {
    document.getElementById('lobby-screen').classList.add('hidden');
    document.querySelectorAll('.game-screen').forEach(el => el.classList.add('hidden'));
    document.getElementById(`game-${gameName}-screen`).classList.remove('hidden');
}

function backToLobby() {
    if (rocketInterval) clearInterval(rocketInterval);
    document.querySelectorAll('.game-screen').forEach(el => el.classList.add('hidden'));
    document.getElementById('lobby-screen').classList.remove('hidden');
}

function setBet(inputId, amount) {
    document.getElementById(inputId).value = amount;
}

// ================= 1. ИГРА КОРОВКА =================
const multipliers = [1.2, 1.5, 2.0, 3.0, 5.0];
let currentStep = 0;
let cowBet = 0;

function resetRoad() {
    const lanes = document.querySelectorAll('.road-lane');
    lanes.forEach((lane, idx) => {
        lane.classList.remove('passed', 'crashed');
        lane.innerHTML = `<span>x${multipliers[idx]}</span>` + (idx === 0 ? '<div class="cow-avatar">🐮</div>' : '');
    });
}

async function startCowRound() {
    const bet = parseInt(document.getElementById('cow-bet').value);
    if (isNaN(bet) || bet <= 0) return tg.showAlert('Введите ставку!');
    if (bet > currentBalance) return tg.showAlert('Недостаточно звезд!');

    currentBalance -= bet;
    cowBet = bet;
    currentStep = 0;
    updateBalanceUI();
    await saveUserData();

    resetRoad();
    document.getElementById('start-cow-btn').classList.add('hidden');
    document.getElementById('active-round-btns').classList.remove('hidden');
    document.getElementById('win-preview').innerText = cowBet;
    document.getElementById('cow-status').innerText = 'Нажмите «Шаг вперед»!';
}

async function makeCowStep() {
    const lanes = document.querySelectorAll('.road-lane');
    if (Math.random() < 0.65) {
        lanes[currentStep].classList.add('passed');
        lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div>✅</div>`;
        const win = Math.floor(cowBet * multipliers[currentStep]);
        document.getElementById('win-preview').innerText = win;
        currentStep++;

        if (currentStep < lanes.length) {
            lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div class="cow-avatar">🐮</div>`;
            document.getElementById('cow-status').innerText = `Успех! Выигрыш: ${win} ⭐`;
        } else {
            await cashoutCow();
        }
    } else {
        lanes[currentStep].classList.add('crashed');
        lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div class="cow-avatar">💥</div>`;
        document.getElementById('cow-status').innerText = `Сгорело ${cowBet} ⭐!`;
        document.getElementById('active-round-btns').classList.add('hidden');
        document.getElementById('start-cow-btn').classList.remove('hidden');
    }
}

async function cashoutCow() {
    const mult = currentStep > 0 ? multipliers[currentStep - 1] : 1;
    const win = Math.floor(cowBet * mult);
    currentBalance += win;
    updateBalanceUI();
    await saveUserData();
    document.getElementById('cow-status').innerText = `Вы забрали ${win} ⭐!`;
    document.getElementById('active-round-btns').classList.add('hidden');
    document.getElementById('start-cow-btn').classList.remove('hidden');
}

// ================= 2. ИГРА АПГРЕЙД =================
let selectedUpgMult = 2.0;
let selectedUpgChance = 48;

function selectUpgMult(mult, chance) {
    selectedUpgMult = mult;
    selectedUpgChance = chance;
    document.getElementById('upg-chance-display').innerText = chance + '%';
    document.getElementById('upg-mult-display').innerText = `Множитель x${mult.toFixed(2)}`;
}

async function playUpgrade() {
    const bet = parseInt(document.getElementById('upg-bet').value);
    if (isNaN(bet) || bet <= 0) return tg.showAlert('Введите ставку!');
    if (bet > currentBalance) return tg.showAlert('Недостаточно звезд!');

    currentBalance -= bet;
    updateBalanceUI();

    const roll = Math.random() * 100;
    const statusEl = document.getElementById('upg-status');

    if (roll <= selectedUpgChance) {
        const win = Math.floor(bet * selectedUpgMult);
        currentBalance += win;
        statusEl.innerText = `Успех! Вы выиграли ${win} ⭐`;
        statusEl.style.color = '#2ce886';
    } else {
        statusEl.innerText = `Неудача! Ставка ${bet} ⭐ сгорела`;
        statusEl.style.color = '#ff4d4d';
    }
    updateBalanceUI();
    await saveUserData();
}

// ================= 3. ИГРА РАКЕТА =================
let rocketInterval = null;
let rocketMult = 1.00;
let rocketBet = 0;

async function startRocket() {
    const bet = parseInt(document.getElementById('rocket-bet').value);
    if (isNaN(bet) || bet <= 0) return tg.showAlert('Введите ставку!');
    if (bet > currentBalance) return tg.showAlert('Недостаточно звезд!');

    currentBalance -= bet;
    rocketBet = bet;
    rocketMult = 1.00;
    updateBalanceUI();
    await saveUserData();

    document.getElementById('rocket-start-btn').classList.add('hidden');
    document.getElementById('rocket-cashout-btn').classList.remove('hidden');
    document.getElementById('rocket-status').innerText = 'Ракета летит...';
    document.getElementById('rocket-icon').innerText = '🚀';

    // Точка взрыва от 1.10 до 4.50
    const crashPoint = +(1.1 + Math.random() * 3.4).toFixed(2);

    rocketInterval = setInterval(() => {
        rocketMult = +(rocketMult + 0.05).toFixed(2);
        document.getElementById('rocket-mult').innerText = `x${rocketMult.toFixed(2)}`;
        document.getElementById('rocket-win-val').innerText = Math.floor(rocketBet * rocketMult);

        if (rocketMult >= crashPoint) {
            clearInterval(rocketInterval);
            document.getElementById('rocket-icon').innerText = '💥';
            document.getElementById('rocket-status').innerText = `Взрыв на x${rocketMult}! Ставка сгорела.`;
            document.getElementById('rocket-cashout-btn').classList.add('hidden');
            document.getElementById('rocket-start-btn').classList.remove('hidden');
        }
    }, 150);
}

async function cashoutRocket() {
    clearInterval(rocketInterval);
    const win = Math.floor(rocketBet * rocketMult);
    currentBalance += win;
    updateBalanceUI();
    await saveUserData();

    document.getElementById('rocket-status').innerText = `Вы успели забрать ${win} ⭐!`;
    document.getElementById('rocket-cashout-btn').classList.add('hidden');
    document.getElementById('rocket-start-btn').classList.remove('hidden');
}

// ================= 4. ИГРА КЕЙСЫ =================
async function openCase(price, minWin, maxWin) {
    if (price > currentBalance) return tg.showAlert('Недостаточно звезд для открытия!');
    currentBalance -= price;

    const reward = Math.floor(Math.random() * (maxWin - minWin + 1)) + minWin;
    currentBalance += reward;
    updateBalanceUI();
    await saveUserData();

    document.getElementById('case-status').innerText = `🎉 Вам выпало: ${reward} ⭐!`;
}

loadUserData();
