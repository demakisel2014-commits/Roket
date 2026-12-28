const tg = window.Telegram.WebApp;
tg.expand();

const BIN_ID = '6b31460220bef432c74838a8';
const MASTER_KEY = 'ВСТАВЬТЕ_ВАШ_MASTER_KEY_СЮДА'; 
const BOT_USERNAME = 'ВАШ_БОТ_USERNAME'; 

const user = tg.initDataUnsafe?.user || { id: 'test_user', first_name: 'Игрок' };
const userId = String(user.id);

let dbData = { users: {}, online: {} };
let currentBalance = 0;

// Переменные для активного раунда Коровки
const multipliers = [1.2, 1.5, 2.0, 3.0, 5.0];
let currentStep = 0;
let currentBet = 0;

async function loadUserData() {
    try {
        // Правильный адрес API JSONBin v3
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
        console.error('Ошибка загрузки БД:', e);
        currentBalance = 100; // Тестовый баланс, если ключ не вставлен
        updateBalanceUI();
    }
}

async function saveUserData() {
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
        console.error('Ошибка сохранения БД:', e);
    }
}

function updateBalanceUI() {
    document.getElementById('user-balance').innerText = currentBalance;
}

function openTopUp() {
    tg.showConfirm(
        'Перейти в бота для пополнения баланса через Telegram Stars?',
        (confirmed) => {
            if (confirmed) {
                tg.openTelegramLink(`https://t.me{BOT_USERNAME}?start=pay`);
            }
        }
    );
}

function openGame(gameName) {
    if (gameName === 'upgrade') {
        tg.showAlert('Режим «Апгрейд» скоро откроется!');
        return;
    }
    document.getElementById('lobby-screen').classList.add('hidden');
    document.getElementById('game-cow-screen').classList.remove('hidden');
}

function backToLobby() {
    document.getElementById('game-cow-screen').classList.add('hidden');
    document.getElementById('lobby-screen').classList.remove('hidden');
}

function setBet(amount) {
    document.getElementById('bet-amount').value = amount;
}

// Сброс дороги перед новым раундом
function resetRoad() {
    const lanes = document.querySelectorAll('.road-lane');
    lanes.forEach((lane, idx) => {
        lane.classList.remove('passed', 'crashed');
        lane.innerHTML = `<span>x${multipliers[idx]}</span>` + (idx === 0 ? '<div class="cow-avatar">🐮</div>' : '');
    });
}

// Старт раунда
async function startCowRound() {
    const bet = parseInt(document.getElementById('bet-amount').value);
    if (isNaN(bet) || bet <= 0) return tg.showAlert('Введите корректную ставку!');
    if (bet > currentBalance) return tg.showAlert('Недостаточно звезд!');

    currentBalance -= bet;
    currentBet = bet;
    currentStep = 0;
    updateBalanceUI();
    await saveUserData();

    resetRoad();
    document.getElementById('start-cow-btn').classList.add('hidden');
    document.getElementById('active-round-btns').classList.remove('hidden');
    document.getElementById('win-preview').innerText = currentBet;
    document.getElementById('cow-status').innerText = 'Нажмите «Шаг вперед», чтобы перейти полосу!';
}

// Шаг коровки по дороге
async function makeCowStep() {
    const lanes = document.querySelectorAll('.road-lane');
    // Шанс пройти полосу — 65%
    const survived = Math.random() < 0.65;

    if (survived) {
        lanes[currentStep].classList.add('passed');
        lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div>✅</div>`;
        
        const currentWin = Math.floor(currentBet * multipliers[currentStep]);
        document.getElementById('win-preview').innerText = currentWin;
        currentStep++;

        if (currentStep < lanes.length) {
            lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div class="cow-avatar">🐮</div>`;
            document.getElementById('cow-status').innerText = `Успех! Текущий выигрыш: ${currentWin} ⭐`;
            tg.HapticFeedback.impactOccurred('light');
        } else {
            // Дошли до конца дороги
            await cashoutCow();
        }
    } else {
        lanes[currentStep].classList.add('crashed');
        lanes[currentStep].innerHTML = `<span>x${multipliers[currentStep]}</span><div class="cow-avatar">💥</div>`;
        document.getElementById('cow-status').innerText = `Коровку сбила машина! Ставка ${currentBet} ⭐ сгорела.`;
        tg.HapticFeedback.notificationOccurred('error');
        endRoundUI();
    }
}

// Забрать выигрыш
async function cashoutCow() {
    const mult = currentStep > 0 ? multipliers[currentStep - 1] : 1;
    const winAmount = Math.floor(currentBet * mult);
    currentBalance += winAmount;
    updateBalanceUI();
    await saveUserData();

    document.getElementById('cow-status').innerText = `Вы забрали ${winAmount} ⭐!`;
    tg.HapticFeedback.notificationOccurred('success');
    endRoundUI();
}

function endRoundUI() {
    document.getElementById('active-round-btns').classList.add('hidden');
    document.getElementById('start-cow-btn').classList.remove('hidden');
}

loadUserData();
