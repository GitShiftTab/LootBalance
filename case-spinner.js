class CaseSpinnerController {
  constructor({ getGold, spendGold, onCardWon, containerSelector, modalSelector }) {
    this.getGold = getGold;
    this.spendGold = spendGold;
    this.onCardWon = onCardWon;
    this.container = document.querySelector(containerSelector);
    this.modal = document.querySelector(modalSelector);
    this.isSpinning = false;
    this.activeCase = null;
    this.spinTimeout = null;

    this.renderCasesList();
    this.bindModalEvents();
  }

  renderCasesList() {
    if (!this.container || typeof CASES === 'undefined') return;
    this.container.innerHTML = CASES.map(
      (c) => `
      <div class="case-card" data-case-id="${c.id}">
        <div>
          <div class="case-symbol-badge">${c.symbol}</div>
          <h3>${c.name}</h3>
          <p>${c.subtitle}</p>
        </div>
        <button type="button" class="case-open-btn" data-open-case="${c.id}">
          Открыть · ${c.price} золота
        </button>
      </div>
    `
    ).join('');

    this.container.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const caseObj = CASES.find((item) => item.id === btn.dataset.openCase);
        if (caseObj) this.openCaseModal(caseObj);
      });
    });
  }

  openCaseModal(caseObj) {
    if (this.isSpinning || !this.modal) return;
    this.activeCase = caseObj;
    const titleEl = this.modal.querySelector('[data-case-title]');
    const priceEl = this.modal.querySelector('[data-case-price]');
    const resultEl = this.modal.querySelector('[data-result-text]');
    const spinBtn = this.modal.querySelector('[data-spin-btn]');

    if (titleEl) titleEl.textContent = `${caseObj.symbol} ${caseObj.name}`;
    if (priceEl) priceEl.textContent = `Цена: ${caseObj.price} золота`;
    if (resultEl) resultEl.textContent = 'Нажми «Крутить». Во время прокрутки видна только редкость.';
    if (spinBtn) spinBtn.disabled = false;

    this.buildIdleTrack();
    this.modal.classList.add('is-open');
  }

  closeModal() {
    if (this.isSpinning || !this.modal) return;
    this.modal.classList.remove('is-open');
  }

  bindModalEvents() {
    if (!this.modal) return;
    this.modal.querySelector('[data-close-btn]')?.addEventListener('click', () => this.closeModal());
    this.modal.querySelector('[data-spin-btn]')?.addEventListener('click', () => this.startSpin());
  }

  createSymbolSquareHTML(rarity) {
    const glyphsList = typeof SYMBOL_GLYPHS !== 'undefined' ? SYMBOL_GLYPHS : ['◈', '❖', '✦', '⟁', '⬡'];
    const isSecret = Boolean(rarity.secretMark);
    const glyphs = Array.from({ length: 9 }, (_, idx) => {
      const g = glyphsList[(idx + Math.floor(Math.random() * glyphsList.length)) % glyphsList.length];
      return `<span>${g}</span>`;
    }).join('');

    return `
      <div class="symbol-square ${isSecret ? 'is-secret' : ''}">
        ${glyphs}
        ${isSecret ? '<div class="secret-question">?</div>' : ''}
      </div>
    `;
  }

  createSlotElement(rarity, cardData = null) {
    const slot = document.createElement('div');
    slot.className = 'reel-slot';
    slot.style.setProperty('--rarity-color', rarity.color);
    slot.style.setProperty('--rarity-glow', rarity.glow);
    slot.innerHTML = this.createSymbolSquareHTML(rarity);
    if (cardData) {
      slot.dataset.wonCard = JSON.stringify(cardData);
    }
    return slot;
  }

  buildIdleTrack() {
    const track = this.modal?.querySelector('[data-spinner-track]');
    if (!track) return;
    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      track.appendChild(this.createSlotElement(rollRarity()));
    }
  }

  startSpin() {
    if (this.isSpinning || !this.activeCase || !this.modal) return;

    const resultEl = this.modal.querySelector('[data-result-text]');
    const currentGold = this.getGold();
    if (currentGold < this.activeCase.price) {
      if (resultEl) {
        resultEl.textContent = `Недостаточно золота (нужно ${this.activeCase.price}, у тебя ${currentGold}).`;
      }
      return;
    }

    this.spendGold(this.activeCase.price);
    this.isSpinning = true;
    const spinBtn = this.modal.querySelector('[data-spin-btn]');
    if (spinBtn) spinBtn.disabled = true;
    if (resultEl) resultEl.textContent = 'Крутим барабан... карты скрыты до остановки.';

    const wonCard = rollCardFromCase(this.activeCase);
    const wonRarity = RARITIES[wonCard.rarityId] || RARITIES.rare;

    const totalSlots = 46;
    const winIndex = 38;
    const track = this.modal.querySelector('[data-spinner-track]');
    if (!track) return;

    track.style.transition = 'none';
    track.style.transform = 'translateX(0px)';
    track.innerHTML = '';

    for (let i = 0; i < totalSlots; i++) {
      if (i === winIndex) {
        track.appendChild(this.createSlotElement(wonRarity, wonCard));
      } else {
        track.appendChild(this.createSlotElement(rollRarity()));
      }
    }

    const slotWidth = 132;
    const gap = 12;
    const step = slotWidth + gap;
    const jitter = Math.floor(Math.random() * 44) - 22;
    const targetOffset = -(winIndex * step + slotWidth / 2 + jitter);

    clearTimeout(this.spinTimeout);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        track.style.transition = 'transform 4.3s cubic-bezier(0.12, 0.82, 0.18, 1)';
        track.style.transform = `translateX(${targetOffset}px)`;
      });
    });

    const finishSpin = () => {
      clearTimeout(this.spinTimeout);
      const winningSlot = track.children[winIndex];
      if (winningSlot) {
        this.revealSlotCard(winningSlot, wonCard, wonRarity);
      }
      if (resultEl) {
        resultEl.innerHTML = `
          <span>Выпало [<strong>${wonRarity.label}</strong>]: <strong>${wonCard.name}</strong> — ${wonCard.ability}</span>
        `;
      }
      this.onCardWon?.(wonCard);
      this.isSpinning = false;
      if (spinBtn) spinBtn.disabled = false;
    };

    track.addEventListener('transitionend', finishSpin, { once: true });
    this.spinTimeout = setTimeout(finishSpin, 4500);
  }

  revealSlotCard(slotEl, card, rarity) {
    slotEl.style.setProperty('--rarity-color', rarity.color);
    slotEl.style.setProperty('--rarity-glow', rarity.glow);
    slotEl.innerHTML = `
      <div class="revealed-card">
        <div class="revealed-card__rarity">${rarity.label}</div>
        <div class="revealed-card__name">${card.name}</div>
        <div class="revealed-card__ability">${card.ability}</div>
      </div>
    `;
  }
}