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
})();
