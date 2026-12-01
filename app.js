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
    glyph: '◈',
    reward: 110,
    deck: [
      { name: 'Осколок Руды', atk: 16, hp: 72, abilityType: 'shield', shieldAmount: 12, abilityText: 'Панцирь: +12 щита при ходе' },
      { name: 'Ржавый Нож', atk: 19, hp: 64, abilityType: 'bonus_hit', bonusDmg: 6, abilityText: 'Укол: +6 урона' }
    ]
  },
  {
    id: 'npc-medium',
    tierLabel: 'Средний NPC',
    name: 'Страж Символов',
    glyph: '❖',
    reward: 210,
    deck: [
      { name: 'Печать Глифа', atk: 25, hp: 102, abilityType: 'shield', shieldAmount: 18, abilityText: 'Глиф-щит: +18 щита при ходе' },
      { name: 'Каратель Пути', atk: 28, hp: 96, abilityType: 'vampirism', lifesteal: 0.22, abilityText: 'Кража сил: лечит 22% от урона' }
    ]
  },
  {
    id: 'npc-strong',
    tierLabel: 'Сильный NPC',
    name: 'Архонт Бездны',
    glyph: '⟁',
    reward: 360,
    deck: [
      { name: 'Тёмный Оракул', atk: 35, hp: 136, abilityType: 'heal', healAmount: 18, abilityText: 'Поток Бездны: лечит 18 HP' },
      { name: 'Клинок Разлома', atk: 39, hp: 128, abilityType: 'bonus_hit', bonusDmg: 12, abilityText: 'Разлом: +12 урона' }
    ]
  },
  {
    id: 'npc-boss',
    tierLabel: 'Босс',
    name: 'Повелитель Матрицы',
    glyph: '⬡',
    reward: 620,
    deck: [
      { name: 'Ядро Символов', atk: 46, hp: 182, abilityType: 'vampirism', lifesteal: 0.26, abilityText: 'Матричный вампиризм: лечит 26% от урона' },
      { name: 'Владыка Кода', atk: 50, hp: 174, abilityType: 'shield', shieldAmount: 26, abilityText: 'Силовое поле: +26 щита' }
    ]
  },
  {
    id: 'npc-overlord',
    tierLabel: 'Мифический NPC',
    name: 'Страж Разлома',
    glyph: '✧',
    reward: 900,
    deck: [
      { name: 'Сфера Сингулярности', atk: 56, hp: 220, abilityType: 'heal', healAmount: 26, abilityText: 'Сингулярность: лечит 26 HP' },
      { name: 'Жнец Реальности', atk: 62, hp: 210, abilityType: 'bonus_hit', bonusDmg: 16, abilityText: 'Жатва: +16 урона' }
    ]
  },
  {
    id: 'npc-emperor',
    tierLabel: 'Секретный Босс',
    name: 'Император Символов',
    glyph: '✵',
    reward: 1350,
    deck: [
      { name: 'Абсолютный Глиф', atk: 68, hp: 265, abilityType: 'vampirism', lifesteal: 0.3, abilityText: 'Абсолютный вампиризм: лечит 30% от урона' },
      { name: 'Корона Вечности', atk: 74, hp: 255, abilityType: 'shield', shieldAmount: 34, abilityText: 'Вечный барьер: +34 щита' }
    ]
  }
];

const PAGE_META = {
  cases: {
    title: 'Кейсы карт и брони',
    subtitle: 'Каждый кейс стоит 100 золота. Открывай по 1 или пачкой от 1 до 10 штук.'
  },
  inventory: {
    title: 'Инвентарь',
    subtitle: 'Твои карты и броня, их стоимость и продажа за золото.'
  },
  upgrade: {
    title: 'Апгрейд карт и брони',
    subtitle: 'Улучшай карты и броню до следующей редкости бесплатно через колесо шанса.'
  },
  farm: {
    title: 'Фармилка',
    subtitle: 'Кнопки появляются раз в секунду и пропадают через 1 секунду. Награда: 2–10 золота.'
  },
  battle: {
    title: 'Бои — Арена Символов',
    subtitle: 'Этапы: 1. Выбор NPC → 2. Выбор карт → 3. Выбор брони (или пропуск) → 4. Бросок карт на арене.'
  }
};

function roundElixir(value) {
  return Math.round((Number(value) || 0) * 10) / 10;
}

function formatElixir(value) {
  const rounded = roundElixir(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

// Редкая = 1.5, Эпическая = 2.5, Легендарная = 3.5, Мифическая = 4, Секретная = рандом 0..4.5 (шаг 0.5)
function rollSecretElixirCost() {
  const steps = Math.floor(Math.random() * 10);
  return roundElixir(steps * 0.5);
}

function getCardElixirCost(card, options = {}) {
  const { rerollSecret = false } = options;
  const rarityId = card?.rarityId || 'rare';

  if (rarityId === 'rare') return 1.5;
  if (rarityId === 'epic') return 2.5;
  if (rarityId === 'legendary') return 3.5;
  if (rarityId === 'mythic') return 4;
  if (rarityId === 'secret') {
    if (!rerollSecret && typeof card.rolledElixirCost === 'number') {
      return roundElixir(card.rolledElixirCost);
    }
    return rollSecretElixirCost();
  }
  return 1.5;
}

function getElixirDisplayLabel(card) {
  if (card?.rarityId === 'secret') {
    return '0–4.5';
  }
  return formatElixir(getCardElixirCost(card));
}

// Сбалансированные характеристики карт по редкости
const RARITY_BALANCE_PROFILES = {
  rare: { atk: 24, hp: 82 },
  epic: { atk: 34, hp: 112 },
  legendary: { atk: 46, hp: 145 },
  mythic: { atk: 58, hp: 180 },
  secret: { atk: 74, hp: 220 }
};

function getBalancedCardStats(card) {
  const profile = RARITY_BALANCE_PROFILES[card?.rarityId] || RARITY_BALANCE_PROFILES.rare;
  const rawAtk = Number(card?.atk) || profile.atk;
  const rawHp = Number(card?.hp) || profile.hp;

  const balancedAtk = Math.round(rawAtk * 0.4 + profile.atk * 0.6);
  const balancedHp = Math.round(rawHp * 0.4 + profile.hp * 0.6);

  return {
    atk: Math.max(14, balancedAtk),
    hp: Math.max(55, balancedHp)
  };
}

// Проработанный арт карт и брони
function getCardArtSVG(card) {
  const rarity = RARITIES[card?.rarityId] || RARITIES.rare;
  const accent = rarity.color || '#4cc9f0';
  const uid = `art_${(card?.uid || card?.id || Math.random().toString(36).slice(2, 7)).replace(/[^a-zA-Z0-9_]/g, '')}`;

  if (card?.itemType === 'armor') {
    if (card.slot === 'helmet') {
      return `
        <svg viewBox="0 0 96 88" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}_metal" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#64748b" />
              <stop offset="50%" stop-color="#1e293b" />
              <stop offset="100%" stop-color="#0b1120" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="79" rx="28" ry="5" fill="rgba(0,0,0,0.58)" />
          <path d="M23 52 C23 20, 73 20, 73 52 L78 69 L57 69 L53 46 L43 46 L39 69 L18 69 Z" fill="url(#${uid}_metal)" stroke="${accent}" stroke-width="2.4" />
          <path d="M34 25 L48 10 L62 25" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M48 25 L48 46" stroke="${accent}" stroke-width="2.2" />
          <circle cx="48" cy="34" r="4.2" fill="#ffd166" />
        </svg>`;
    }
    if (card.slot === 'chest') {
      return `
        <svg viewBox="0 0 96 88" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}_chest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#475569" />
              <stop offset="100%" stop-color="#111827" />
            </linearGradient>
          </defs>
          <ellipse cx="48" cy="79" rx="28" ry="5" fill="rgba(0,0,0,0.58)" />
          <path d="M20 22 L36 15 L48 25 L60 15 L76 22 L82 42 L68 47 L65 73 L31 73 L28 47 L14 42 Z" fill="url(#${uid}_chest)" stroke="${accent}" stroke-width="2.4" />
          <polygon points="48,31 60,46 48,63 36,46" fill="rgba(255,209,102,0.2)" stroke="#ffd166" stroke-width="2" />
          <circle cx="48" cy="47" r="4.8" fill="${accent}" />
        </svg>`;
    }
    if (card.slot === 'legs') {
      return `
        <svg viewBox="0 0 96 88" aria-hidden="true">
          <ellipse cx="48" cy="80" rx="26" ry="5" fill="rgba(0,0,0,0.58)" />
          <path d="M26 16 L70 16 L66 74 L53 74 L48 41 L43 74 L30 74 Z" fill="#1e293b" stroke="${accent}" stroke-width="2.4" />
          <path d="M26 36 L70 36" stroke="#ffd166" stroke-width="2.3" />
          <circle cx="48" cy="36" r="4.2" fill="${accent}" />
        </svg>`;
    }
    return `
      <svg viewBox="0 0 96 88" aria-hidden="true">
        <ellipse cx="48" cy="79" rx="28" ry="5" fill="rgba(0,0,0,0.58)" />
        <path d="M32 16 L56 16 L59 50 L76 59 L76 74 L30 74 L30 48 Z" fill="#1e293b" stroke="${accent}" stroke-width="2.4" />
        <path d="M61 27 L75 21 L70 35" fill="none" stroke="#ffd166" stroke-width="2.3" stroke-linecap="round" />
        <line x1="31" y1="54" x2="58" y2="54" stroke="${accent}" stroke-width="2.1" />
      </svg>`;
  }

  if (card?.caseId === 'case-abyss') {
    return `
      <svg viewBox="0 0 96 88" aria-hidden="true">
        <defs>
          <radialGradient id="${uid}_abyss" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#d8b4fe" stop-opacity="0.65" />
            <stop offset="100%" stop-color="#1b0d33" stop-opacity="0.96" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="44" r="29" fill="url(#${uid}_abyss)" stroke="${accent}" stroke-width="2.3" />
        <polygon points="48,13 71,44 48,75 25,44" fill="none" stroke="#ffd166" stroke-width="1.9" />
        <polygon points="48,25 60,44 48,63 36,44" fill="rgba(192,132,252,0.28)" stroke="${accent}" stroke-width="1.7" />
        <circle cx="48" cy="44" r="7.5" fill="#fae8ff" />
      </svg>`;
  }

  if (card?.caseId === 'case-titans') {
    return `
      <svg viewBox="0 0 96 88" aria-hidden="true">
        <polygon points="48,10 77,27 77,61 48,78 19,61 19,27" fill="rgba(245,158,11,0.18)" stroke="${accent}" stroke-width="2.5" />
        <polygon points="30,25 66,25 59,40 37,40" fill="#334155" stroke="#ffd166" stroke-width="1.9" />
        <rect x="43" y="40" width="10" height="28" rx="2.5" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5" />
        <line x1="27" y1="68" x2="69" y2="68" stroke="#ffd166" stroke-width="2.5" stroke-linecap="round" />
      </svg>`;
  }

  return `
    <svg viewBox="0 0 96 88" aria-hidden="true">
      <circle cx="48" cy="44" r="28" fill="rgba(56,189,248,0.14)" stroke="rgba(148,163,184,0.38)" stroke-width="1.5" stroke-dasharray="4 3" />
      <polygon points="48,9 57,35 83,44 57,53 48,79 39,53 13,44 39,35" fill="rgba(56,189,248,0.24)" stroke="${accent}" stroke-width="2.3" />
      <circle cx="48" cy="44" r="8.5" fill="#ffd166" stroke="#0f172a" stroke-width="1.5" />
    </svg>`;
}

// Настоящие фигурки персонажей: герой-охотник и детализированные NPC
function getHeroFighterSVG() {
  return `
    <svg viewBox="0 0 144 144" aria-hidden="true">
      <defs>
        <linearGradient id="heroCape" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#34d399" />
          <stop offset="50%" stop-color="#0f766e" />
          <stop offset="100%" stop-color="#062826" />
        </linearGradient>
        <linearGradient id="heroArmor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e293b" />
          <stop offset="100%" stop-color="#090d16" />
        </linearGradient>
        <linearGradient id="heroSword" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="55%" stop-color="#e0f2fe" />
          <stop offset="100%" stop-color="#fde047" />
        </linearGradient>
      </defs>
      <!-- Тень под ногами -->
      <ellipse cx="70" cy="131" rx="42" ry="8" fill="rgba(0,0,0,0.65)" />
      <!-- Ноги и сапоги -->
      <path d="M54 96 L48 128 L60 128 L66 100 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.8" />
      <path d="M74 96 L82 128 L94 128 L86 98 Z" fill="#1e293b" stroke="#64748b" stroke-width="1.8" />
      <!-- Развевающийся плащ за спиной -->
      <path d="M44 48 L18 112 L52 110 L62 84 L78 112 L106 108 L92 48 Z" fill="url(#heroCape)" stroke="#5eead4" stroke-width="2.2" />
      <!-- Торс и доспех -->
      <path d="M48 48 L92 48 L86 96 L54 96 Z" fill="url(#heroArmor)" stroke="#94a3b8" stroke-width="2" />
      <path d="M52 62 L88 62 L85 71 L55 71 Z" fill="#b45309" stroke="#fbbf24" stroke-width="1.4" />
      <circle cx="70" cy="66.5" r="4" fill="#fde047" />
      <!-- Наплечник -->
      <path d="M40 50 C40 41, 58 41, 60 54 L42 58 Z" fill="#334155" stroke="#fbbf24" stroke-width="1.8" />
      <!-- Голова, капюшон и глаза -->
      <path d="M49 34 C49 14, 91 14, 92 38 L95 54 L47 52 Z" fill="#115e59" stroke="#99f6e4" stroke-width="2.2" />
      <ellipse cx="70" cy="36" rx="16" ry="14" fill="#f5d0a9" stroke="#92400e" stroke-width="1.5" />
      <circle cx="65" cy="36" r="2.6" fill="#0f172a" />
      <circle cx="76" cy="36" r="2.6" fill="#0f172a" />
      <circle cx="65.8" cy="35.2" r="0.9" fill="#ffffff" />
      <circle cx="76.8" cy="35.2" r="0.9" fill="#ffffff" />
      <path d="M67 42 Q70.5 44.5 74 42" fill="none" stroke="#78350f" stroke-width="1.6" stroke-linecap="round" />
      <!-- Клинок в руке -->
      <line x1="90" y1="68" x2="132" y2="26" stroke="url(#heroSword)" stroke-width="4.5" stroke-linecap="round" />
      <line x1="86" y1="62" x2="97" y2="73" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round" />
      <line x1="82" y1="74" x2="91" y2="66" stroke="#92400e" stroke-width="3.5" stroke-linecap="round" />
    </svg>`;
}

function getNpcFighterSVG(npcId) {
  switch (npcId) {
    case 'npc-weak':
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <radialGradient id="gobSkin" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stop-color="#a3e635" />
              <stop offset="65%" stop-color="#4d7c0f" />
              <stop offset="100%" stop-color="#1a2e05" />
            </radialGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="40" ry="8" fill="rgba(0,0,0,0.65)" />
          <!-- Ноги -->
          <path d="M54 98 L49 128 L60 128 L64 100 Z" fill="#4d7c0f" stroke="#bef264" stroke-width="1.6" />
          <path d="M80 98 L85 128 L96 128 L89 100 Z" fill="#4d7c0f" stroke="#bef264" stroke-width="1.6" />
          <!-- Туловище и жилет -->
          <ellipse cx="72" cy="84" rx="24" ry="20" fill="url(#gobSkin)" stroke="#bef264" stroke-width="2" />
          <path d="M54 72 L90 72 L87 96 L57 96 Z" fill="#5c2d0c" stroke="#d97706" stroke-width="1.6" />
          <!-- Большая голова и длинные уши -->
          <path d="M44 46 L18 32 L46 38 Z" fill="#65a30d" stroke="#bef264" stroke-width="1.8" />
          <path d="M100 46 L126 32 L98 38 Z" fill="#65a30d" stroke="#bef264" stroke-width="1.8" />
          <circle cx="72" cy="48" r="25" fill="url(#gobSkin)" stroke="#bef264" stroke-width="2.2" />
          <!-- Выразительные глаза и ухмылка -->
          <circle cx="61" cy="45" r="5.5" fill="#fef08a" stroke="#1a2e05" stroke-width="1.4" />
          <circle cx="83" cy="45" r="5.5" fill="#fef08a" stroke="#1a2e05" stroke-width="1.4" />
          <circle cx="61.5" cy="45" r="2.2" fill="#dc2626" />
          <circle cx="82.5" cy="45" r="2.2" fill="#dc2626" />
          <path d="M58 58 Q72 68 86 58" fill="none" stroke="#1a2e05" stroke-width="2.6" stroke-linecap="round" />
          <polygon points="63,60 66,66 69,61" fill="#fef9c3" />
          <polygon points="75,61 78,66 81,60" fill="#fef9c3" />
          <!-- Кинжал сборщика -->
          <path d="M36 82 L14 68 L22 86 Z" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
        </svg>`;
    case 'npc-medium':
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="guardPlate" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3b82f6" />
              <stop offset="100%" stop-color="#172554" />
            </linearGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="42" ry="8" fill="rgba(0,0,0,0.65)" />
          <!-- Ноги в поножах -->
          <rect x="52" y="94" width="13" height="34" rx="4" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.8" />
          <rect x="79" y="94" width="13" height="34" rx="4" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.8" />
          <!-- Корпус стража -->
          <path d="M44 50 L100 50 L94 98 L50 98 Z" fill="url(#guardPlate)" stroke="#93c5fd" stroke-width="2.2" />
          <polygon points="72,58 84,74 72,90 60,74" fill="rgba(253,224,71,0.22)" stroke="#fde047" stroke-width="1.8" />
          <!-- Шлем и забрало -->
          <path d="M48 44 C48 20, 96 20, 96 44 L92 54 L52 54 Z" fill="#1d4ed8" stroke="#bfdbfe" stroke-width="2.2" />
          <rect x="55" y="34" width="34" height="9" rx="3" fill="#090d16" />
          <circle cx="63" cy="38.5" r="3" fill="#fde047" />
          <circle cx="81" cy="38.5" r="3" fill="#fde047" />
          <!-- Рунический щит -->
          <path d="M22 56 L42 52 L44 82 C44 96, 32 104, 32 104 C32 104, 20 96, 20 82 Z" fill="#1e40af" stroke="#ffd166" stroke-width="2.2" />
        </svg>`;
    case 'npc-strong':
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="archonRobe" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#7e22ce" />
              <stop offset="100%" stop-color="#2e1065" />
            </linearGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="42" ry="8" fill="rgba(0,0,0,0.65)" />
          <!-- Мантия архонта -->
          <path d="M44 52 L28 128 L116 128 L100 52 Z" fill="url(#archonRobe)" stroke="#d8b4fe" stroke-width="2.2" />
          <path d="M52 62 L92 62 L86 116 L58 116 Z" fill="#3b0764" stroke="#a855f7" stroke-width="1.5" />
          <!-- Рогатый капюшон и лицо -->
          <path d="M48 34 L30 14 L54 24 M96 34 L114 14 L90 24" stroke="#f0abfc" stroke-width="3.2" stroke-linecap="round" />
          <circle cx="72" cy="40" r="19" fill="#3b0764" stroke="#e879f9" stroke-width="2.2" />
          <circle cx="64" cy="40" r="3.6" fill="#f5d0fe" />
          <circle cx="80" cy="40" r="3.6" fill="#f5d0fe" />
          <circle cx="72" cy="31" r="2.8" fill="#fde047" />
          <!-- Посох бездны -->
          <line x1="114" y1="24" x2="114" y2="128" stroke="#c084fc" stroke-width="3.5" stroke-linecap="round" />
          <circle cx="114" cy="22" r="8" fill="#e879f9" stroke="#fae8ff" stroke-width="2" />
        </svg>`;
    case 'npc-boss':
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="matrixArmor" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#334155" />
              <stop offset="55%" stop-color="#0f172a" />
              <stop offset="100%" stop-color="#020617" />
            </linearGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="45" ry="9" fill="rgba(0,0,0,0.7)" />
          <!-- Массивные ноги -->
          <rect x="48" y="94" width="16" height="34" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2" />
          <rect x="80" y="94" width="16" height="34" rx="4" fill="#1e293b" stroke="#f59e0b" stroke-width="2" />
          <!-- Тяжёлый корпус с ядром -->
          <path d="M38 46 L106 46 L98 98 L46 98 Z" fill="url(#matrixArmor)" stroke="#fbbf24" stroke-width="2.4" />
          <circle cx="72" cy="70" r="14" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2.2" />
          <polygon points="72,60 80,70 72,80 64,70" fill="#fde047" />
          <!-- Шлем повелителя -->
          <path d="M46 42 L54 18 L72 28 L90 18 L98 42 Z" fill="#1e293b" stroke="#fbbf24" stroke-width="2.2" />
          <line x1="56" y1="36" x2="88" y2="36" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" />
        </svg>`;
    case 'npc-overlord':
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="riftArmor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#9f1239" />
              <stop offset="100%" stop-color="#280712" />
            </linearGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="45" ry="9" fill="rgba(0,0,0,0.7)" />
          <path d="M42 50 L26 128 L118 128 L102 50 Z" fill="url(#riftArmor)" stroke="#fb7185" stroke-width="2.3" />
          <polygon points="72,62 86,84 72,108 58,84" fill="rgba(251,113,133,0.24)" stroke="#fda4af" stroke-width="2" />
          <!-- Маска разлома -->
          <polygon points="72,14 98,38 86,56 58,56 46,38" fill="#3b071c" stroke="#fda4af" stroke-width="2.3" />
          <circle cx="63" cy="39" r="4" fill="#fde047" />
          <circle cx="81" cy="39" r="4" fill="#fde047" />
          <path d="M65 48 L72 44 L79 48" fill="none" stroke="#fb7185" stroke-width="2" stroke-linecap="round" />
        </svg>`;
    default:
      return `
        <svg viewBox="0 0 144 144" aria-hidden="true">
          <defs>
            <linearGradient id="empCloak" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#be123c" />
              <stop offset="55%" stop-color="#4c0519" />
              <stop offset="100%" stop-color="#190209" />
            </linearGradient>
          </defs>
          <ellipse cx="72" cy="131" rx="46" ry="9" fill="rgba(0,0,0,0.72)" />
          <!-- Имперский плащ и доспехи -->
          <path d="M38 48 L18 128 L126 128 L106 48 Z" fill="url(#empCloak)" stroke="#ffd166" stroke-width="2.5" />
          <path d="M48 54 L96 54 L90 112 L54 112 Z" fill="#1e1b2e" stroke="#f59e0b" stroke-width="2" />
          <polygon points="72,64 85,82 72,100 59,82" fill="#f59e0b" stroke="#fef08a" stroke-width="1.8" />
          <!-- Лик и золотая корона -->
          <circle cx="72" cy="38" r="18" fill="#2e1024" stroke="#ffd166" stroke-width="2.2" />
          <path d="M52 24 L58 8 L72 18 L86 8 L92 24 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="1.8" />
          <circle cx="64" cy="39" r="3.6" fill="#fef08a" />
          <circle cx="80" cy="39" r="3.6" fill="#fef08a" />
          <path d="M64 48 Q72 53 80 48" fill="none" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" />
        </svg>`;
  }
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
        cost: 1.5,
        atk: 24,
        hp: 82,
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
        cost: 1.5,
        atk: 22,
        hp: 96,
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
        cost: 1.5,
        atk: 24,
        hp: 84,
        value: 50,
        ability: 'Мрак: лечит +12 HP при розыгрыше',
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

// Поэтапное состояние боя: 'npc' -> 'cards' -> 'armor' -> 'combat'
let selectedNpcId = NPC_OPPONENTS[0].id;
let battleStage = 'npc';
let armorSkippedForBattle = false;
let battleSession = null;
let draggedCardState = null;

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
  const isArmor = card.itemType === 'armor';
  const slotLabel = ARMOR_SLOTS[card.slot]?.label || 'Броня';

  const topRightBadge = isArmor
    ? `<span class="tcg-card__cost-gem">${slotLabel}${equippedTag}</span>`
    : `<span class="tcg-card__cost-gem">✦ ${getElixirDisplayLabel(card)}</span>`;

  const statsStrip = isArmor
    ? `<div class="tcg-card__stats-strip"><span class="tcg-stat-chip tcg-stat-chip--armor">${card.ability}</span></div>`
    : `
      <div class="tcg-card__stats-strip">
        <span class="tcg-stat-chip tcg-stat-chip--atk">⚔ ATK ${stats.atk}</span>
        <span class="tcg-stat-chip tcg-stat-chip--hp">♥ HP ${stats.hp}</span>
      </div>
    `;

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
    <div class="owned-card tcg-card ${isSelected ? 'is-selected' : ''}" style="--rarity-color: ${rarity.color}; --rarity-glow: ${rarity.glow};">
      <div>
        <div class="tcg-card__header">
          <span class="tcg-card__rarity-badge">${rarity.label}</span>
          ${topRightBadge}
        </div>
        <div class="tcg-card__art">
          ${getCardArtSVG(card)}
          <span class="tcg-card__type-tag">${isArmor ? 'БРОНЯ' : 'КАРТА'}</span>
        </div>
        <div class="tcg-card__title">${card.name}</div>
        <div class="tcg-card__price">Цена: ${price} золота</div>
        ${statsStrip}
        <div class="tcg-card__ability">${card.ability}</div>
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
        <div class="owned-card tcg-card" style="--rarity-color: ${nextRarity.color}; --rarity-glow: ${nextRarity.glow};">
          <div class="tcg-card__header">
            <span class="tcg-card__rarity-badge">${nextRarity.label}</span>
          </div>
          <div class="tcg-card__title">Случайный (${nextRarity.label})</div>
          <div class="tcg-card__ability">Шанс: ${chance}% · Бесплатно</div>
        </div>
      `;
    }
    setDialVisualChance(chance);
    if (chanceText) chanceText.textContent = `${chance}%`;
    if (costText) costText.textContent = 'Бесплатно';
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
  if (armorSkippedForBattle) {
    return {
      bonusHp: 0,
      defensePct: 0,
      shieldStart: 0,
      parryChance: 0,
      lifestealPct: 0
    };
  }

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
    armorSkippedForBattle = false;
    state.equippedArmor[slotKey] = null;
    saveState();
    modal.classList.remove('is-open');
    renderBattleSection();
  });

  listEl.querySelectorAll('[data-equip-uid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      armorSkippedForBattle = false;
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
    if (armorSkippedForBattle) {
      summaryEl.textContent = 'Броня пропущена для этого боя: активны базовые характеристики без бонусов брони.';
    } else {
      const b = computeArmorBonuses();
      summaryEl.textContent = `Активные пассивки брони: +${b.bonusHp} HP · Защита -${b.defensePct}% урона · Стартовый щит +${b.shieldStart} · Парирование ${b.parryChance}% · Вампиризм ${b.lifestealPct}%`;
    }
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
  const toArmorBtn = document.getElementById('step-to-armor-btn');
  if (!listEl) return;

  const pool = state.inventory.filter((c) => c.itemType !== 'armor');
  const selected = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory);
  const locked = Boolean(battleSession && battleSession.active);

  if (countEl) {
    countEl.textContent = `Выбрано: ${selected.length} / ${MAX_DECK_SIZE} (мин. ${MIN_DECK_SIZE})`;
  }
  if (toArmorBtn) {
    toArmorBtn.disabled = selected.length < MIN_DECK_SIZE;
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
          class="owned-card tcg-card deck-pick-card ${inDeck ? 'is-in-deck' : ''} ${locked || atMax ? 'is-disabled' : ''}"
          style="--rarity-color: ${rarity.color}; --rarity-glow: ${rarity.glow};"
          data-deck-uid="${card.uid}"
        >
          <div>
            <div class="tcg-card__header">
              <span class="tcg-card__rarity-badge">${rarity.label}</span>
              <span class="tcg-card__cost-gem">✦ ${getElixirDisplayLabel(card)}</span>
            </div>
            <div class="tcg-card__art">
              ${getCardArtSVG(card)}
              <span class="tcg-card__type-tag">КАРТА</span>
            </div>
            <div class="tcg-card__title">${card.name}</div>
            <div class="tcg-card__stats-strip">
              <span class="tcg-stat-chip tcg-stat-chip--atk">⚔ ${stats.atk}</span>
              <span class="tcg-stat-chip tcg-stat-chip--hp">♥ ${stats.hp}</span>
            </div>
            <div class="tcg-card__ability">${card.ability}</div>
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

// Поэтапная навигация подготовки к бою: NPC -> Карты -> Броня -> Бой
function setBattleStage(stageName) {
  const allowed = ['npc', 'cards', 'armor', 'combat'];
  if (!allowed.includes(stageName)) return;

  if (battleSession && battleSession.active && stageName !== 'combat') {
    showBanner('Сначала завершите текущий бой или нажмите «Перезапуск боя».');
    return;
  }

  battleStage = stageName;
  const orderIndex = allowed.indexOf(stageName);

  allowed.forEach((id) => {
    const panel = document.getElementById(`battle-stage-${id}`);
    if (panel) panel.classList.toggle('is-active', id === stageName);
  });

  document.querySelectorAll('[data-step-indicator]').forEach((pill, idx) => {
    pill.classList.toggle('is-current', pill.dataset.stepIndicator === stageName);
    pill.classList.toggle('is-done', idx < orderIndex);
  });
}

// Боевые анимации, полёт карты при броске и эффекты способностей
function getSelectedNpc() {
  return NPC_OPPONENTS.find((n) => n.id === selectedNpcId) || NPC_OPPONENTS[0];
}

function triggerCardAnim(elId, animClass) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.classList.remove('anim-player-lunge', 'anim-npc-lunge', 'anim-hit-shake', 'anim-buff-glow');
  void el.offsetWidth;
  el.classList.add(animClass);
  setTimeout(() => el.classList.remove(animClass), 440);
}

function spawnFloatingNumber(layerId, text, variantClass = 'sts-float-num--dmg') {
  const layer = document.getElementById(layerId);
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `sts-float-num ${variantClass}`;
  el.textContent = text;
  const jitterX = Math.floor(Math.random() * 28) - 14;
  el.style.left = `calc(50% + ${jitterX}px)`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 820);
}

function getCardEffectTheme(card) {
  const abil = (card?.ability || '').toLowerCase();
  const rarity = RARITIES[card?.rarityId] || RARITIES.rare;

  if (abil.includes('щит')) {
    return { kind: 'shield', symbol: '🛡', color: '#38bdf8', label: 'БАРЬЕР' };
  }
  if (abil.includes('лечит') || abil.includes('+hp')) {
    return { kind: 'heal', symbol: '✚', color: '#4ade80', label: 'ИСЦЕЛЕНИЕ' };
  }
  if (abil.includes('эликсир')) {
    return { kind: 'elixir', symbol: '✦', color: '#facc15', label: 'ПРИЛИВ' };
  }
  if (card?.caseId === 'case-abyss' || abil.includes('мрак') || abil.includes('бездна')) {
    return { kind: 'abyss', symbol: '⟁', color: '#c084fc', label: 'БЕЗДНА' };
  }
  if (card?.caseId === 'case-titans' || abil.includes('урон') || abil.includes('разряд')) {
    return { kind: 'strike', symbol: '⚡', color: rarity.color || '#f59e0b', label: 'УДАР' };
  }
  return { kind: 'strike', symbol: '⚔', color: rarity.color || '#ffd166', label: 'БРОСОК' };
}

function spawnCardThrowVFX(card, fromRect = null) {
  const stage = document.querySelector('.sts-arena-stage');
  if (!stage) return;

  const theme = getCardEffectTheme(card);
  const stageRect = stage.getBoundingClientRect();
  const targetFighter =
    theme.kind === 'shield' || theme.kind === 'heal' || theme.kind === 'elixir'
      ? document.getElementById('player-combatant-card')
      : document.getElementById('npc-combatant-card');

  const targetRect = targetFighter?.getBoundingClientRect() || {
    left: stageRect.left + stageRect.width * 0.72,
    top: stageRect.top + stageRect.height * 0.45,
    width: 120,
    height: 120
  };

  const startX = fromRect
    ? fromRect.left + fromRect.width / 2 - stageRect.left
    : stageRect.width * 0.28;
  const startY = fromRect
    ? fromRect.top + fromRect.height / 2 - stageRect.top
    : stageRect.height * 0.85;

  const endX = targetRect.left + targetRect.width / 2 - stageRect.left;
  const endY = targetRect.top + targetRect.height / 2 - stageRect.top;

  // Летящая карта при броске
  const flyingCard = document.createElement('div');
  flyingCard.className = 'card-throw-projectile';
  flyingCard.style.setProperty('--vfx-color', theme.color);
  flyingCard.style.left = `${startX}px`;
  flyingCard.style.top = `${startY}px`;
  flyingCard.innerHTML = `
    <div class="card-throw-projectile__inner">
      <div class="card-throw-projectile__sym">${theme.symbol}</div>
      <div class="card-throw-projectile__name">${card.name}</div>
    </div>
  `;
  stage.appendChild(flyingCard);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      flyingCard.style.transform = `translate(${endX - startX}px, ${endY - startY}px) scale(0.72) rotate(14deg)`;
      flyingCard.style.opacity = '0.15';
    });
  });

  // Вспышка стихии в точке попадания / применения
  setTimeout(() => {
    flyingCard.remove();
    const burst = document.createElement('div');
    burst.className = `card-vfx-burst card-vfx-burst--${theme.kind}`;
    burst.style.setProperty('--vfx-color', theme.color);
    burst.style.left = `${endX}px`;
    burst.style.top = `${endY}px`;
    burst.innerHTML = `<span class="card-vfx-burst__glyph">${theme.symbol}</span>`;
    stage.appendChild(burst);
    setTimeout(() => burst.remove(), 620);
  }, 240);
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

function getNpcIntentPreview(npcState) {
  const activeCard = npcState.deck[npcState.cardIndex] || npcState.deck[0];
  let intentDmg = activeCard.atk;
  if (activeCard.abilityType === 'bonus_hit') {
    intentDmg += activeCard.bonusDmg;
  }

  if (activeCard.abilityType === 'shield') {
    return { icon: '⚔🛡', value: `${intentDmg} / +${activeCard.shieldAmount}`, label: 'Удар + Щит' };
  }
  if (activeCard.abilityType === 'heal') {
    return { icon: '⚔✚', value: `${intentDmg} / +${activeCard.healAmount}`, label: 'Удар + Лечение' };
  }
  if (activeCard.abilityType === 'vampirism') {
    return { icon: '⚔🩸', value: `${intentDmg}`, label: 'Вампиризм' };
  }
  return { icon: '⚔', value: `${intentDmg}`, label: 'Атака' };
}

function renderBattleArenaAndHand() {
  const npc = getSelectedNpc();
  const startBtn = document.getElementById('start-battle-btn');
  const endTurnBtn = document.getElementById('end-turn-btn');
  const summaryEl = document.getElementById('battle-selected-summary');
  const turnBadge = document.getElementById('sts-turn-badge');
  const handList = document.getElementById('battle-hand-list');

  const pName = document.getElementById('player-fighter-name');
  const pSub = document.getElementById('player-fighter-ability');
  const pBar = document.getElementById('player-hp-bar');
  const pHpText = document.getElementById('player-hp-text');
  const pShieldText = document.getElementById('player-shield-text');
  const pElixirText = document.getElementById('player-elixir-text');
  const pDeckCounter = document.getElementById('player-deck-counter');
  const pArt = document.getElementById('player-character-art');

  const nRole = document.getElementById('npc-role-tag');
  const nName = document.getElementById('npc-fighter-name');
  const nSub = document.getElementById('npc-fighter-ability');
  const nBar = document.getElementById('npc-hp-bar');
  const nHpText = document.getElementById('npc-hp-text');
  const nShieldText = document.getElementById('npc-shield-text');
  const nAtkText = document.getElementById('npc-atk-text');
  const nIntentIcon = document.getElementById('npc-intent-icon');
  const nIntentLabel = document.getElementById('npc-intent-label');
  const nCardTag = document.getElementById('npc-card-tag');
  const nArt = document.getElementById('npc-character-art');

  const deckCount = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length;
  if (pArt) pArt.innerHTML = getHeroFighterSVG();
  if (nArt) nArt.innerHTML = getNpcFighterSVG(npc.id);

  if (!battleSession) {
    const bonuses = computeArmorBonuses();
    const previewMaxHp = 160 + bonuses.bonusHp;
    const npcMaxHp = npc.deck.reduce((s, c) => s + c.hp, 0);
    const leadNpc = npc.deck[0];

    if (turnBadge) turnBadge.textContent = 'Подготовка';
    if (pName) pName.textContent = 'Герой Арены';
    if (pSub) pSub.textContent = `Защита ${bonuses.defensePct}% · Парир. ${bonuses.parryChance}% · Вамп. ${bonuses.lifestealPct}%`;
    if (pBar) pBar.style.width = '100%';
    if (pHpText) pHpText.textContent = `${previewMaxHp} / ${previewMaxHp}`;
    if (pShieldText) pShieldText.textContent = `🛡 ${bonuses.shieldStart}`;
    if (pElixirText) pElixirText.textContent = `${MAX_ELIXIR}/${MAX_ELIXIR}`;
    if (pDeckCounter) pDeckCounter.textContent = `Колода: ${deckCount}/${MAX_DECK_SIZE}`;

    if (nRole) nRole.textContent = npc.tierLabel.toUpperCase();
    if (nName) nName.textContent = npc.name;
    if (nSub) nSub.textContent = leadNpc.abilityText;
    if (nBar) nBar.style.width = '100%';
    if (nHpText) nHpText.textContent = `${npcMaxHp} / ${npcMaxHp}`;
    if (nShieldText) nShieldText.textContent = '🛡 0';
    if (nAtkText) nAtkText.textContent = `${leadNpc.atk}`;
    if (nIntentIcon) nIntentIcon.textContent = '⚔';
    if (nIntentLabel) nIntentLabel.textContent = 'Намерение';
    if (nCardTag) nCardTag.textContent = leadNpc.name;

    if (summaryEl) {
      summaryEl.textContent = `${npc.name} · Награда: +${npc.reward} золота`;
    }
    if (startBtn) startBtn.disabled = deckCount < MIN_DECK_SIZE;
    if (endTurnBtn) endTurnBtn.disabled = true;
    if (handList) {
      handList.innerHTML = '<p class="section-sub">Заверши этапы выбора и нажми «Начать бой».</p>';
    }
    return;
  }

  const { player, npcState, turn, phase, hand, deck } = battleSession;
  const curElixir = roundElixir(player.elixir);
  const intent = getNpcIntentPreview(npcState);

  if (turnBadge) {
    const phaseLabel = !battleSession.active ? 'Бой окончен' : phase === 'player' ? 'Ваш ход · Кидай карты' : 'Ход врага';
    turnBadge.textContent = `Ход ${turn} · ${phaseLabel}`;
  }
  if (pName) pName.textContent = 'Герой Арены';
  if (pSub) {
    pSub.textContent = `Защита ${player.defensePct}% · Парир. ${player.parryChance}% · Вамп. ${player.lifestealPct}%`;
  }
  if (pBar) pBar.style.width = `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}%`;
  if (pHpText) pHpText.textContent = `${Math.max(0, Math.round(player.hp))} / ${player.maxHp}`;
  if (pShieldText) pShieldText.textContent = `🛡 ${Math.round(player.shield)}`;
  if (pElixirText) pElixirText.textContent = `${formatElixir(curElixir)}/${MAX_ELIXIR}`;
  if (pDeckCounter) pDeckCounter.textContent = `В колоде: ${deck.length}`;

  if (nRole) nRole.textContent = npcState.tierLabel.toUpperCase();
  if (nName) nName.textContent = npcState.npcName;
  if (nSub) nSub.textContent = npcState.abilityText;
  if (nBar) nBar.style.width = `${Math.max(0, Math.min(100, (npcState.hp / npcState.maxHp) * 100))}%`;
  if (nHpText) nHpText.textContent = `${Math.max(0, Math.round(npcState.hp))} / ${npcState.maxHp}`;
  if (nShieldText) nShieldText.textContent = `🛡 ${Math.round(npcState.shield)}`;
  if (nAtkText) nAtkText.textContent = intent.value;
  if (nIntentIcon) nIntentIcon.textContent = intent.icon;
  if (nIntentLabel) nIntentLabel.textContent = intent.label;
  if (nCardTag) nCardTag.textContent = npcState.cardName;

  if (summaryEl) {
    summaryEl.textContent = `Награда: +${npc.reward} золота`;
  }

  const canAct = battleSession.active && phase === 'player';
  if (startBtn) startBtn.disabled = battleSession.active || deckCount < MIN_DECK_SIZE;
  if (endTurnBtn) endTurnBtn.disabled = !canAct;

  if (handList) {
    if (!hand.length) {
      handList.innerHTML = '<p class="section-sub">Карты кинуты! Нажми «Завершить ход» для добора новой руки.</p>';
    } else {
      handList.innerHTML = hand
        .map((card) => {
          const rarity = RARITIES[card.rarityId] || RARITIES.rare;
          const cardCost = roundElixir(card.cost);
          const enoughElixir = canAct && curElixir >= cardCost;
          const vfx = getCardEffectTheme(card);
          return `
            <div
              class="owned-card tcg-card hand-card ${enoughElixir ? 'is-playable' : 'is-unplayable'}"
              style="--rarity-color: ${rarity.color}; --rarity-glow: ${rarity.glow};"
              data-throw-card="${card.battleInstanceId}"
            >
              <div>
                <div class="tcg-card__header">
                  <span class="tcg-card__rarity-badge">${rarity.label}</span>
                  <span class="elixir-pill">✦ ${formatElixir(cardCost)}</span>
                </div>
                <div class="tcg-card__art">
                  ${getCardArtSVG(card)}
                </div>
                <div class="tcg-card__title">${card.name}</div>
                <div class="tcg-card__stats-strip">
                  <span class="tcg-stat-chip tcg-stat-chip--atk">⚔ ${card.atk}</span>
                  <span class="tcg-stat-chip tcg-stat-chip--hp">♥ ${card.hp}</span>
                </div>
                <div class="tcg-card__ability">${card.ability}</div>
              </div>
              <div class="card-throw-hint">
                ${enoughElixir ? `${vfx.symbol} Перетащи на арену` : 'Не хватает ✦'}
              </div>
            </div>
          `;
        })
        .join('');

      handList.querySelectorAll('[data-throw-card]').forEach((el) => {
        const instanceId = el.dataset.throwCard;
        const cardObj = hand.find((c) => c.battleInstanceId === instanceId);
        if (!cardObj) return;
        const canPlay = canAct && roundElixir(player.elixir) >= roundElixir(cardObj.cost);
        if (!canPlay) return;

        el.addEventListener('pointerdown', (e) => {
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          beginCardDrag(instanceId, el, e.clientX, e.clientY);
        });
      });
    }
  }
}

function getGhostCardEl() {
  let ghost = document.getElementById('drag-throw-ghost');
  if (!ghost) {
    ghost = document.createElement('div');
    ghost.id = 'drag-throw-ghost';
    ghost.className = 'drag-throw-ghost';
    document.body.appendChild(ghost);
  }
  return ghost;
}

function isPointOverArenaDropZone(clientX, clientY, startY) {
  const stage = document.querySelector('.sts-arena-stage');
  if (!stage) return false;
  const rect = stage.getBoundingClientRect();
  const insideStage =
    clientX >= rect.left - 24 &&
    clientX <= rect.right + 24 &&
    clientY >= rect.top - 30 &&
    clientY <= rect.bottom + 24;
  const draggedUpwardEnough = startY - clientY >= 68;
  return insideStage || draggedUpwardEnough;
}

function beginCardDrag(battleInstanceId, sourceEl, clientX, clientY) {
  if (!battleSession || !battleSession.active || battleSession.phase !== 'player') return;
  const card = battleSession.hand.find((c) => c.battleInstanceId === battleInstanceId);
  if (!card) return;

  const rarity = RARITIES[card.rarityId] || RARITIES.rare;
  const vfx = getCardEffectTheme(card);
  const ghost = getGhostCardEl();
  ghost.style.setProperty('--rarity-color', rarity.color);
  ghost.style.setProperty('--rarity-glow', rarity.glow);
  ghost.innerHTML = `
    <div class="drag-throw-ghost__badge">${vfx.symbol} ${vfx.label} · ✦ ${formatElixir(card.cost)}</div>
    <div class="drag-throw-ghost__art">${getCardArtSVG(card)}</div>
    <div class="drag-throw-ghost__title">${card.name}</div>
    <div class="drag-throw-ghost__stats">⚔ ${card.atk} · ♥ ${card.hp}</div>
  `;
  ghost.style.display = 'block';
  ghost.style.left = `${clientX}px`;
  ghost.style.top = `${clientY}px`;

  sourceEl.classList.add('is-dragging-source');
  const stage = document.querySelector('.sts-arena-stage');
  stage?.classList.add('is-drop-ready');

  draggedCardState = {
    battleInstanceId,
    sourceEl,
    startX: clientX,
    startY: clientY,
    lastX: clientX,
    lastY: clientY,
    movedDistance: 0
  };
}

function updateCardDrag(clientX, clientY) {
  if (!draggedCardState) return;
  const dx = clientX - draggedCardState.lastX;
  const dy = clientY - draggedCardState.lastY;
  draggedCardState.movedDistance += Math.hypot(dx, dy);
  draggedCardState.lastX = clientX;
  draggedCardState.lastY = clientY;

  const ghost = getGhostCardEl();
  ghost.style.left = `${clientX}px`;
  ghost.style.top = `${clientY}px`;

  const overTarget = isPointOverArenaDropZone(clientX, clientY, draggedCardState.startY);
  ghost.classList.toggle('is-armed', overTarget);
  document.querySelector('.sts-arena-stage')?.classList.toggle('is-drop-armed', overTarget);
  document.getElementById('npc-combatant-card')?.classList.toggle('is-target-locked', overTarget);
}

function finishCardDrag(clientX, clientY) {
  if (!draggedCardState) return;
  const { battleInstanceId, sourceEl, startY, movedDistance } = draggedCardState;
  const ghost = getGhostCardEl();
  ghost.style.display = 'none';
  ghost.classList.remove('is-armed');

  sourceEl?.classList.remove('is-dragging-source');
  const stage = document.querySelector('.sts-arena-stage');
  stage?.classList.remove('is-drop-ready', 'is-drop-armed');
  document.getElementById('npc-combatant-card')?.classList.remove('is-target-locked');

  const rect = sourceEl?.getBoundingClientRect() || null;
  const shouldThrow = isPointOverArenaDropZone(clientX, clientY, startY) || movedDistance >= 55;
  draggedCardState = null;

  if (shouldThrow) {
    playCardFromHand(battleInstanceId, rect);
  } else {
    showBanner('Потяни карту вверх на арену, чтобы кинуть её в бой.');
  }
}

function applyDamageToPlayer(player, rawDamage, attackerLabel) {
  if (player.parryChance > 0 && Math.random() * 100 < player.parryChance) {
    triggerCardAnim('player-combatant-card', 'anim-buff-glow');
    spawnFloatingNumber('player-floating-layer', 'ПАРИР!', 'sts-float-num--shield');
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
  if (dmg > 0) {
    spawnFloatingNumber('player-floating-layer', `-${dmg}`, 'sts-float-num--dmg');
  } else if (absorbed > 0) {
    spawnFloatingNumber('player-floating-layer', `БЛОК ${absorbed}`, 'sts-float-num--shield');
  }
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
  if (dmg > 0) {
    spawnFloatingNumber('npc-floating-layer', `-${dmg}`, 'sts-float-num--dmg');
  } else if (absorbed > 0) {
    spawnFloatingNumber('npc-floating-layer', `БЛОК ${absorbed}`, 'sts-float-num--shield');
  }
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
  return Math.min(70, total);
}

function playCardFromHand(battleInstanceId, sourceRect = null) {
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

  spawnCardThrowVFX(card, sourceRect);
  triggerCardAnim('player-combatant-card', 'anim-player-lunge');
  appendBattleLog(
    `Вы кинули карту «${card.name}» (стоимость ${formatElixir(cardCost)} эликсира, ATK ${card.atk}).`
  );

  const abil = (card.ability || '').toLowerCase();
  const extraDmg = extractBonusDamageFromAbility(abil);

  const dealtHpDmg = applyDamageToNpc(npcState, card.atk + extraDmg, `Карта «${card.name}»`);

  if (abil.includes('щит')) {
    const shieldMatch = abil.match(/\+(\d+)\s*щит/);
    const shieldGain = shieldMatch ? Math.min(80, Number(shieldMatch[1])) : 16;
    player.shield += shieldGain;
    triggerCardAnim('player-combatant-card', 'anim-buff-glow');
    spawnFloatingNumber('player-floating-layer', `+${shieldGain} ЩИТ`, 'sts-float-num--shield');
    appendBattleLog(`Получено +${shieldGain} щита от карты «${card.name}».`);
  }

  const healMatch = abil.match(/лечит\s*\+?(\d+)\s*hp/);
  let healGain = healMatch ? Math.min(75, Number(healMatch[1])) : 0;
  const extraHealMatch = abil.match(/\+(\d+)\s*hp/);
  if (extraHealMatch && !healMatch) {
    healGain += Math.min(75, Number(extraHealMatch[1]));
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
      spawnFloatingNumber('player-floating-layer', `+${actualHeal} HP`, 'sts-float-num--heal');
      appendBattleLog(`Восстановлено +${actualHeal} HP.`);
    }
  }

  const elixirMatch = abil.match(/\+(\d+(?:\.\d+)?)\s*эликсир/);
  if (elixirMatch) {
    const gainedElixir = roundElixir(elixirMatch[1]);
    const beforeEl = roundElixir(player.elixir);
    player.elixir = Math.min(MAX_ELIXIR, roundElixir(player.elixir + gainedElixir));
    const diffEl = roundElixir(player.elixir - beforeEl);
    if (diffEl > 0) {
      spawnFloatingNumber('player-floating-layer', `+${formatElixir(diffEl)} ЭЛ`, 'sts-float-num--elixir');
    }
    appendBattleLog(
      `Эликсир: +${formatElixir(diffEl)} (текущий ${formatElixir(player.elixir)}/${MAX_ELIXIR}).`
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
    appendBattleLog(`— Ход ${turn}: ${npcState.npcName} атакует картой «${activeCard.name}» —`);

    let npcDmg = activeCard.atk;
    if (activeCard.abilityType === 'shield') {
      npcState.shield += activeCard.shieldAmount;
      spawnFloatingNumber('npc-floating-layer', `+${activeCard.shieldAmount} ЩИТ`, 'sts-float-num--shield');
      appendBattleLog(`${npcState.npcName} получил +${activeCard.shieldAmount} щита.`);
    } else if (activeCard.abilityType === 'heal') {
      const healed = Math.min(npcState.maxHp - npcState.hp, activeCard.healAmount);
      npcState.hp += healed;
      if (healed > 0) {
        spawnFloatingNumber('npc-floating-layer', `+${healed} HP`, 'sts-float-num--heal');
      }
      appendBattleLog(`${npcState.npcName} восстановил +${healed} HP.`);
    } else if (activeCard.abilityType === 'bonus_hit') {
      npcDmg += activeCard.bonusDmg;
    }

    const dealtToPlayer = applyDamageToPlayer(player, npcDmg, `${npcState.npcName} (${activeCard.name})`);

    if (activeCard.abilityType === 'vampirism' && dealtToPlayer > 0) {
      const vamp = Math.max(1, Math.round(dealtToPlayer * activeCard.lifesteal));
      npcState.hp = Math.min(npcState.maxHp, npcState.hp + vamp);
      spawnFloatingNumber('npc-floating-layer', `+${vamp} HP`, 'sts-float-num--heal');
      appendBattleLog(`${npcState.npcName} вытянул +${vamp} HP вампиризмом.`);
    }

    if (checkBattleOutcome()) return;

    battleSession.turn += 1;
    battleSession.phase = 'player';
    player.elixir = MAX_ELIXIR;

    refillHandForPlayerTurn(battleSession);

    appendBattleLog(
      `Ход ${battleSession.turn}: эликсир восстановлен до ${MAX_ELIXIR}/${MAX_ELIXIR}, новая рука готова (${battleSession.hand.length} шт.).`
    );

    renderBattleArenaAndHand();
  }, 240);
}

function startManualBattle(options = {}) {
  const { skipArmor = false } = options;
  if (battleSession && battleSession.active) return;

  const chosenCount = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length;
  if (chosenCount < MIN_DECK_SIZE) {
    showBanner(`Выберите минимум ${MIN_DECK_SIZE} карту в колоду перед началом боя.`);
    setBattleStage('cards');
    return;
  }

  armorSkippedForBattle = Boolean(skipArmor);

  const npc = getSelectedNpc();
  const bonuses = computeArmorBonuses();
  const maxHp = 160 + bonuses.bonusHp;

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
  setBattleStage('combat');

  clearBattleLog();
  appendBattleLog(
    `Бой начался против ${npc.tierLabel} «${npc.name}»${armorSkippedForBattle ? ' (броня пропущена)' : ''}! Перетащи карту вверх на арену, чтобы кинуть её.`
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
  appendBattleLog('Бой сброшен. Нажмите «Начать бой» или перейдите к поэтапному выбору.');
  renderDeckSelector();
  renderArmorLoadout();
  renderBattleArenaAndHand();
}

function returnToStepWizard() {
  if (battleSession && battleSession.active) return;
  battleSession = null;
  armorSkippedForBattle = false;
  hideOutcomeScreen();
  setBattleStage('npc');
  renderDeckSelector();
  renderArmorLoadout();
  renderBattleArenaAndHand();
}

function renderBattleSection() {
  const npc = getSelectedNpc();
  const npcGrid = document.getElementById('npc-tier-grid');
  const step1Summary = document.getElementById('step1-npc-summary');
  const locked = Boolean(battleSession && battleSession.active);

  if (step1Summary) {
    step1Summary.textContent = `Выбран NPC: ${npc.tierLabel} «${npc.name}» · Награда: +${npc.reward} золота`;
  }

  if (npcGrid) {
    npcGrid.innerHTML = NPC_OPPONENTS.map((item) => {
      const leadCard = item.deck[0];
      const totalHp = item.deck.reduce((sum, c) => sum + c.hp, 0);
      const isSelected = item.id === selectedNpcId;
      return `
        <div class="npc-card ${isSelected ? 'is-selected' : ''}" data-npc-id="${item.id}">
          <div>
            <div class="npc-card__portrait">${getNpcFighterSVG(item.id)}</div>
            <div class="npc-tier-badge">${item.glyph || '◈'} ${item.tierLabel}</div>
            <div class="npc-name">${item.name}</div>
            <div class="npc-meta">Карт в колоде: ${item.deck.length} · HP: ${totalHp} · Баз. ATK: ${leadCard.atk}</div>
            <div class="npc-meta" style="margin-top:4px;">Способность: ${leadCard.abilityText}</div>
          </div>
          <div class="npc-reward">Награда за победу: +${item.reward} золота</div>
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

  setBattleStage(battleStage);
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

document.addEventListener('pointermove', (e) => {
  if (!draggedCardState) return;
  updateCardDrag(e.clientX, e.clientY);
});

document.addEventListener('pointerup', (e) => {
  if (!draggedCardState) return;
  finishCardDrag(e.clientX, e.clientY);
});

document.addEventListener('pointercancel', (e) => {
  if (!draggedCardState) return;
  finishCardDrag(e.clientX || draggedCardState.lastX, e.clientY || draggedCardState.lastY);
});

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

// Кнопки поэтапного выбора: NPC -> Карты -> Броня (или пропуск) -> Бой
document.getElementById('step-to-cards-btn')?.addEventListener('click', () => {
  setBattleStage('cards');
  renderDeckSelector();
});

document.getElementById('step-back-to-npc-btn')?.addEventListener('click', () => {
  setBattleStage('npc');
});

document.getElementById('step-to-armor-btn')?.addEventListener('click', () => {
  const chosenCount = normalizeSelectedDeckUids(state.selectedDeckUids, state.inventory).length;
  if (chosenCount < MIN_DECK_SIZE) {
    showBanner(`Выберите минимум ${MIN_DECK_SIZE} карту в колоду.`);
    return;
  }
  setBattleStage('armor');
  renderArmorLoadout();
});

document.getElementById('step-back-to-cards-btn')?.addEventListener('click', () => {
  setBattleStage('cards');
  renderDeckSelector();
});

document.getElementById('skip-armor-btn')?.addEventListener('click', () => {
  startManualBattle({ skipArmor: true });
});

document.querySelectorAll('[data-step-indicator]').forEach((pill) => {
  pill.addEventListener('click', () => {
    const target = pill.dataset.stepIndicator;
    if (target === 'combat') {
      if (battleSession && battleSession.active) {
        setBattleStage('combat');
      }
      return;
    }
    setBattleStage(target);
  });
});

document.getElementById('start-battle-btn')?.addEventListener('click', () => {
  startManualBattle({ skipArmor: false });
});
document.getElementById('end-turn-btn')?.addEventListener('click', executeNpcTurn);
document.getElementById('reset-battle-btn')?.addEventListener('click', resetManualBattle);
document.getElementById('change-loadout-btn')?.addEventListener('click', returnToStepWizard);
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
    armorSkippedForBattle = false;
    battleStage = 'npc';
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
    armorSkippedForBattle = false;
    battleStage = 'npc';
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
  armorSkippedForBattle = false;
  battleStage = 'npc';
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