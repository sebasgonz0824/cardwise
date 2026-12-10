'use strict';
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
const options = categories.map(key => new Option(key,key));
$('filter').append(...options.map(option => option.cloneNode(true)));
let files = [], transactions = [], totals = {}, lastImport = '', usingDemo = false;
function changePage() {
  const requested = location.hash.slice(1);
  const current = transactions.length && ['review','matches'].includes(requested) ? requested : 'upload';
  for (const section of document.querySelectorAll('.view')) section.hidden = section.id !== current;
  for (const link of document.querySelectorAll('[data-step]')) {
    if (link.dataset.step === current) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
    link.setAttribute('aria-disabled',String(!transactions.length && link.dataset.step !== 'upload'));
  }
  if (current === 'review') renderReview();
  if (current === 'matches') {
    if (!$('months').checkValidity()) { location.hash = 'review'; return; }
    renderMatches();
  }
  window.scrollTo(0,0);
}
for (const link of document.querySelectorAll('[data-step]')) link.addEventListener('click',event => {
  if (link.getAttribute('aria-disabled') === 'true') event.preventDefault();
});
function selectFiles(selected) {
  files = [...selected];
  $('file-list').textContent = files.map(file => file.name).join(', ');
  $('upload-status').textContent = '';
}
$('files').addEventListener('change',event => selectFiles(event.target.files));
for (const name of ['dragenter','dragover']) $('drop').addEventListener(name,event => {event.preventDefault();$('drop').classList.add('hot');});
$('drop').addEventListener('dragleave',() => $('drop').classList.remove('hot'));
$('drop').addEventListener('drop',event => {
  event.preventDefault();
  $('drop').classList.remove('hot');
  selectFiles(event.dataTransfer.files);
});
async function analyze(demo) {
  $('upload-status').textContent = 'Reading CSV files…';
  $('analyze').disabled = $('demo').disabled = true;
  try {
    if (!demo && !files.length) throw Error('Choose at least one CSV file.');
    const sources = demo ? [{name:'Sample data',text:async () => {
      const result = await fetch('./sample.csv');
      if (!result.ok) throw Error('Sample data could not be loaded.');
      return result.text();
    }}] : files;
    const results = [], errors = [];
    for (const source of sources) {
      try {
        if (source.size > 5e6) throw Error('File exceeds 5 MB.');
        results.push(importCSV(await source.text(),demo ? 'positive' : $('sign').value));
      } catch (error) { errors.push(source.name + ' — ' + error.message); }
    }
    const rows = results.flatMap(result => result.data);
    if (!rows.length) throw Error(errors.join(' ') || 'No valid transactions found.');
    transactions = rows;
    usingDemo = demo;
    const dates = new Set(rows.map(row => new Date(row.date)).filter(date => !Number.isNaN(+date)).map(date => date.getFullYear() * 12 + date.getMonth()));
    $('months').value = Math.max(1,Math.min(36,dates.size));
    $('filter').value = '';
    lastImport = [rows.length + ' rows imported.', results.reduce((sum,result) => sum + result.skipped,0) + ' invalid rows skipped.',...errors].join(' ');
    $('upload-status').textContent = '';
    location.hash = 'review';
  } catch (error) { $('upload-status').textContent = error.message; }
  finally { $('analyze').disabled = $('demo').disabled = false; }
}
function renderTotals() {
  totals = Object.fromEntries(categories.map(key => [key,0]));
  for (const row of transactions) totals[row.category] += row.amount;
  const entries = Object.entries(totals).filter(([key,value]) => key !== 'Excluded' && value > 0).sort((a,b) => b[1] - a[1]);
  const spend = entries.reduce((sum,[,amount]) => sum + amount,0);
  const months = Number($('months').value);
  $('summary').innerHTML = [
    ['Included spending',money(spend)],
    ['Estimated annual spending',$('months').checkValidity() ? money(spend * 12 / months) : '—'],
    ['Included transactions',transactions.filter(row => row.category !== 'Excluded').length]
  ].map(([key,amount]) => '<div>' + key + '<strong>' + amount + '</strong></div>').join('');
  $('categories').innerHTML = entries.map(([key, amount]) => `
    <button type="button" class="category" data-category="${key}">
      <span class="category-name">${key}</span>
      <strong>${money(amount)}</strong>
      <meter min="0" max="${spend}" value="${amount}" aria-hidden="true"></meter>
    </button>
  `).join('') || '<p>No eligible spending yet.</p>';
}
$('categories').addEventListener('click',event => {
  const category = event.target.closest('[data-category]')?.dataset.category;
  if (category) { $('filter').value = category; renderTransactions(); $('filter').focus(); }
});
function renderTransactions() {
  const rows = document.createDocumentFragment();
  const filter = $('filter').value;
  for (const transaction of transactions) {
    if (filter && transaction.category !== filter) continue;
    const row = document.createElement('tr');
    for (const value of [transaction.date,transaction.description,money(transaction.amount)]) row.insertCell().textContent = value;
    const select = document.createElement('select');
    select.setAttribute('aria-label','Category for ' + transaction.description);
    select.append(...options.map(option => option.cloneNode(true)));
    select.value = transaction.category;
    select.addEventListener('change',() => {
      transaction.category = select.value;
      renderTotals();
      if (filter) renderTransactions();
    });
    row.insertCell().append(select);
    rows.append(row);
  }
  $('transactions').replaceChildren(rows);
}
function renderReview() {
  $('import-summary').textContent = lastImport;
  renderTotals();
  renderTransactions();
}
function renderMatches() {
  renderTotals();
  $('match-intro').textContent = (usingDemo ? 'Sample results for ' : 'Estimated yearly rewards from ') + $('months').value + ' month(s) of activity, across ' + catalog.length + ' cards.';
  const matches = rank(totals,Number($('months').value),catalog).filter(card => !$('no-fee').checked || !card.fee);
  if (!matches[0]?.gross) { $('cards').textContent = 'Add eligible spending on the review screen to see matches.'; return; }
  const podiumSize = 3;
  const renderCard = (card, place) => {
    const art = card.image ? '<img class="card-art" src="' + card.image + '" alt="' + card.name + ' card">' : '';
    const fallback = '<div class="card-art card-fallback"' + (card.image ? ' hidden' : '') + '>' + card.name + '</div>';
    const fit = card.breakdown.slice(0,2).map(item => item.key).join(' and ');
    const rewardLines = Object.entries(card.rates).map(([key,rate]) => '<li>' + rate * 100 + '% ' + key + (card.caps?.[key] ? ' on first ' + money(card.caps[key]) + '/yr' : '') + '</li>').join('');
    const rankLabel = place === 1 ? 'Top estimated match' : place === 2 ? 'Second place' : 'Third place';
    const badge = place ? '<div class="podium-badge"><span aria-hidden="true">' + place + '</span>' + rankLabel + '</div>' : '';
    return '<article class="match"' + (place ? ' data-place="' + place + '"' : '') + '>' + badge +
      art + fallback + '<h3>' + card.name + '</h3><div class="net">' + money(card.net) + ' <span>/ yr net</span></div>' +
      '<p>' + money(card.gross) + ' gross rewards · ' + money(card.fee) + ' annual fee</p>' +
      '<p><strong>Largest rewards:</strong> ' + fit + '</p><ul>' + rewardLines + '<li>' + card.base * 100 + '% base rewards</li></ul>' +
      '<a href="' + card.source + '" target="_blank" rel="noopener noreferrer">View card terms</a></article>';
  };
  const leaders = matches.slice(0,podiumSize);
  const remaining = matches.slice(podiumSize);
  const podium = '<section aria-labelledby="podium-title"><h2 id="podium-title">Top card matches</h2>' +
    '<div class="podium">' + leaders.map((card,index) => renderCard(card,index + 1)).join('') + '</div></section>';
  const otherCards = remaining.length ? '<section class="other-matches" aria-labelledby="other-matches-title">' +
    '<h2 id="other-matches-title">Other card matches</h2><div class="matches">' +
    remaining.map(card => renderCard(card)).join('') + '</div></section>' : '';
  $('cards').innerHTML = podium + otherCards;
  for (const img of $('cards').querySelectorAll('img')) {
    const fallback = () => {img.hidden = true;img.nextElementSibling.hidden = false;};
    img.addEventListener('error',fallback);
    if (img.complete && !img.naturalWidth) fallback();
  }
}
$('analyze').onclick = () => analyze(false);
$('demo').onclick = () => analyze(true);
$('months').oninput = renderTotals;
$('filter').onchange = renderTransactions;
$('no-fee').onchange = renderMatches;
$('match-button').onclick = () => {if ($('months').reportValidity()) location.hash = 'matches';};
window.addEventListener('hashchange',changePage);
changePage();
