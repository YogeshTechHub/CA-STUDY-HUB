(() => {
  const dialog = document.querySelector('#study-dialog');
  const body = document.querySelector('#dialog-body');
  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }
  function button(label, action) {
    const node = element('button', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function open(title) {
    body.replaceChildren(element('h2', title));
    dialog.setAttribute('aria-label', title);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function copyContent(card, selector) {
    const copy = card.querySelector(selector).cloneNode(true);
    copy.removeAttribute('class');
    return copy;
  }
  document.querySelector('#close-dialog').onclick = () => dialog.close();
  document.querySelector('#resume-study').onclick = () => jumpTo(completionOrder().at(-1));
  document.querySelector('#restart-reading').onclick = () => {
    if (!confirm('Clear completion ticks and your reading bookmark? Your stars and personal notes will be kept.')) return;
    studyState.completed = {};
    studyState.completionOrder = [];
    saveState();
    updateDashboard();
    jumpTo('card-1');
  };
  const pairs = [[8,9],[11,12]];
  for (const pair of pairs) {
    const cards = pair.map(n => document.getElementById('card-' + n));
    for (const card of cards) {
      card.querySelector('.question-details').append(button('Compare these cases', () => {
        open('Which fact changes the answer?');
        const grid = element('div', '');
        grid.className = 'case-pair';
        const answers = [];
        for (const item of cards) {
          const section = element('section', '');
          section.append(element('h3', item.querySelector('.card-title').textContent));
          const facts = copyContent(item,'.question-details');
          facts.querySelectorAll('button').forEach(node => node.remove());
          section.append(facts);
          const answer = copyContent(item,'.revision-core-content');
          answer.hidden = true;
          answers.push(answer);
          section.append(answer);
          grid.append(section);
        }
        const reveal = button('Reveal both conclusions', () => {
          answers.forEach(node => node.hidden = false);
          reveal.hidden = true;
        });
        body.append(grid,reveal);
      }));
      card.querySelector('.question-details button:last-child').classList.add('compare-case');
    }
  }
  document.querySelector('#star-practice').onclick = () => {
    const queue = [...document.querySelectorAll('.card')].filter(card => studyState.revision[card.id]);
    const started = queue.length;
    function show() {
      const card = queue[0];
      open(card ? card.querySelector('.card-title').textContent : 'Starred practice');
      if (!card) {
        body.append(element('p', started ? 'Session complete.' : 'Star a topic to practise it here.'));
        return;
      }
      body.append(element('p', queue.length + ' remaining'));
      const facts = card.querySelector('.question-details');
      if (facts) {
        const copy = copyContent(card,'.question-details');
        copy.querySelectorAll('button').forEach(node => node.remove());
        body.append(copy);
      } else body.append(element('p','Recall the rule, conditions and exceptions.'));
      const reveal = button('Show answer', () => {
        reveal.remove();
        body.append(copyContent(card,'.revision-core-content'));
        const working = card.querySelector('.solution .calculation-workings');
        if (working) {
          const details = element('details', '');
          details.append(element('summary', 'View working'), copyContent(card,'.calculation-workings'));
          body.append(details);
        }
        for (const label of ['Got it','Ask again']) {
          body.append(button(label, () => {
            queue.shift();
            if (label === 'Ask again') queue.push(card);
            show();
          }));
        }
      });
      body.append(reveal);
    }
    show();
  };

  // Floating topic index stays within reach while reading long topics.
  const topicMenu = element('section', '');
  topicMenu.id = 'floating-topic-menu';
  topicMenu.setAttribute('popover', 'auto');
  topicMenu.setAttribute('aria-labelledby', 'floating-topic-title');

  const topicTrigger = button('☷', () => {
    if (!topicMenu.matches(':popover-open')) {
      topicSearch.value = '';
      updateTopicResults();
      topicList.scrollTop = 0;
    }
  });
  topicTrigger.id = 'floating-topic-trigger';
  topicTrigger.title = 'Browse topics';
  topicTrigger.setAttribute('aria-label', 'Browse topics');
  topicTrigger.setAttribute('popovertarget', topicMenu.id);

  const topicHeading = element('h2', 'Jump to topic');
  topicHeading.id = 'floating-topic-title';
  const closeTopics = button('×', () => topicMenu.hidePopover());
  closeTopics.setAttribute('aria-label', 'Close topics');
  const topicHeader = element('div', '');
  topicHeader.className = 'floating-topic-header';
  topicHeader.append(topicHeading, closeTopics);

  const topicSearch = element('input', '');
  topicSearch.type = 'search';
  topicSearch.placeholder = 'Search by topic or number';
  topicSearch.setAttribute('aria-label', 'Search topics');
  topicSearch.autocomplete = 'off';

  const topicList = element('ul', '');
  const noTopics = element('p', 'No matching topics.');
  noTopics.setAttribute('role', 'status');
  noTopics.hidden = true;
  const topics = [...document.querySelectorAll('#topic-index option[value^="card-"]')].map(option => {
    const row = element('li', '');
    row.append(button(option.textContent, () => {
      topicMenu.hidePopover();
      jumpTo(option.value);
    }));
    topicList.append(row);
    return {row, title: option.textContent.toLowerCase(), number: option.value.slice(5)};
  });

  function updateTopicResults() {
    const query = topicSearch.value.trim().toLowerCase();
    const number = query.match(/^(?:topic\s+)?(\d+)\.?$/)?.[1];
    for (const topic of topics) {
      topic.row.hidden = number ? topic.number !== number : !topic.title.includes(query);
    }
    noTopics.hidden = topics.some(topic => !topic.row.hidden);
  }
  topicSearch.addEventListener('input', () => {
    updateTopicResults();
    topicList.scrollTop = 0;
  });
  topicSearch.addEventListener('keydown', event => {
    if (event.key === 'Enter') topicList.querySelector('li:not([hidden]) button')?.click();
  });

  const topicStyles = element('style', `
    #floating-topic-trigger {
      position: fixed;
      left: max(.8rem, env(safe-area-inset-left));
      bottom: max(.8rem, env(safe-area-inset-bottom));
      z-index: 21;
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      padding: 0;
      border: 1px solid var(--theory-border, #0284c7);
      border-radius: 50%;
      background: var(--bg-card, Canvas);
      color: var(--theory-ink, CanvasText);
      font: 700 24px/1 system-ui, sans-serif;
      box-shadow: 0 2px 10px #0003;
      cursor: pointer;
    }
    #floating-topic-menu {
      position: fixed;
      inset: auto auto max(4.25rem, calc(env(safe-area-inset-bottom) + 3.5rem)) max(.8rem, env(safe-area-inset-left));
      margin: 0;
      padding: .75rem;
      width: min(25rem, calc(100vw - 2rem));
      max-height: min(30rem, calc(100dvh - 5rem));
      overflow: auto;
      border: 1px solid var(--theory-border, #0284c7);
      border-radius: .75rem;
      background: var(--bg-card, Canvas);
      color: var(--text-main, CanvasText);
      box-shadow: 0 6px 24px #0003;
    }
    #floating-topic-menu:popover-open { display: flex; flex-direction: column; gap: .5rem; }
    .floating-topic-header { display: flex; align-items: center; justify-content: space-between; }
    .floating-topic-header h2 { font-size: 1rem; }
    #floating-topic-menu input {
      width: 100%;
      padding: .55rem .65rem;
      border: 1px solid var(--theory-border, #0284c7);
      border-radius: .4rem;
      font: inherit;
      font-size: 1rem;
      background: var(--bg-surface, Canvas);
      color: inherit;
    }
    #floating-topic-menu ul { list-style: none; overflow: auto; min-height: 0; overscroll-behavior: contain; }
    #floating-topic-menu li + li { border-top: 1px solid var(--border-color, #8885); }
    #floating-topic-menu button {
      padding: .55rem .45rem;
      background: transparent;
      border: 0;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    #floating-topic-menu li button { width: 100%; min-height: 44px; }
    #floating-topic-menu button:hover { background: var(--bg-surface, #8882); }
    #floating-topic-menu button:focus-visible { outline: 2px solid var(--theory-border, #0284c7); outline-offset: -2px; }
  `);
  if (typeof topicMenu.showPopover === 'function') {
    topicMenu.append(topicHeader, topicSearch, topicList, noTopics);
    document.head.append(topicStyles);
    document.body.append(topicTrigger, topicMenu);
  }
})();
