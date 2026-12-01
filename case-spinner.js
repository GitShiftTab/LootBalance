class CaseSpinnerController {
  constructor({ getGold, spendGold, onCardWon, containerSelector, modalSelector }) {
    this.getGold = getGold;
    this.spendGold = spendGold;
    this.onCardWon = onCardWon;
    this.container = document.querySelector(containerSelector);
    this.modal = document.querySelector(modalSelector);
    this.isSpinning = false;
    this.activeCase = null;
    this.spinCount = 1;
    this.spinTimeout = null;
    this.teaseTimeout = null;
    this.nextBatchTimeout = null;
    this.tickInterval = null;
    this.spinId = 0;
    this.batchQueue = null;

    this.renderCasesList();
    this.renderQuantityPills();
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

  renderQuantityPills() {
    const pillsWrap = this.modal?.querySelector('[data-qty-pills]');
    if (!pillsWrap) return;

    const counts = [1, 2, 3, 5, 7, 10];
    pillsWrap.innerHTML = counts
      .map(
        (n) => `
        <button type="button" class="qty-pill-btn ${this.spinCount === n ? 'is-active' : ''}" data-qty="${n}">
          ${n}x
        </button>
      `
      )
      .join('');

    pillsWrap.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.isSpinning) return;
        this.spinCount = Number(btn.dataset.qty) || 1;
        this.syncQuantityUI();
      });
    });
  }

  syncQuantityUI() {
    const pillsWrap = this.modal?.querySelector('[data-qty-pills]');
    if (pillsWrap) {
      pillsWrap.querySelectorAll('[data-qty]').forEach((btn) => {
        const q = Number(btn.dataset.qty);
        btn.classList.toggle('is-active', q === this.spinCount);
        btn.disabled = this.isSpinning;
      });
    }

    const totalCost = (this.activeCase?.price || 100) * this.spinCount;
    const priceEl = this.modal?.querySelector('[data-case-price]');
    const spinBtn = this.modal?.querySelector('[data-spin-btn]');

    if (priceEl) {
      priceEl.textContent = `Цена (${this.spinCount} шт.): ${totalCost} золота`;
    }
    if (spinBtn && !this.isSpinning) {
      spinBtn.textContent =
        this.spinCount === 1
          ? `Крутить (${totalCost} золота)`
          : `Открыть ${this.spinCount} шт. (${totalCost} золота)`;
    }

    const singleSpinner = this.modal?.querySelector('[data-single-spinner]');
    const multiGrid = this.modal?.querySelector('[data-multi-drop-grid]');
    const showBatchGrid = this.spinCount > 1 || Boolean(this.batchQueue);

    if (singleSpinner) {
      singleSpinner.style.display = 'block';
    }
    if (multiGrid) {
      multiGrid.style.display = showBatchGrid ? 'grid' : 'none';
      if (!showBatchGrid) {
        multiGrid.innerHTML = '';
      }
    }
  }

  clearTimers() {
    clearTimeout(this.spinTimeout);
    clearTimeout(this.teaseTimeout);
    clearTimeout(this.nextBatchTimeout);
    clearInterval(this.tickInterval);
    this.spinTimeout = null;
    this.teaseTimeout = null;
    this.nextBatchTimeout = null;
    this.tickInterval = null;
  }

  resetVisualEffects() {
    const box = this.modal?.querySelector('.case-spinner-box');
    const viewport = this.modal?.querySelector('.spinner-viewport');
    const banner = this.modal?.querySelector('.case-result-banner');
    const pointer = this.modal?.querySelector('.spinner-pointer');
    const flash = this.modal?.querySelector('[data-flash-layer]');

    box?.classList.remove('rarity-glow-legendary', 'rarity-glow-mythic', 'rarity-glow-secret');
    viewport?.classList.remove('is-tease');
    banner?.classList.remove('banner--legendary', 'banner--mythic', 'banner--secret');
    pointer?.classList.remove('is-tick');
    if (flash) {
      flash.className = 'case-flash-layer';
      flash.setAttribute('data-flash-layer', '');
    }
  }

  getFlashLayer() {
    const viewport = this.modal?.querySelector('.spinner-viewport');
    if (!viewport) return null;
    let layer = viewport.querySelector('[data-flash-layer]');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'case-flash-layer';
      layer.setAttribute('data-flash-layer', '');
      viewport.appendChild(layer);
    }
    return layer;
  }

  openCaseModal(caseObj) {
    if (this.isSpinning || !this.modal) return;
    this.activeCase = caseObj;
    this.batchQueue = null;
    this.resetVisualEffects();

    const titleEl = this.modal.querySelector('[data-case-title]');
    const resultEl = this.modal.querySelector('[data-result-text]');
    const spinBtn = this.modal.querySelector('[data-spin-btn]');

    if (titleEl) titleEl.textContent = `${caseObj.symbol} ${caseObj.name}`;
    if (resultEl) resultEl.textContent = 'Выбери количество (1–10) и нажми открыть.';
    if (spinBtn) spinBtn.disabled = false;

    this.syncQuantityUI();
    this.buildIdleTrack();
    this.modal.classList.add('is-open');
  }

  closeModal() {
    if (this.isSpinning || !this.modal) return;
    this.clearTimers();
    this.batchQueue = null;
    this.resetVisualEffects();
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

  startPointerTicks(durationMs) {
    const pointer = this.modal?.querySelector('.spinner-pointer');
    if (!pointer) return;
    clearInterval(this.tickInterval);

    const start = performance.now();
    let lastStep = -1;

    this.tickInterval = setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / durationMs);
      const step = Math.floor(Math.pow(p, 0.65) * 32);
      if (step !== lastStep) {
        lastStep = step;
        pointer.classList.remove('is-tick');
        void pointer.offsetWidth;
        pointer.classList.add('is-tick');
      }
      if (p >= 1) {
        clearInterval(this.tickInterval);
        pointer.classList.remove('is-tick');
      }
    }, 50);
  }

  applyDropAnimation(slotEl, rarity) {
    const box = this.modal?.querySelector('.case-spinner-box');
    const banner = this.modal?.querySelector('.case-result-banner');
    const flash = this.getFlashLayer();

    slotEl.classList.add('is-winner');

    if (rarity.id === 'legendary' || rarity.id === 'mythic' || rarity.id === 'secret') {
      slotEl.classList.add(`is-winner--${rarity.id}`);
      box?.classList.add(`rarity-glow-${rarity.id}`);
      banner?.classList.add(`banner--${rarity.id}`);

      if (flash) {
        flash.className = 'case-flash-layer';
        void flash.offsetWidth;
        flash.classList.add(`flash--${rarity.id}`);
      }
    }
  }

  appendCardToBatchGrid(card, index, total) {
    const multiGrid = this.modal?.querySelector('[data-multi-drop-grid]');
    if (!multiGrid) return;
    multiGrid.style.display = 'grid';

    const r = RARITIES[card.rarityId] || RARITIES.rare;
    const itemHtml = `
      <div class="multi-drop-card" style="--rarity-color: ${r.color}; --rarity-glow: ${r.glow};">
        <div class="multi-drop-card__top">
          <span>#${index + 1}/${total} · ${r.label}</span>
        </div>
        <div class="multi-drop-card__name">${card.name}</div>
        <div class="multi-drop-card__ability">${card.ability}</div>
      </div>
    `;
    multiGrid.insertAdjacentHTML('beforeend', itemHtml);
    multiGrid.scrollTop = multiGrid.scrollHeight;
  }

  runSingleReelSpin({ wonCard, batchMeta = null, onComplete }) {
    const resultEl = this.modal?.querySelector('[data-result-text]');
    const track = this.modal?.querySelector('[data-spinner-track]');
    const viewport = this.modal?.querySelector('.spinner-viewport');
    if (!track) return;

    this.clearTimers();
    this.resetVisualEffects();

    const currentSpinId = ++this.spinId;
    const wonRarity = RARITIES[wonCard.rarityId] || RARITIES.rare;
    const isRareDrop = ['legendary', 'mythic', 'secret'].includes(wonRarity.id);

    const prefixLabel = batchMeta
      ? `[Кейс ${batchMeta.index + 1} из ${batchMeta.total}] `
      : '';

    if (resultEl) {
      resultEl.textContent = `${prefixLabel}Крутим барабан... карта скрыта до остановки.`;
    }

    const totalSlots = 46;
    const winIndex = 38;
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
    const jitter = Math.floor(Math.random() * 24) - 12;
    const targetOffset = -(winIndex * step + slotWidth / 2 + jitter);

    const durationMs = batchMeta
      ? isRareDrop ? 2300 : 1750
      : isRareDrop ? 5000 : 4200;

    const easing = isRareDrop
      ? 'cubic-bezier(0.08, 0.88, 0.14, 1)'
      : 'cubic-bezier(0.12, 0.82, 0.18, 1)';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (currentSpinId !== this.spinId) return;
        track.style.transition = `transform ${durationMs}ms ${easing}`;
        track.style.transform = `translateX(${targetOffset}px)`;
      });
    });

    this.startPointerTicks(durationMs);

    this.teaseTimeout = setTimeout(() => {
      if (currentSpinId !== this.spinId || !this.isSpinning) return;
      viewport?.classList.add('is-tease');
      if (isRareDrop && resultEl) {
        resultEl.textContent = `${prefixLabel}⚡ Сильный сигнал редкости... ждём остановку!`;
      }
    }, Math.round(durationMs * 0.7));

    let finished = false;
    const finishSpin = () => {
      if (finished || currentSpinId !== this.spinId) return;
      finished = true;
      clearTimeout(this.spinTimeout);
      clearTimeout(this.teaseTimeout);
      clearInterval(this.tickInterval);

      const winningSlot = track.children[winIndex];
      if (winningSlot) {
        this.revealSlotCard(winningSlot, wonCard, wonRarity);
        this.applyDropAnimation(winningSlot, wonRarity);
      }

      const badgePrefix =
        wonRarity.id === 'secret'
          ? '✦ СЕКРЕТ! '
          : wonRarity.id === 'mythic'
            ? '❖ МИФИКА! '
            : wonRarity.id === 'legendary'
              ? '★ ЛЕГЕНДАРКА! '
              : '';

      if (resultEl) {
        resultEl.innerHTML = `
          <span>${prefixLabel}${badgePrefix}[<strong>${wonRarity.label}</strong>]: <strong>${wonCard.name}</strong> — ${wonCard.ability}</span>
        `;
      }

      this.onCardWon?.(wonCard);
      onComplete?.(wonCard, wonRarity);
    };

    track.addEventListener('transitionend', finishSpin, { once: true });
    this.spinTimeout = setTimeout(finishSpin, durationMs + 200);
  }

  startSpin() {
    if (this.isSpinning || !this.activeCase || !this.modal) return;

    const count = Math.max(1, Math.min(10, Number(this.spinCount) || 1));
    const totalCost = this.activeCase.price * count;
    const resultEl = this.modal.querySelector('[data-result-text]');
    const spinBtn = this.modal.querySelector('[data-spin-btn]');
    const currentGold = this.getGold();

    if (currentGold < totalCost) {
      if (resultEl) {
        resultEl.textContent = `Недостаточно золота (нужно ${totalCost}, у тебя ${currentGold}).`;
      }
      return;
    }

    this.spendGold(totalCost);
    this.isSpinning = true;
    this.syncQuantityUI();
    if (spinBtn) spinBtn.disabled = true;

    const multiGrid = this.modal.querySelector('[data-multi-drop-grid]');
    if (multiGrid && count > 1) {
      multiGrid.innerHTML = '';
      multiGrid.style.display = 'grid';
    }

    if (count === 1) {
      this.batchQueue = null;
      const wonCard = rollCardFromCase(this.activeCase);
      this.runSingleReelSpin({
        wonCard,
        batchMeta: null,
        onComplete: () => {
          this.isSpinning = false;
          this.syncQuantityUI();
          if (spinBtn) spinBtn.disabled = false;
        }
      });
      return;
    }

    const queueCards = Array.from({ length: count }, () => rollCardFromCase(this.activeCase));
    this.batchQueue = {
      cards: queueCards,
      currentIndex: 0,
      totalCost
    };

    const stepBatch = () => {
      if (!this.batchQueue || !this.isSpinning) return;
      const { cards, currentIndex, totalCost: cost } = this.batchQueue;

      if (currentIndex >= cards.length) {
        this.batchQueue = null;
        this.isSpinning = false;
        this.syncQuantityUI();
        if (spinBtn) spinBtn.disabled = false;
        if (resultEl) {
          resultEl.innerHTML = `
            <span>Готово! Все <strong>${cards.length}</strong> прокрутов завершены за <strong>${cost}</strong> золота.</span>
          `;
        }
        return;
      }

      const card = cards[currentIndex];
      this.runSingleReelSpin({
        wonCard: card,
        batchMeta: { index: currentIndex, total: cards.length },
        onComplete: () => {
          if (!this.batchQueue || !this.isSpinning) return;
          this.appendCardToBatchGrid(card, currentIndex, cards.length);
          this.batchQueue.currentIndex += 1;

          const pauseMs = currentIndex + 1 < cards.length ? 420 : 120;
          this.nextBatchTimeout = setTimeout(stepBatch, pauseMs);
        }
      });
    };

    stepBatch();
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