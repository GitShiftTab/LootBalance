const USERS_STORAGE_KEY = 'loootbalance_users_v2';
const SESSION_STORAGE_KEY = 'loootbalance_session_user_v2';
const GUEST_STORAGE_KEY = 'loootbalance_guest_state_v2';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_ELIXIR = 10;
const MIN_DECK_SIZE = 1;
const MAX_DECK_SIZE = 5;

const NPC_OPPONENTS = [
  {
    id: 'npc-weak',
    tierLabel: 'Слабый NPC',
    name: 'Гоблин-Сборщик',
    reward: 90,
    deck: [
      { name: 'Осколок Руды', atk: 18, hp: 80, abilityType: 'shield', shieldAmount: 14, abilityText: 'Панцирь: +14 щита при ходе' },
      { name: 'Ржавый Нож', atk: 21, hp: 70, abilityType: 'bonus_hit', bonusDmg: 8, abilityText: 'Укол: +8 урона' }
    ]
  },
  {
    id: 'npc-medium',
    tierLabel: 'Средний NPC',
    name: 'Страж Символов',
    reward: 180,
    deck: [
      { name: 'Печать Глифа', atk: 29, hp: 115, abilityType: 'shield', shieldAmount: 24, abilityText: 'Глиф-щит: +24 щита при ходе' },
      { name: 'Каратель Пути', atk: 33, hp: 105, abilityType: 'vampirism', lifesteal: 0.28, abilityText: 'Кража сил: лечит 28% от урона' }
    ]
  },
  {
    id: 'npc-strong',
    tierLabel: 'Сильный NPC',
    name: 'Архонт Бездны',
    reward: 320,
    deck: [
      { name: 'Тёмный Оракул', atk: 42, hp: 155, abilityType: 'heal', healAmount: 22, abilityText: 'Поток Бездны: лечит 22 HP' },
      { name: 'Клинок Разлома', atk: 48, hp: 145, abilityType: 'bonus_hit', bonusDmg: 18, abilityText: 'Разлом: +18 урона' }
    ]
  },
  {
    id: 'npc-boss',
    tierLabel: 'Босс',
    name: 'Повелитель Матрицы',
    reward: 550,
    deck: [
      { name: 'Ядро Символов', atk: 56, hp: 215, abilityType: 'vampirism', lifesteal: 0.34, abilityText: 'Матричный вампиризм: лечит 34% от урона' },
      { name: 'Владыка Кода', atk: 62, hp: 205, abilityType: 'shield', shieldAmount: 38, abilityText: 'Силовое поле: +38 щита' }
    ]
  },
  {
    id: 'npc-overlord',
    tierLabel: 'Мифический NPC',
    name: 'Страж Разлома',
    reward: 800,
    deck: [
      { name: 'Сфера Сингулярности', atk: 68, hp: 260, abilityType: 'heal', healAmount: 34, abilityText: 'Сингулярность: лечит 34 HP' },
      { name: 'Жнец Реальности', atk: 75, hp: 250, abilityType: 'bonus_hit', bonusDmg: 26, abilityText: 'Жатва: +26 урона' }
    ]
  },
  {
    id: 'npc-emperor',
    tierLabel: 'Секретный Босс',
    name: 'Император Символов',
    reward: 1200,
    deck: [
      { name: 'Абсолютный Глиф', atk: 84, hp: 320, abilityType: 'vampirism', lifesteal: 0.4, abilityText: 'Абсолютный вампиризм: лечит 40% от урона' },
      { name: 'Корона Вечности', atk: 92, hp: 310, abilityType: 'shield', shieldAmount: 50, abilityText: 'Вечный барьер: +50 щита' }
    ]
  }
];

const PAGE_META = {
  cases: {
    title: 'Кейсы карт и брони',
    subtitle: 'Каждый кейс стоит 100 золота. Во время прокрутки видна только редкость.'
  },
  inventory: {
    title: 'Инвентарь',
    subtitle: 'Твои карты и броня, их стоимость и продажа за золото.'
  },
  upgrade: {
    title: 'Апгрейд карт и брони',
    subtitle: 'Улучшай карты и броню до следующей редкости через колесо шанса.'
  },
  farm: {
    title: 'Фармилка',
    subtitle: 'Кнопки появляются раз в секунду и пропадают через 1 секунду. Награда: 2–10 золота.'
  },
  battle: {
    title: 'Бои с NPC',
    subtitle: '6 усиленных противников, колода 1–5 карт, сбалансированные статы и 10 эликсира каждый ход.'
  }
};

function roundElixir(value) {
  return Math.round((Number(value) || 0) * 10) / 10;
}

function formatElixir(value) {
  const rounded = roundElixir(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

// Редкая = 2, Эпическая = 3, Легендарная = 4, Мифическая = 4.5, Секретная = рандом 0..5.5 (шаг 0.5)
function rollSecretElixirCost() {
  const steps = Math.floor(Math.random() * 12);
  return roundElixir(steps * 0.5);
}

function getCardElixirCost(card, options = {}) {
  const { rerollSecret = false } = options;
  const rarityId = card?.rarityId || 'rare';

  if (rarityId === 'rare') return 2;
  if (rarityId === 'epic') return 3;
  if (rarityId === 'legendary') return 4;
  if (rarityId === 'mythic') return 4.5;
  if (rarityId === 'secret') {
    if (!rerollSecret && typeof card.rolledElixirCost === 'number') {
      return roundElixir(card.rolledElixirCost);
    }
    return rollSecretElixirCost();
  }
  return 2;
}

function getElixirDisplayLabel(card) {
  if (card?.rarityId === 'secret') {
    return '0–5.5 (рандом)';
  }
  return formatElixir(getCardElixirCost(card));
}

// Балансировка характеристик карт по редкости
const RARITY_BALANCE_PROFILES = {
  rare: { atk: 20, hp: 78 },
  epic: { atk: 30, hp: 105 },
  legendary: { atk: 42, hp: 138 },
  mythic: { atk: 54, hp: 172 },
  secret: { atk: 68, hp: 210 }
};

function getBalancedCardStats(card) {
  const profile = RARITY_BALANCE_PROFILES[card?.rarityId] || RARITY_BALANCE_PROFILES.rare;
  const rawAtk = Number(card?.atk) || profile.atk;
  const rawHp = Number(card?.hp) || profile.hp;

  // Мягко сводим крайние значения к профилю редкости, сохраняя индивидуальность карты
  const balancedAtk = Math.round(rawAtk * 0.45 + profile.atk * 0.55);
  const balancedHp = Math.round(rawHp * 0.45 + profile.hp * 0.55);

  return {
    atk: Math.max(12, balancedAtk),
    hp: Math.max(50, balancedHp)
  };
}

function isValidEmail(email) {
  return EMAIL_REGEX.test(email);
}

function createDefaultProfile(accountName = null) {
  return {
    email: accountName,
    gold: 500,
    equippedArmor: {
      helmet: null,
      chest: null,
      legs: null,
      boots: null
    },
    selectedDeckUids: ['starter_1'],
    inventory: [
      {
        uid: 'starter_1',
        id: 'sp-r1',
        name: 'Руна Искры',
        cost: 2,
        atk: 20,
        hp: 78,
        value: 45,
        ability: 'Разряд: +10 урона при розыгрыше',
        rarityId: 'rare',
        rarityLabel: 'Редкая',
        caseId: 'case-spark',
        caseName: 'Кейс Искры'
      },
      {
        uid: 'starter_2',
        id: 'ti-r1',
        name: 'Каменный Знак',
        cost: 2,
        atk: 18,
        hp: 95,
        value: 55,
        ability: 'Монолит: даёт +16 щита при розыгрыше',
        rarityId: 'rare',
        rarityLabel: 'Редкая',
        caseId: 'case-titans',
        caseName: 'Кейс Титанов'
      },
      {
        uid: 'starter_3',
        id: 'ab-r1',
        name: 'Тень Глубин',
        cost: 2,
        atk: 21,
        hp: 82,
        value: 50,
        ability: 'Мрак: лечит +10 HP при розыгрыше',
        rarityId: 'rare',
        rarityLabel: 'Редкая',
        caseId: 'case-abyss',
        caseName: 'Кейс Бездны'
      }
    ]
  };
}

function loadUsersMap() {
  try {
    return JSON.parse(localStorage.getItem(USERS_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveUsersMap(usersMap) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usersMap));
}

function getCurrentSessionAccount() {
  return localStorage.getItem(SESSION_STORAGE_KEY) || null;
}

function setCurrentSessionAccount(accountOrNull) {
  if (accountOrNull) {
    localStorage.setItem(SESSION_STORAGE_KEY, accountOrNull);
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

function normalizeSelectedDeckUids(uids, inventory) {
  const combatUids = new Set(
    (Array.isArray(inventory) ? inventory : [])
      .filter((item) => item.itemType !== 'armor')
      .map((item) => item.uid)
  );
  const cleaned = [];
  for (const uid of Array.isArray(uids) ? uids : []) {
    if (combatUids.has(uid) && !cleaned.includes(uid) && cleaned.length < MAX_DECK_SIZE) {
      cleaned.push(uid);
    }
  }
  return cleaned;
}

function loadActiveState() {
  const sessionAccount = getCurrentSessionAccount();
  if (sessionAccount) {
    const usersMap = loadUsersMap();
    const user = usersMap[sessionAccount];
    if (user) {
      const inv = Array.isArray(user.inventory) ? user.inventory : [];
      return {
        email: sessionAccount,
        gold: typeof user.gold === 'number' ? user.gold : 500,
        inventory: inv,
        equippedArmor: user.equippedArmor || { helmet: null, chest: null, legs: null, boots: null },
        selectedDeckUids: normalizeSelectedDeckUids(user.selectedDeckUids, inv)
      };
    }
  }

  try {
    const rawGuest = localStorage.getItem(GUEST_STORAGE_KEY);
    if (rawGuest) {
      const parsed = JSON.parse(rawGuest);
      const inv = Array.isArray(parsed.inventory) ? parsed.inventory : [];
      return {
        email: null,
        gold: typeof parsed.gold === 'number' ? parsed.gold : 500,
        inventory: inv,
        equippedArmor: parsed.equippedArmor || { helmet: null, chest: null, legs: null, boots: null },
        selectedDeckUids: normalizeSelectedDeckUids(parsed.selectedDeckUids, inv)
      };
    }
  } catch {
    // игнорируем ошибку чтения
  }

  return createDefaultProfile(null);
}

let state = loadActiveState();
let activePage = 'cases';
let selectedUpgradeUid = null;
let isUpgrading = false;
let authMode = 'login';

// Состояние фармилки
let isFarming = false;
let farmSpawnInterval = null;
let farmEarnedSession = 0;
let farmHitsSession = 0;

// Состояние ручного боя с NPC
let selectedNpcId = NPC_OPPONENTS[0].id;
let battleSession = null;

function saveState() {
  state.selectedDeckUids = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory);

  if (state.email) {
    const usersMap = loadUsersMap();
    const existing = usersMap[state.email] || {};
    usersMap[state.email] = {
      ...existing,
      email: state.email,
      gold: state.gold,
      inventory: state.inventory,
      equippedArmor: state.equippedArmor,
      selectedDeckUids: state.selectedDeckUids
    };
    saveUsersMap(usersMap);
  } else {
    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify({
        gold: state.gold,
        inventory: state.inventory,
        equippedArmor: state.equippedArmor,
        selectedDeckUids: state.selectedDeckUids
      })
    );
  }
}

function setActivePage(pageName) {
  if (!PAGE_META[pageName]) return;
  activePage = pageName;

  document.querySelectorAll('.nav-tab').forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.page === pageName);
  });

  document.querySelectorAll('.page-view').forEach((view) => {
    const match = view.id === `page-${pageName}`;
    view.classList.toggle('is-active', match);
  });

  const titleEl = document.getElementById('page-title');
  const subEl = document.getElementById('page-subtitle');
  if (titleEl) titleEl.textContent = PAGE_META[pageName].title;
  if (subEl) subEl.textContent = PAGE_META[pageName].subtitle;

  if (pageName !== 'farm' && isFarming) {
    stopFarming();
  }
}

function showBanner(text) {
  const banner = document.getElementById('status-banner');
  if (!banner) return;
  banner.textContent = text;
  banner.style.display = 'block';
  banner.classList.remove('anim-buff-glow');
  void banner.offsetWidth;
  banner.classList.add('anim-buff-glow');
}

function showOutcomeScreen(type, titleText, symbolsText, subtitleText) {
  const overlay = document.getElementById('outcome-overlay');
  const card = document.getElementById('outcome-card');
  const titleEl = document.getElementById('outcome-title');
  const symbolsEl = document.getElementById('outcome-symbols');
  const subEl = document.getElementById('outcome-subtitle');

  if (!overlay || !card || !titleEl) return;

  card.classList.remove('outcome-card--win', 'outcome-card--lose');
  card.classList.add(type === 'win' ? 'outcome-card--win' : 'outcome-card--lose');

  if (symbolsEl) symbolsEl.textContent = symbolsText;
  titleEl.textContent = titleText;
  if (subEl) subEl.textContent = subtitleText;

  overlay.classList.add('is-open');
}

function hideOutcomeScreen() {
  document.getElementById('outcome-overlay')?.classList.remove('is-open');
}

function renderAuthUI() {
  const emailBadge = document.getElementById('auth-user-email');
  const openAuthBtn = document.getElementById('open-auth-btn');
  const logoutBtn = document.getElementById('logout-btn');

  if (state.email) {
    if (emailBadge) emailBadge.textContent = state.email;
    if (openAuthBtn) openAuthBtn.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'inline-block';
  } else {
    if (emailBadge) emailBadge.textContent = 'Гость';
    if (openAuthBtn) openAuthBtn.style.display = 'inline-block';
    if (logoutBtn) logoutBtn.style.display = 'none';
  }
}

function isArmorEquipped(uid) {
  if (!state.equippedArmor) return false;
  return Object.values(state.equippedArmor).includes(uid);
}

function sellCardByUid(uid) {
  if (isUpgrading || (battleSession && battleSession.active)) return;
  const idx = state.inventory.findIndex((c) => c.uid === uid);
  if (idx === -1) return;
  const [card] = state.inventory.splice(idx, 1);

  for (const slotKey of Object.keys(state.equippedArmor || {})) {
    if (state.equippedArmor[slotKey] === uid) {
      state.equippedArmor[slotKey] = null;
    }
  }
  state.selectedDeckUids = (state.selectedDeckUids || []).filter((id) => id !== uid);

  const payout = getSellPrice(card);
  state.gold += payout;
  if (selectedUpgradeUid === uid) selectedUpgradeUid = null;
  saveState();
  renderAll();
  showBanner(`Продано: «${card.name}» за +${payout} золота.`);
}

function renderCardHTML(card, options = {}) {
  const rarity = RARITIES[card.rarityId] || RARITIES.rare;
  const price = getCardPrice(card);
  const sellPrice = getSellPrice(card);
  const isSelected = options.selectedUid && card.uid === options.selectedUid;
  const equippedTag = isArmorEquipped(card.uid) ? ' · НАДЕТО' : '';
  const stats = getBalancedCardStats(card);
  const statsLine =
    card.itemType === 'armor'
      ? `Броня (${ARMOR_SLOTS[card.slot]?.label || 'Слот'})${equippedTag}`
      : `Эликсир: ${getElixirDisplayLabel(card)} · ATK: ${stats.atk} · HP: ${stats.hp}`;

  const actionsHtml = options.hideActions
    ? ''
    : `
      <div class="card-actions">
        <button type="button" class="sell-btn" data-sell-uid="${card.uid}">Продать (+${sellPrice})</button>
        ${
          rarity.upgradeTo
            ? `<button type="button" class="pick-upgrade-btn" data-upgrade-uid="${card.uid}">Апгрейд</button>`
            : ''
        }
      </div>
    `;

  return `
    <div class="owned-card ${isSelected ? 'is-selected' : ''}" style="--rarity-color: ${rarity.color};">
      <div>
        <div class="owned-card__rarity">${rarity.label} · ${card.caseName || ''}</div>
        <div class="owned-card__name">${card.name}</div>
        <div class="owned-card__price">Цена: ${price} золота</div>
        <div class="owned-card__stats">${statsLine}</div>
        <div class="owned-card__ability">${card.ability}</div>
      </div>
      ${actionsHtml}
    </div>
  `;
}

// Колесо апгрейда
function initUpgradeDialTicks() {
  const group = document.getElementById('upgrade-ticks-group');
  if (!group || group.children.length > 0) return;

  const totalTicks = 72;
  const cx = 140;
  const cy = 140;

  for (let i = 0; i < totalTicks; i++) {
    const angleDeg = (i * 360) / totalTicks;
    const isMajor = i % 6 === 0;
    const rOuter = 138;
    const rInner = isMajor ? 124 : 130;
    const rad = ((angleDeg - 90) * Math.PI) / 180;

    const x1 = cx + rInner * Math.cos(rad);
    const y1 = cy + rInner * Math.sin(rad);
    const x2 = cx + rOuter * Math.cos(rad);
    const y2 = cy + rOuter * Math.sin(rad);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1.toFixed(2));
    line.setAttribute('y1', y1.toFixed(2));
    line.setAttribute('x2', x2.toFixed(2));
    line.setAttribute('y2', y2.toFixed(2));
    line.setAttribute('stroke', isMajor ? 'rgba(255,215,120,0.42)' : 'rgba(255,255,255,0.16)');
    line.setAttribute('stroke-width', isMajor ? '2' : '1.2');
    line.setAttribute('stroke-linecap', 'round');
    group.appendChild(line);
  }
}

function getUpgradeTierLabel(chance) {
  if (chance >= 60) return 'Высокий шанс';
  if (chance >= 35) return 'Средний шанс';
  if (chance >= 20) return 'Низкий шанс';
  return 'Экстрим шанс';
}

function setDialVisualChance(chance) {
  const sectorEl = document.getElementById('upgrade-dial-sector');
  const percentEl = document.getElementById('upgrade-dial-percent');
  const tierEl = document.getElementById('upgrade-dial-tier');

  const safeChance = Math.max(0, Math.min(100, Number(chance) || 0));
  const sweepDeg = (safeChance / 100) * 360;
  const startAngle = 180 - sweepDeg / 2;

  if (sectorEl) {
    if (safeChance <= 0) {
      sectorEl.style.background = '#13161e';
    } else {
      sectorEl.style.background = `conic-gradient(from ${startAngle}deg, #c96800 0deg, #ffb72b ${(sweepDeg * 0.5).toFixed(1)}deg, #c96800 ${sweepDeg.toFixed(1)}deg, #13161e ${sweepDeg.toFixed(1)}deg 360deg)`;
    }
  }

  if (percentEl) percentEl.textContent = `${safeChance.toFixed(2)}%`;
  if (tierEl) tierEl.textContent = safeChance > 0 ? getUpgradeTierLabel(safeChance) : 'Выберите предмет';
}

function renderUpgradePanel() {
  initUpgradeDialTicks();

  const sourcePreview = document.getElementById('upgrade-source-preview');
  const targetPreview = document.getElementById('upgrade-target-preview');
  const chanceText = document.getElementById('upgrade-chance-text');
  const costText = document.getElementById('upgrade-cost-text');
  const runBtn = document.getElementById('run-upgrade-btn');
  const candidatesList = document.getElementById('upgrade-candidates-list');

  const upgradeableCards = state.inventory.filter((c) => Boolean(RARITIES[c.rarityId]?.upgradeTo));
  const selectedCard = upgradeableCards.find((c) => c.uid === selectedUpgradeUid) || null;

  if (!selectedCard) {
    if (sourcePreview) sourcePreview.innerHTML = '<div class="upgrade-empty">Выбери предмет ниже</div>';
    if (targetPreview) targetPreview.innerHTML = '<div class="upgrade-empty">Следующая редкость</div>';
    if (chanceText) chanceText.textContent = '—';
    if (costText) costText.textContent = '—';
    setDialVisualChance(0);
    if (runBtn) runBtn.disabled = true;
  } else {
    const curRarity = RARITIES[selectedCard.rarityId];
    const nextRarity = RARITIES[curRarity.upgradeTo];
    const chance = curRarity.upgradeChance;

    if (sourcePreview) sourcePreview.innerHTML = renderCardHTML(selectedCard, { hideActions: true });
    if (targetPreview) {
      targetPreview.innerHTML = `
        <div class="owned-card" style="--rarity-color: ${nextRarity.color};">
          <div class="owned-card__rarity">${nextRarity.label}</div>
          <div class="owned-card__name">Случайный (${nextRarity.label})</div>
          <div class="owned-card__stats">Шанс: ${chance}% · Цена: ${curRarity.upgradeCost} зол.</div>
        </div>
      `;
    }
    setDialVisualChance(chance);
    if (chanceText) chanceText.textContent = `${chance}%`;
    if (costText) costText.textContent = `${curRarity.upgradeCost} золота`;
    if (runBtn) runBtn.disabled = isUpgrading;
  }

  if (candidatesList) {
    if (!upgradeableCards.length) {
      candidatesList.innerHTML =
        '<p class="section-sub">Нет предметов для улучшения (секретные максимальны, либо инвентарь пуст).</p>';
    } else {
      candidatesList.innerHTML = upgradeableCards
        .map((card) => renderCardHTML(card, { selectedUid: card.uid, hideActions: true }))
        .join('');

      candidatesList.querySelectorAll('.owned-card').forEach((el, i) => {
        el.style.cursor = isUpgrading ? 'not-allowed' : 'pointer';
        el.addEventListener('click', () => {
          if (isUpgrading) return;
          selectedUpgradeUid = upgradeableCards[i].uid;
          renderUpgradePanel();
        });
      });
    }
  }
}

function runUpgradeWithWheel() {
  if (isUpgrading) return;
  const idx = state.inventory.findIndex((c) => c.uid === selectedUpgradeUid);
  if (idx === -1) return;

  const sourceCard = state.inventory[idx];
  const curRarity = RARITIES[sourceCard.rarityId];
  if (!curRarity || !curRarity.upgradeTo) return;

  if (state.gold < curRarity.upgradeCost) {
    showBanner(`Недостаточно золота для апгрейда (нужно ${curRarity.upgradeCost}).`);
    return;
  }

  state.gold -= curRarity.upgradeCost;
  state.inventory.splice(idx, 1);
  for (const slotKey of Object.keys(state.equippedArmor || {})) {
    if (state.equippedArmor[slotKey] === sourceCard.uid) {
      state.equippedArmor[slotKey] = null;
    }
  }
  state.selectedDeckUids = (state.selectedDeckUids || []).filter((id) => id !== sourceCard.uid);
  selectedUpgradeUid = null;
  saveState();

  isUpgrading = true;
  const runBtn = document.getElementById('run-upgrade-btn');
  const rotor = document.getElementById('upgrade-needle-rotor');
  const dialEl = document.getElementById('upgrade-dial');
  const statusEl = document.getElementById('upgrade-wheel-status');
  if (dialEl) dialEl.classList.remove('is-outcome-success', 'is-outcome-fail');
  if (runBtn) runBtn.disabled = true;
  if (statusEl) statusEl.textContent = 'Колесо вращается...';

  const chance = curRarity.upgradeChance;
  const sweepDeg = (chance / 100) * 360;
  const startAngle = 180 - sweepDeg / 2;
  const isSuccess = Math.random() * 100 < chance;

  let targetDeg;
  if (isSuccess) {
    const pad = Math.min(8, sweepDeg * 0.12);
    targetDeg = startAngle + pad + Math.random() * Math.max(2, sweepDeg - pad * 2);
  } else {
    const failSpan = 360 - sweepDeg;
    const pad = Math.min(8, failSpan * 0.12);
    targetDeg = startAngle + sweepDeg + pad + Math.random() * Math.max(2, failSpan - pad * 2);
  }

  const normalizedTarget = ((targetDeg % 360) + 360) % 360;
  const totalRotation = 360 * 6 + normalizedTarget;

  const goldEl = document.getElementById('gold-value');
  if (goldEl) goldEl.textContent = state.gold;

  const duration = 3400;
  const startTime = performance.now();

  function stepWheel(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 4);
    const currentDeg = 180 + eased * (totalRotation - 180);

    if (rotor) rotor.style.transform = `rotate(${currentDeg.toFixed(2)}deg)`;

    if (progress < 1) {
      requestAnimationFrame(stepWheel);
    } else {
      if (rotor) rotor.style.transform = `rotate(${normalizedTarget.toFixed(2)}deg)`;

      if (isSuccess) {
        if (dialEl) dialEl.classList.add('is-outcome-success');
        const upgradedCard = getUpgradeTargetCard(sourceCard);
        if (upgradedCard) {
          state.inventory.unshift(upgradedCard);
          saveState();
          if (statusEl) statusEl.textContent = `Успех! Получен [${upgradedCard.rarityLabel}] «${upgradedCard.name}»`;
          showBanner(
            `Успешный апгрейд! Получен [${upgradedCard.rarityLabel}] «${upgradedCard.name}» (цена ${getCardPrice(upgradedCard)} золота).`
          );
        }
      } else {
        if (dialEl) dialEl.classList.add('is-outcome-fail');
        saveState();
        if (statusEl) statusEl.textContent = `Провал! Предмет «${sourceCard.name}» сгорел`;
        showBanner(`Апгрейд не удался (${chance}%): предмет «${sourceCard.name}» сгорел.`);
      }

      isUpgrading = false;
      renderAll();
    }
  }

  requestAnimationFrame(stepWheel);
}

// Фармилка
function renderFarmStats() {
  const totalEl = document.getElementById('farm-earned-total');
  const hitsEl = document.getElementById('farm-hits-count');
  if (totalEl) totalEl.textContent = farmEarnedSession;
  if (hitsEl) hitsEl.textContent = farmHitsSession;
}

function spawnFarmButton() {
  const arena = document.getElementById('farm-arena');
  if (!arena || !isFarming) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'farm-target-btn';
  btn.textContent = '✦ КЛИК';
  arena.appendChild(btn);

  const maxX = Math.max(8, arena.clientWidth - btn.offsetWidth - 12);
  const maxY = Math.max(8, arena.clientHeight - btn.offsetHeight - 12);
  btn.style.left = `${Math.floor(Math.random() * maxX)}px`;
  btn.style.top = `${Math.floor(Math.random() * maxY)}px`;

  let removed = false;
  const removeBtn = () => {
    if (removed) return;
    removed = true;
    btn.remove();
  };

  const expireTimer = setTimeout(removeBtn, 1000);

  btn.addEventListener('click', () => {
    if (removed) return;
    clearTimeout(expireTimer);
    removeBtn();

    const reward = Math.floor(Math.random() * 9) + 2;
    state.gold += reward;
    farmEarnedSession += reward;
    farmHitsSession += 1;
    saveState();

    const goldEl = document.getElementById('gold-value');
    if (goldEl) {
      goldEl.textContent = state.gold;
      goldEl.classList.remove('anim-buff-glow');
      void goldEl.offsetWidth;
      goldEl.classList.add('anim-buff-glow');
    }
    renderFarmStats();
  });
}

function startFarming() {
  if (isFarming) return;
  isFarming = true;
  const toggleBtn = document.getElementById('toggle-farm-btn');
  if (toggleBtn) toggleBtn.textContent = 'Стоп фарм';
  spawnFarmButton();
  farmSpawnInterval = setInterval(spawnFarmButton, 1000);
}

function stopFarming() {
  isFarming = false;
  clearInterval(farmSpawnInterval);
  farmSpawnInterval = null;
  const toggleBtn = document.getElementById('toggle-farm-btn');
  if (toggleBtn) toggleBtn.textContent = 'Старт фарма';
  const arena = document.getElementById('farm-arena');
  if (arena) arena.innerHTML = '';
}

// Экипировка брони и расчёт пассивных баффов
function getEquippedArmorItems() {
  const result = {};
  for (const slotKey of Object.keys(ARMOR_SLOTS)) {
    const uid = state.equippedArmor?.[slotKey];
    result[slotKey] = uid ? state.inventory.find((item) => item.uid === uid) || null : null;
  }
  return result;
}

function computeArmorBonuses() {
  const equipped = getEquippedArmorItems();
  const totals = {
    bonusHp: 0,
    defensePct: 0,
    shieldStart: 0,
    parryChance: 0,
    lifestealPct: 0
  };

  for (const item of Object.values(equipped)) {
    if (!item || !item.passives) continue;
    totals.bonusHp += item.passives.bonusHp || 0;
    totals.defensePct += item.passives.defensePct || 0;
    totals.shieldStart += item.passives.shieldStart || 0;
    totals.parryChance += item.passives.parryChance || 0;
    totals.lifestealPct += item.passives.lifestealPct || 0;
  }

  totals.defensePct = Math.min(65, totals.defensePct);
  totals.parryChance = Math.min(60, totals.parryChance);
  totals.lifestealPct = Math.min(60, totals.lifestealPct);
  return totals;
}

function openArmorPickerModal(slotKey) {
  if (battleSession && battleSession.active) return;
  const slotMeta = ARMOR_SLOTS[slotKey];
  if (!slotMeta) return;

  const modal = document.getElementById('armor-picker-modal');
  const titleEl = document.getElementById('armor-picker-title');
  const listEl = document.getElementById('armor-picker-options');
  if (!modal || !listEl) return;

  if (titleEl) titleEl.textContent = `Экипировка: ${slotMeta.label} (${slotMeta.icon})`;

  const matchingArmor = state.inventory.filter(
    (item) => item.itemType === 'armor' && item.slot === slotKey
  );
  const currentlyEquippedUid = state.equippedArmor?.[slotKey] || null;

  let html = `
    <div class="armor-option-row">
      <div>
        <strong>Снять предмет</strong>
        <div class="section-sub">Оставить слот «${slotMeta.label}» пустым</div>
      </div>
      <button type="button" class="secondary-btn" id="unequip-slot-btn">Снять</button>
    </div>
  `;

  if (!matchingArmor.length) {
    html += `<p class="section-sub">У тебя нет предмета типа «${slotMeta.label}». Выбей его в «Кейс Брони».</p>`;
  } else {
    html += matchingArmor
      .map((item) => {
        const isCurr = item.uid === currentlyEquippedUid;
        return `
          <div class="armor-option-row">
            <div>
              <strong>[${item.rarityLabel}] ${item.name}</strong>
              <div class="armor-slot-bonus">${item.ability}</div>
            </div>
            <button type="button" class="case-open-btn" data-equip-uid="${item.uid}">
              ${isCurr ? 'Надето' : 'Надеть'}
            </button>
          </div>
        `;
      })
      .join('');
  }

  listEl.innerHTML = html;

  document.getElementById('unequip-slot-btn')?.addEventListener('click', () => {
    state.equippedArmor[slotKey] = null;
    saveState();
    modal.classList.remove('is-open');
    renderBattleSection();
  });

  listEl.querySelectorAll('[data-equip-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.equippedArmor[slotKey] = btn.dataset.equipUid;
      saveState();
      modal.classList.remove('is-open');
      renderBattleSection();
    });
  });

  modal.classList.add('is-open');
}

function renderArmorLoadout() {
  const gridEl = document.getElementById('armor-loadout-grid');
  const summaryEl = document.getElementById('armor-buffs-summary');
  if (!gridEl) return;

  const equipped = getEquippedArmorItems();
  const locked = Boolean(battleSession && battleSession.active);

  gridEl.innerHTML = Object.values(ARMOR_SLOTS)
    .map((slot) => {
      const item = equipped[slot.id];
      return `
        <div class="armor-slot-card">
          <div>
            <div class="armor-slot-head">${slot.icon} ${slot.label}</div>
            <div class="armor-slot-item">${item ? `[${item.rarityLabel}] ${item.name}` : 'Не надето'}</div>
            <div class="armor-slot-bonus">${item ? item.ability : 'Нажми «Выбрать» для экипировки'}</div>
          </div>
          <button type="button" class="secondary-btn" data-pick-armor-slot="${slot.id}" ${locked ? 'disabled' : ''}>
            Выбрать
          </button>
        </div>
      `;
    })
    .join('');

  gridEl.querySelectorAll('[data-pick-armor-slot]').forEach((btn) => {
    btn.addEventListener('click', () => openArmorPickerModal(btn.dataset.pickArmorSlot));
  });

  if (summaryEl) {
    const b = computeArmorBonuses();
    summaryEl.textContent = `Активные пассивки брони: +${b.bonusHp} HP · Защита -${b.defensePct}% урона · Стартовый щит +${b.shieldStart} · Парирование ${b.parryChance}% · Вампиризм ${b.lifestealPct}%`;
  }
}

// Выбор колоды от 1 до 5 карт перед боем
function getCombatCardsPool() {
  const cards = state.inventory.filter((c) => c.itemType !== 'armor');
  if (cards.length) return cards;
  return createDefaultProfile().inventory;
}

function toggleCardInDeck(uid) {
  if (battleSession && battleSession.active) return;

  const current = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory);
  const idx = current.indexOf(uid);

  if (idx !== -1) {
    if (current.length <= MIN_DECK_SIZE) {
      showBanner(`В колоде должна оставаться минимум ${MIN_DECK_SIZE} карта.`);
      return;
    }
    current.splice(idx, 1);
  } else {
    if (current.length >= MAX_DECK_SIZE) {
      showBanner(`В колоду можно выбрать максимум ${MAX_DECK_SIZE} карт.`);
      return;
    }
    current.push(uid);
  }

  state.selectedDeckUids = current;
  saveState();
  renderDeckSelector();
  renderBattleArenaAndHand();
}

function renderDeckSelector() {
  const listEl = document.getElementById('deck-builder-list');
  const countEl = document.getElementById('deck-selected-count');
  if (!listEl) return;

  const pool = state.inventory.filter((c) => c.itemType !== 'armor');
  const selected = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory);
  const locked = Boolean(battleSession && battleSession.active);

  if (countEl) {
    countEl.textContent = `Выбрано: ${selected.length} / ${MAX_DECK_SIZE} (мин. ${MIN_DECK_SIZE})`;
  }

  if (!pool.length) {
    listEl.innerHTML = '<p class="section-sub">У тебя нет боевых карт в инвентаре. Открой кейс карт.</p>';
    return;
  }

  listEl.innerHTML = pool
    .map((card) => {
      const rarity = RARITIES[card.rarityId] || RARITIES.rare;
      const deckPos = selected.indexOf(card.uid);
      const inDeck = deckPos !== -1;
      const atMax = !inDeck && selected.length >= MAX_DECK_SIZE;
      const stats = getBalancedCardStats(card);

      return `
        <div
          class="deck-pick-card ${inDeck ? 'is-in-deck' : ''} ${locked || atMax ? 'is-disabled' : ''}"
          style="--rarity-color: ${rarity.color};"
          data-deck-uid="${card.uid}"
        >
          <div>
            <div class="hand-card-top">
              <span class="owned-card__rarity">${rarity.label}</span>
              <span class="elixir-pill">✦ ${getElixirDisplayLabel(card)}</span>
            </div>
            <div class="owned-card__name">${card.name}</div>
            <div class="owned-card__stats">ATK: ${stats.atk} · HP: ${stats.hp}</div>
            <div class="owned-card__ability">${card.ability}</div>
          </div>
          <button type="button" class="${inDeck ? 'case-open-btn' : 'secondary-btn'}" ${locked || atMax ? 'disabled' : ''}>
            ${inDeck ? `В колоде (#${deckPos + 1}) · Убрать` : 'Добавить в колоду'}
          </button>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-deck-uid]').forEach((cardEl) => {
    cardEl.addEventListener('click', () => {
      if (locked) return;
      toggleCardInDeck(cardEl.dataset.deckUid);
    });
  });
}

// Бой с NPC: всегда 10 эликсира на каждом ходу, обновление карт даже если выбросил все
function getSelectedNpc() {
  return NPC_OPPONENTS.find((n) => n.id === selectedNpcId) || NPC_OPPONENTS[0];
}

function triggerCardAnim(elId, animClass) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove('anim-player-lunge', 'anim-npc-lunge', 'anim-hit-shake', 'anim-buff-glow');
  void el.offsetWidth;
  el.classList.add(animClass);
  setTimeout(() => el.classList.remove(animClass), 540);
}

function appendBattleLog(text) {
  const logEl = document.getElementById('battle-log');
  if (!logEl) return;
  const line = document.createElement('div');
  line.className = 'battle-log-line';
  line.textContent = text;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function clearBattleLog() {
  const logEl = document.getElementById('battle-log');
  if (logEl) logEl.innerHTML = '';
}

function instantiateBattleCardsFromSelection() {
  const allCombat = getCombatCardsPool();
  const chosenUids = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory);

  let chosenCards = chosenUids
    .map((uid) => allCombat.find((c) => c.uid === uid))
    .filter(Boolean);

  if (!chosenCards.length) {
    chosenCards = [allCombat[0]];
  }

  chosenCards = chosenCards.slice(0, MAX_DECK_SIZE);

  return chosenCards.map((base, idx) => {
    const rolledCost = getCardElixirCost(base, { rerollSecret: true });
    const stats = getBalancedCardStats(base);
    return {
      ...base,
      battleInstanceId: `bcard_${idx}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cost: rolledCost,
      atk: stats.atk,
      hp: stats.hp
    };
  });
}

function refillHandForPlayerTurn(session) {
  if (!session) return;

  while (session.deck.length < MAX_DECK_SIZE) {
    const extraBatch = instantiateBattleCardsFromSelection();
    session.deck.push(...extraBatch);
  }

  const targetHandSize = Math.min(MAX_DECK_SIZE, Math.max(1, session.baseDeckSize || MAX_DECK_SIZE));
  while (session.hand.length < targetHandSize && session.deck.length > 0) {
    session.hand.push(session.deck.shift());
  }
}

function renderBattleArenaAndHand() {
  const npc = getSelectedNpc();
  const startBtn = document.getElementById('start-battle-btn');
  const endTurnBtn = document.getElementById('end-turn-btn');
  const summaryEl = document.getElementById('battle-selected-summary');
  const handList = document.getElementById('battle-hand-list');

  const pName = document.getElementById('player-fighter-name');
  const pSub = document.getElementById('player-fighter-ability');
  const pBar = document.getElementById('player-hp-bar');
  const pHpText = document.getElementById('player-hp-text');
  const pShieldText = document.getElementById('player-shield-text');
  const pElixirText = document.getElementById('player-elixir-text');

  const nRole = document.getElementById('npc-role-tag');
  const nName = document.getElementById('npc-fighter-name');
  const nSub = document.getElementById('npc-fighter-ability');
  const nBar = document.getElementById('npc-hp-bar');
  const nHpText = document.getElementById('npc-hp-text');
  const nShieldText = document.getElementById('npc-shield-text');
  const nAtkText = document.getElementById('npc-atk-text');

  const deckCount = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length;

  if (!battleSession) {
    const bonuses = computeArmorBonuses();
    const previewMaxHp = 150 + bonuses.bonusHp;
    const npcMaxHp = npc.deck.reduce((s, c) => s + c.hp, 0);
    const leadNpc = npc.deck[0];

    if (pName) pName.textContent = 'Герой Арены';
    if (pSub) pSub.textContent = `Бой не начат · Колода: ${deckCount}/${MAX_DECK_SIZE} · +${bonuses.bonusHp} HP`;
    if (pBar) pBar.style.width = '100%';
    if (pHpText) pHpText.textContent = `HP: ${previewMaxHp} / ${previewMaxHp}`;
    if (pShieldText) pShieldText.textContent = `Щит: ${bonuses.shieldStart}`;
    if (pElixirText) pElixirText.textContent = `Эликсир: ${MAX_ELIXIR}/${MAX_ELIXIR}`;

    if (nRole) nRole.textContent = `${npc.tierLabel.toUpperCase()} · КАРТА: ${leadNpc.name.toUpperCase()}`;
    if (nName) nName.textContent = npc.name;
    if (nSub) nSub.textContent = leadNpc.abilityText;
    if (nBar) nBar.style.width = '100%';
    if (nHpText) nHpText.textContent = `HP: ${npcMaxHp} / ${npcMaxHp}`;
    if (nShieldText) nShieldText.textContent = 'Щит: 0';
    if (nAtkText) nAtkText.textContent = `ATK: ${leadNpc.atk}`;

    if (summaryEl) {
      summaryEl.textContent = `Колода: ${deckCount} карт · Противник: ${npc.tierLabel} «${npc.name}» · Награда: +${npc.reward} золота`;
    }
    if (startBtn) startBtn.disabled = deckCount < MIN_DECK_SIZE;
    if (endTurnBtn) endTurnBtn.disabled = true;
    if (handList) {
      handList.innerHTML = '<p class="section-sub">Выбери от 1 до 5 карт в колоду и нажми «Начать бой».</p>';
    }
    return;
  }

  const { player, npcState, turn, phase, hand } = battleSession;
  const curElixir = roundElixir(player.elixir);

  if (pName) pName.textContent = 'Герой Арены';
  if (pSub) {
    const phaseLabel = !battleSession.active ? 'Бой завершён' : phase === 'player' ? 'Ваш ход' : 'Ход NPC';
    pSub.textContent = `Ход ${turn} · ${phaseLabel} · Защита ${player.defensePct}% · Парир. ${player.parryChance}% · Вамп. ${player.lifestealPct}%`;
  }
  if (pBar) pBar.style.width = `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}%`;
  if (pHpText) pHpText.textContent = `HP: ${Math.max(0, Math.round(player.hp))} / ${player.maxHp}`;
  if (pShieldText) pShieldText.textContent = `Щит: ${Math.round(player.shield)}`;
  if (pElixirText) pElixirText.textContent = `Эликсир: ${formatElixir(curElixir)}/${MAX_ELIXIR}`;

  if (nRole) nRole.textContent = `${npcState.tierLabel.toUpperCase()} · КАРТА: ${npcState.cardName.toUpperCase()}`;
  if (nName) nName.textContent = npcState.npcName;
  if (nSub) nSub.textContent = npcState.abilityText;
  if (nBar) nBar.style.width = `${Math.max(0, Math.min(100, (npcState.hp / npcState.maxHp) * 100))}%`;
  if (nHpText) nHpText.textContent = `HP: ${Math.max(0, Math.round(npcState.hp))} / ${npcState.maxHp}`;
  if (nShieldText) nShieldText.textContent = `Щит: ${Math.round(npcState.shield)}`;
  if (nAtkText) nAtkText.textContent = `ATK: ${Math.round(npcState.atk)}`;

  if (summaryEl) {
    summaryEl.textContent = `Ход ${turn} · Эликсир: ${formatElixir(curElixir)}/${MAX_ELIXIR} · Награда за победу: +${npc.reward} золота`;
  }

  const canAct = battleSession.active && phase === 'player';
  if (startBtn) startBtn.disabled = battleSession.active || deckCount < MIN_DECK_SIZE;
  if (endTurnBtn) endTurnBtn.disabled = !canAct;

  if (handList) {
    if (!hand.length) {
      handList.innerHTML = '<p class="section-sub">Карты разыграны. Нажми «Завершить ход», чтобы получить новые карты на следующем ходу.</p>';
    } else {
      handList.innerHTML = hand
        .map((card) => {
          const rarity = RARITIES[card.rarityId] || RARITIES.rare;
          const cardCost = roundElixir(card.cost);
          const enoughElixir = canAct && curElixir >= cardCost;
          return `
            <div class="hand-card" style="--rarity-color: ${rarity.color};">
              <div>
                <div class="hand-card-top">
                  <span class="owned-card__rarity">${rarity.label}</span>
                  <span class="elixir-pill">✦ ${formatElixir(cardCost)}</span>
                </div>
                <div class="owned-card__name">${card.name}</div>
                <div class="owned-card__stats">ATK: ${card.atk} · HP: ${card.hp}</div>
                <div class="owned-card__ability">${card.ability}</div>
              </div>
              <button type="button" class="case-open-btn" data-play-card="${card.battleInstanceId}" ${enoughElixir ? '' : 'disabled'}>
                Разыграть (${formatElixir(cardCost)} эл.)
              </button>
            </div>
          `;
        })
        .join('');

      handList.querySelectorAll('[data-play-card]').forEach((btn) => {
        btn.addEventListener('click', () => playCardFromHand(btn.dataset.playCard));
      });
    }
  }
}

function applyDamageToPlayer(player, rawDamage, attackerLabel) {
  if (player.parryChance > 0 && Math.random() * 100 < player.parryChance) {
    triggerCardAnim('player-combatant-card', 'anim-buff-glow');
    appendBattleLog(`Парирование! Вы отразили атаку ${attackerLabel} (0 урона).`);
    return 0;
  }

  const reduced = rawDamage * (1 - player.defensePct / 100);
  let dmg = Math.max(1, Math.round(reduced));
  let absorbed = 0;
  if (player.shield > 0) {
    absorbed = Math.min(player.shield, dmg);
    player.shield -= absorbed;
    dmg -= absorbed;
  }
  player.hp = Math.max(0, player.hp - dmg);
  triggerCardAnim('player-combatant-card', 'anim-hit-shake');
  appendBattleLog(
    `${attackerLabel} наносит ${dmg} урона по HP (защита брони: ${player.defensePct}%, щит поглотил ${absorbed}).`
  );
  return dmg;
}

function applyDamageToNpc(npcState, rawDamage, attackerLabel) {
  let dmg = Math.max(1, Math.round(rawDamage));
  let absorbed = 0;
  if (npcState.shield > 0) {
    absorbed = Math.min(npcState.shield, dmg);
    npcState.shield -= absorbed;
    dmg -= absorbed;
  }
  npcState.hp = Math.max(0, npcState.hp - dmg);
  triggerCardAnim('npc-combatant-card', 'anim-hit-shake');
  appendBattleLog(`${attackerLabel} бьёт «${npcState.npcName}» на ${dmg} урона по HP (щит врага поглотил ${absorbed}).`);
  return dmg;
}

function checkBattleOutcome() {
  if (!battleSession || !battleSession.active) return false;
  const { player, npcState, reward } = battleSession;

  if (npcState.hp <= 0) {
    battleSession.active = false;
    state.gold += reward;
    saveState();
    triggerCardAnim('player-combatant-card', 'anim-buff-glow');
    appendBattleLog(`Победа! Вы победили «${npcState.npcName}» и получили +${reward} золота!`);
    showBanner(`Победа над ${npcState.tierLabel} «${npcState.npcName}»! Награда: +${reward} золота.`);
    renderAll();
    showOutcomeScreen(
      'win',
      'WINNER',
      '✦ ❖ ★ ◈ ✦',
      `Противник «${npcState.npcName}» повержен! Награда: +${reward} золота.`
    );
    return true;
  }

  if (player.hp <= 0) {
    battleSession.active = false;
    triggerCardAnim('npc-combatant-card', 'anim-buff-glow');
    appendBattleLog(`Поражение! «${npcState.npcName}» победил вас.`);
    showBanner(`Поражение в бою против «${npcState.npcName}». Попробуйте улучшить карты или надеть другую броню.`);
    renderAll();
    showOutcomeScreen(
      'lose',
      'LOSER',
      '⬡ ✕ ◈ ✕ ⬡',
      `«${npcState.npcName}» одержал верх. Собери другую колоду или улучши экипировку и попробуй снова!`
    );
    return true;
  }

  return false;
}

function extractBonusDamageFromAbility(abilText) {
  let total = 0;
  const matches = abilText.matchAll(/\+(\d+)\s*урон/g);
  for (const m of matches) {
    total += Number(m[1]) || 0;
  }
  return Math.min(80, total);
}

function playCardFromHand(battleInstanceId) {
  if (!battleSession || !battleSession.active || battleSession.phase !== 'player') return;
  const idx = battleSession.hand.findIndex((c) => c.battleInstanceId === battleInstanceId);
  if (idx === -1) return;

  const card = battleSession.hand[idx];
  const { player, npcState } = battleSession;
  const cardCost = roundElixir(card.cost);
  const curElixir = roundElixir(player.elixir);

  if (curElixir < cardCost) {
    appendBattleLog(
      `Недостаточно эликсира для карты «${card.name}» (нужно ${formatElixir(cardCost)}, есть ${formatElixir(curElixir)}).`
    );
    return;
  }

  player.elixir = roundElixir(curElixir - cardCost);
  battleSession.hand.splice(idx, 1);

  triggerCardAnim('player-combatant-card', 'anim-player-lunge');
  appendBattleLog(
    `Вы разыграли карту «${card.name}» (стоимость ${formatElixir(cardCost)} эликсира, ATK ${card.atk}).`
  );

  const abil = (card.ability || '').toLowerCase();
  const extraDmg = extractBonusDamageFromAbility(abil);

  const dealtHpDmg = applyDamageToNpc(npcState, card.atk + extraDmg, `Карта «${card.name}»`);

  if (abil.includes('щит')) {
    const shieldMatch = abil.match(/\+(\d+)\s*щит/);
    const shieldGain = shieldMatch ? Math.min(90, Number(shieldMatch[1])) : 14;
    player.shield += shieldGain;
    triggerCardAnim('player-combatant-card', 'anim-buff-glow');
    appendBattleLog(`Получено +${shieldGain} щита от карты «${card.name}».`);
  }

  const healMatch = abil.match(/лечит\s*\+?(\d+)\s*hp/);
  let healGain = healMatch ? Math.min(80, Number(healMatch[1])) : 0;
  const extraHealMatch = abil.match(/\+(\d+)\s*hp/);
  if (extraHealMatch && !healMatch) {
    healGain += Math.min(80, Number(extraHealMatch[1]));
  }

  if (player.lifestealPct > 0 && dealtHpDmg > 0) {
    healGain += Math.max(1, Math.round((dealtHpDmg * player.lifestealPct) / 100));
  }

  if (healGain > 0) {
    const beforeHp = player.hp;
    player.hp = Math.min(player.maxHp, player.hp + healGain);
    const actualHeal = Math.round(player.hp - beforeHp);
    if (actualHeal > 0) {
      triggerCardAnim('player-combatant-card', 'anim-buff-glow');
      appendBattleLog(`Восстановлено +${actualHeal} HP.`);
    }
  }

  const elixirMatch = abil.match(/\+(\d+(?:\.\d+)?)\s*эликсир/);
  if (elixirMatch) {
    const gainedElixir = roundElixir(elixirMatch[1]);
    const beforeEl = roundElixir(player.elixir);
    player.elixir = Math.min(MAX_ELIXIR, roundElixir(player.elixir + gainedElixir));
    appendBattleLog(
      `Эликсир: +${formatElixir(player.elixir - beforeEl)} (текущий ${formatElixir(player.elixir)}/${MAX_ELIXIR}).`
    );
  }

  if (npcState.hp > 0 && npcState.hp < npcState.maxHp * 0.5 && npcState.deck.length > 1 && npcState.cardIndex === 0) {
    npcState.cardIndex = 1;
    const nextCard = npcState.deck[1];
    npcState.cardName = nextCard.name;
    npcState.abilityText = nextCard.abilityText;
    npcState.atk = nextCard.atk;
    triggerCardAnim('npc-combatant-card', 'anim-buff-glow');
    appendBattleLog(`${npcState.npcName} переключается на карту «${nextCard.name}» (ATK ${nextCard.atk})!`);
  }

  if (!checkBattleOutcome()) {
    renderBattleArenaAndHand();
  }
}

function executeNpcTurn() {
  if (!battleSession || !battleSession.active) return;
  battleSession.phase = 'npc';
  renderBattleArenaAndHand();

  setTimeout(() => {
    if (!battleSession || !battleSession.active) return;
    const { player, npcState, turn } = battleSession;
    const activeCard = npcState.deck[npcState.cardIndex] || npcState.deck[0];

    triggerCardAnim('npc-combatant-card', 'anim-npc-lunge');
    appendBattleLog(`— Ход ${turn}: ${npcState.npcName} разыгрывает карту «${activeCard.name}» —`);

    let npcDmg = activeCard.atk;
    if (activeCard.abilityType === 'shield') {
      npcState.shield += activeCard.shieldAmount;
      appendBattleLog(`${npcState.npcName} получил +${activeCard.shieldAmount} щита.`);
    } else if (activeCard.abilityType === 'heal') {
      const healed = Math.min(npcState.maxHp - npcState.hp, activeCard.healAmount);
      npcState.hp += healed;
      appendBattleLog(`${npcState.npcName} восстановил +${healed} HP.`);
    } else if (activeCard.abilityType === 'bonus_hit') {
      npcDmg += activeCard.bonusDmg;
    }

    const dealtToPlayer = applyDamageToPlayer(player, npcDmg, `${npcState.npcName} (${activeCard.name})`);

    if (activeCard.abilityType === 'vampirism' && dealtToPlayer > 0) {
      const vamp = Math.max(1, Math.round(dealtToPlayer * activeCard.lifesteal));
      npcState.hp = Math.min(npcState.maxHp, npcState.hp + vamp);
      appendBattleLog(`${npcState.npcName} вытянул +${vamp} HP вампиризмом.`);
    }

    if (checkBattleOutcome()) return;

    battleSession.turn += 1;
    battleSession.phase = 'player';
    player.elixir = MAX_ELIXIR;

    refillHandForPlayerTurn(battleSession);

    appendBattleLog(
      `Ход ${battleSession.turn}: эликсир восстановлен до ${MAX_ELIXIR}/${MAX_ELIXIR}, карты в руке обновлены (${battleSession.hand.length} шт.).`
    );

    renderBattleArenaAndHand();
  }, 620);
}

function startManualBattle() {
  if (battleSession && battleSession.active) return;

  const chosenCount = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length;
  if (chosenCount < MIN_DECK_SIZE) {
    showBanner(`Выберите минимум ${MIN_DECK_SIZE} карту в колоду перед началом боя.`);
    return;
  }

  const npc = getSelectedNpc();
  const bonuses = computeArmorBonuses();
  const maxHp = 150 + bonuses.bonusHp;

  const initialCards = instantiateBattleCardsFromSelection();
  const npcTotalHp = npc.deck.reduce((sum, c) => sum + c.hp, 0);

  battleSession = {
    active: true,
    turn: 1,
    phase: 'player',
    reward: npc.reward,
    baseDeckSize: initialCards.length,
    deck: [...initialCards],
    hand: [],
    player: {
      hp: maxHp,
      maxHp,
      shield: bonuses.shieldStart,
      elixir: MAX_ELIXIR,
      defensePct: bonuses.defensePct,
      parryChance: bonuses.parryChance,
      lifestealPct: bonuses.lifestealPct
    },
    npcState: {
      tierLabel: npc.tierLabel,
      npcName: npc.name,
      deck: npc.deck.map((d) => ({ ...d })),
      cardIndex: 0,
      cardName: npc.deck[0].name,
      abilityText: npc.deck[0].abilityText,
      atk: npc.deck[0].atk,
      hp: npcTotalHp,
      maxHp: npcTotalHp,
      shield: 0
    }
  };

  refillHandForPlayerTurn(battleSession);

  clearBattleLog();
  appendBattleLog(
    `Бой начался против ${npc.tierLabel} «${npc.name}»! Награда: +${npc.reward} золота · Эликсир: ${MAX_ELIXIR}/${MAX_ELIXIR} · HP: ${maxHp}.`
  );
  triggerCardAnim('player-combatant-card', 'anim-buff-glow');
  triggerCardAnim('npc-combatant-card', 'anim-buff-glow');
  renderDeckSelector();
  renderArmorLoadout();
  renderBattleArenaAndHand();
}

function resetManualBattle() {
  battleSession = null;
  hideOutcomeScreen();
  clearBattleLog();
  appendBattleLog('Бой сброшен. Выберите от 1 до 5 карт в колоду, NPC и броню, затем нажмите «Начать бой».');
  renderDeckSelector();
  renderArmorLoadout();
  renderBattleArenaAndHand();
}

function renderBattleSection() {
  const npcGrid = document.getElementById('npc-tier-grid');
  const locked = Boolean(battleSession && battleSession.active);

  if (npcGrid) {
    npcGrid.innerHTML = NPC_OPPONENTS.map((npc) => {
      const leadCard = npc.deck[0];
      const totalHp = npc.deck.reduce((sum, c) => sum + c.hp, 0);
      const isSelected = npc.id === selectedNpcId;
      return `
        <div class="npc-card ${isSelected ? 'is-selected' : ''}" data-npc-id="${npc.id}">
          <div>
            <div class="npc-tier-badge">${npc.tierLabel}</div>
            <div class="npc-name">${npc.name}</div>
            <div class="npc-meta">Карт в колоде: ${npc.deck.length} · HP: ${totalHp} · Баз. ATK: ${leadCard.atk}</div>
            <div class="npc-meta" style="margin-top:4px;">Способность: ${leadCard.abilityText}</div>
          </div>
          <div class="npc-reward">Награда за победу: +${npc.reward} золота</div>
        </div>
      `;
    }).join('');

    npcGrid.querySelectorAll('.npc-card').forEach((cardEl) => {
      cardEl.addEventListener('click', () => {
        if (locked) return;
        selectedNpcId = cardEl.dataset.npcId;
        renderBattleSection();
      });
    });
  }

  renderDeckSelector();
  renderArmorLoadout();
  renderBattleArenaAndHand();
}

function renderAll() {
  renderAuthUI();

  const goldEl = document.getElementById('gold-value');
  if (goldEl) goldEl.textContent = state.gold;

  const countEl = document.getElementById('inventory-count');
  const listEl = document.getElementById('inventory-list');
  if (countEl) countEl.textContent = state.inventory.length;

  if (listEl) {
    if (state.inventory.length === 0) {
      listEl.innerHTML = '<p class="section-sub">Инвентарь пуст. Открой кейс на вкладке «Кейсы».</p>';
    } else {
      listEl.innerHTML = state.inventory.map((card) => renderCardHTML(card)).join('');

      listEl.querySelectorAll('[data-sell-uid]').forEach((btn) => {
        btn.addEventListener('click', () => sellCardByUid(btn.dataset.sellUid));
      });

      listEl.querySelectorAll('[data-upgrade-uid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedUpgradeUid = btn.dataset.upgradeUid;
          setActivePage('upgrade');
          renderUpgradePanel();
        });
      });
    }
  }

  renderUpgradePanel();
  renderFarmStats();
  renderBattleSection();
}

document.querySelectorAll('.nav-tab[data-page]').forEach((tab) => {
  tab.addEventListener('click', () => {
    if (isUpgrading || (battleSession && battleSession.active)) return;
    setActivePage(tab.dataset.page);
  });
});

document.getElementById('toggle-farm-btn')?.addEventListener('click', () => {
  if (isFarming) stopFarming();
  else startFarming();
});

document.getElementById('start-battle-btn')?.addEventListener('click', startManualBattle);
document.getElementById('end-turn-btn')?.addEventListener('click', executeNpcTurn);
document.getElementById('reset-battle-btn')?.addEventListener('click', resetManualBattle);
document.getElementById('close-outcome-btn')?.addEventListener('click', hideOutcomeScreen);
document.getElementById('close-armor-picker-btn')?.addEventListener('click', () => {
  document.getElementById('armor-picker-modal')?.classList.remove('is-open');
});

// Регистрация и вход по почте с проверкой формата e-mail
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authErrorText = document.getElementById('auth-error-text');

function setAuthMode(mode) {
  authMode = mode;
  const isLogin = mode === 'login';
  document.getElementById('mode-login-btn')?.classList.toggle('is-active', isLogin);
  document.getElementById('mode-register-btn')?.classList.toggle('is-active', !isLogin);
  const titleEl = document.getElementById('auth-modal-title');
  const submitBtn = document.getElementById('auth-submit-btn');
  if (titleEl) titleEl.textContent = isLogin ? 'Вход по почте' : 'Регистрация по почте';
  if (submitBtn) submitBtn.textContent = isLogin ? 'Войти' : 'Создать аккаунт';
  if (authErrorText) authErrorText.textContent = '';
}

document.getElementById('open-auth-btn')?.addEventListener('click', () => {
  setAuthMode('login');
  authModal?.classList.add('is-open');
});

document.getElementById('close-auth-btn')?.addEventListener('click', () => {
  authModal?.classList.remove('is-open');
});

document.getElementById('mode-login-btn')?.addEventListener('click', () => setAuthMode('login'));
document.getElementById('mode-register-btn')?.addEventListener('click', () => setAuthMode('register'));

authForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const emailInput = document.getElementById('auth-email-input');
  const passwordInput = document.getElementById('auth-password-input');
  const email = (emailInput?.value || '').trim().toLowerCase();
  const password = (passwordInput?.value || '').trim();

  if (!isValidEmail(email)) {
    if (authErrorText) authErrorText.textContent = 'Введите корректный адрес электронной почты (например, name@mail.ru).';
    return;
  }

  if (password.length < 4) {
    if (authErrorText) authErrorText.textContent = 'Пароль должен содержать минимум 4 символа.';
    return;
  }

  const usersMap = loadUsersMap();
  const existingUser = usersMap[email];

  if (authMode === 'register') {
    if (existingUser) {
      if (authErrorText) authErrorText.textContent = 'Аккаунт с такой почтой уже зарегистрирован.';
      return;
    }
    const fresh = createDefaultProfile(email);
    usersMap[email] = {
      ...fresh,
      password
    };
    saveUsersMap(usersMap);
    setCurrentSessionAccount(email);
    state = loadActiveState();
    selectedUpgradeUid = null;
    battleSession = null;
    authModal?.classList.remove('is-open');
    renderAll();
    showBanner(`Аккаунт ${email} зарегистрирован! Выдано 500 золота.`);
  } else {
    if (!existingUser || existingUser.password !== password) {
      if (authErrorText) authErrorText.textContent = 'Неверная почта или пароль.';
      return;
    }
    setCurrentSessionAccount(email);
    state = loadActiveState();
    selectedUpgradeUid = null;
    battleSession = null;
    authModal?.classList.remove('is-open');
    renderAll();
    showBanner(`Вход выполнен: ${email}.`);
  }
});

document.getElementById('logout-btn')?.addEventListener('click', () => {
  if (isUpgrading || (battleSession && battleSession.active)) return;
  saveState();
  setCurrentSessionAccount(null);
  state = loadActiveState();
  selectedUpgradeUid = null;
  battleSession = null;
  renderAll();
  showBanner('Вы вышли из аккаунта.');
});

document.getElementById('run-upgrade-btn')?.addEventListener('click', runUpgradeWithWheel);

if (typeof CaseSpinnerController !== 'undefined') {
  new CaseSpinnerController({
    containerSelector: '#cases-list',
    modalSelector: '#case-modal',
    getGold: () => state.gold,
    spendGold: (amount) => {
      state.gold -= amount;
      saveState();
      renderAll();
    },
    onCardWon: (card) => {
      state.inventory.unshift(card);
      if (
        card.itemType !== 'armor' &&
        normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length < MAX_DECK_SIZE
      ) {
        state.selectedDeckUids.push(card.uid);
      }
      saveState();
      renderAll();
    }
  });
}

setActivePage('cases');
renderAll();