const awardsSection = document.getElementById('sec-awards');

if (awardsSection) {
  const awardCards = [...awardsSection.querySelectorAll('.casa-award')];
  const ceremonyButton = document.getElementById('awards-ceremony-toggle');
  const allButton = document.getElementById('awards-toggle-all');
  const status = document.getElementById('awards-live-status');
  const progress = document.getElementById('awards-progress');
  const progressBar = document.getElementById('awards-progress-bar');
  const progressLabel = document.getElementById('awards-progress-label');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealTimers = new Set();

  awardCards.forEach((card, index) => {
    card.style.setProperty('--award-delay', `${Math.min(index, 5) * 75}ms`);
  });

  const updateRevealProgress = () => {
    const revealed = awardCards.filter(card => card.open).length;
    const total = awardCards.length;
    const percentage = total ? Math.round((revealed / total) * 100) : 0;
    progress?.setAttribute('aria-valuenow', String(revealed));
    if (progressBar) progressBar.style.width = `${percentage}%`;
    if (progressLabel) progressLabel.textContent = `${revealed} de ${total} prêmios revelados`;
  };

  const syncAllButton = () => {
    const allOpen = awardCards.length > 0 && awardCards.every(card => card.open);
    if (allButton) {
      allButton.setAttribute('aria-expanded', String(allOpen));
      allButton.innerHTML = allOpen
        ? '<span aria-hidden="true">−</span> Fechar todos'
        : '<span aria-hidden="true">＋</span> Abrir todos';
    }
    updateRevealProgress();
  };

  awardCards.forEach(card => card.addEventListener('toggle', syncAllButton));
  syncAllButton();

  allButton?.addEventListener('click', () => {
    const shouldOpen = revealTimers.size > 0 ? false : !awardCards.every(card => card.open);
    revealTimers.forEach(timer => window.clearTimeout(timer));
    revealTimers.clear();

    awardCards.forEach((card, index) => {
      if (shouldOpen && !reducedMotion && index > 0) {
        const timer = window.setTimeout(() => {
          revealTimers.delete(timer);
          card.open = true;
        }, index * 75);
        revealTimers.add(timer);
      } else {
        card.open = shouldOpen;
      }
    });
    if (status) status.textContent = shouldOpen
      ? 'Todos os prêmios foram revelados.'
      : 'Os prêmios foram fechados.';
  });

  ceremonyButton?.addEventListener('click', () => {
    const isLive = awardsSection.classList.toggle('is-live');
    ceremonyButton.setAttribute('aria-pressed', String(isLive));
    ceremonyButton.innerHTML = isLive
      ? '<span aria-hidden="true">✦</span> Salão iluminado'
      : '<span aria-hidden="true">✧</span> Acender o salão';
    if (status) status.textContent = isLive
      ? 'A cerimônia está acesa. O troféu ganhou destaque.'
      : 'A iluminação especial foi desligada.';
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
    awardCards.forEach(card => observer.observe(card));
  } else {
    awardCards.forEach(card => card.classList.add('is-in-view'));
  }
}
