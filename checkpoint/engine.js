'use strict';
function parseCSV(s){let rows=[],row=[],field='',quoted=false;for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===','){row.push(field);field='';}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field='';}else field+=c;}if(quoted)throw Error('Unclosed quoted CSV field.');row.push(field);if(row.some(x=>x.trim()))rows.push(row);return rows;}
const rules = {
  'Dining': /dining|restaurants?|cheesecake factory|coffee|cafe|pizza|chipotle|mcdonald|starbucks|doordash|uber eats|chick.fil|taco|panera|grubhub|dunkin|burger|wendy|shake shack|toasttab|pollo tropical/,
  'Groceries': /grocer|supermarket|publix|aldi|kroger|trader joe|whole foods|winn.dixie|sprouts|safeway|instacart|sedano/,
  'Gas': /chevron|\bshell\b|exxon|gas station|fuel|speedway|racetrac|wawa|sunoco|mobil gas|circle k|\bpump\b/,
  'Warehouse clubs': /costco|sam.s club|bj.s wholesale|warehouse club/,
  'Airfare': /airline|delta air|jetblue|southwest air|spirit air|united air|frontier air|airfare|avianca/,
  'Hotels': /hotel|airbnb|vrbo|marriott|hilton|hyatt|hostel|lodging/,
  'Transit & rideshare': /\buber\b|\blyft\b|parking|sunpass|e.pass toll|commuter|transit|train fare|toll road/,
  'Other travel': /car rental|rental car|enterprise rent|\bhertz\b|cruise|expedia|travel agency|^travel$/,
  'Online retail': /amazon|amzn|etsy|ebay|online retail|online shopping|shopify|\.com order/,
  'In-store retail': /target|walmart|shopping|best buy|marshalls|tj maxx|home depot|ikea|retail|clothing/,
  'Streaming': /netflix|spotify|hulu|disney\+|apple music|youtube premium|streaming|max\.com|paramount\+/,
  'Entertainment': /ticketmaster|cinema|movie theater|entertainment|amc theatre|regal cinema|universal orlando|theme park|seatgeek/,
  'Drugstores': /drugstore|pharmacy|walgreens|\bcvs\b|rite aid/,
  'Health & fitness': /gym|fitness|health|dental|doctor|medical|planet fitness|anytime fitness|hospital|urgent care/,
  'Internet & phone': /internet|comcast|xfinity|spectrum|verizon|at&t|t.mobile|cellular|phone service/,
  'Utilities': /utilities|utility|electric|duke energy|water bill|ouc|power bill|gas bill/,
  'Insurance': /insurance|geico|state farm|progressive ins|allstate/,
  'Auto services': /auto repair|car wash|oil change|tire|autozone|advance auto|jiffy lube|mechanic/,
  'Education': /education|tuition|university|college|coursera|udemy/,
  'Housing': /rent payment|apartment rent|mortgage|housing/,
  'Personal care': /salon|barber|spa|nail studio|personal care/,
};
const categories = [...Object.keys(rules), 'Other', 'Excluded'];
function classify(description, bankCategory = '') {
  const normalized = description.toLowerCase().replace(/[_*]/g,' ');
  if (/\b(transfer|payroll|deposit|refund|reversal|atm|withdrawal|zelle|venmo)\b|card payment|payment thank you|autopay|interest charge|annual membership fee/.test(normalized)) return 'Excluded';
  for (const key of ['Streaming','Dining','Gas',...Object.keys(rules)]) {
    if (rules[key].test(normalized)) return key;
  }
  return Object.keys(rules).find(key => rules[key].test(bankCategory.trim().toLowerCase())) || 'Other';
}
function importCSV(content, sign) {
  const rows = parseCSV(content.replace(/^\uFEFF/,''));
  const headers = (rows.shift() || []).map(v => v.toLowerCase().replace(/[^a-z0-9]/g,''));
  const index = (...names) => names.map(name => headers.indexOf(name)).find(i => i >= 0) ?? -1;
  const date = index('transactiondate','transdate','date','postingdate','postdate','posteddate');
  const amount = index('amount','transactionamount');
  const debit = index('debit','withdrawal');
  const bank = index('category','merchantcategory','spendingcategory');
  const type = index('type','transactiontype');
  const description = index('description','merchant','merchantname','name','transactiondescription','memo','payee','details','transactiondetails');
  if (date < 0 || description < 0 || (amount < 0 && debit < 0)) throw Error('Expected date, description, and amount or debit columns.');
  const infoIndexes = headers.map((name,i) => /merchant|description|memo|payee|details|location|city|state/.test(name) ? i : -1).filter(i => i >= 0);
  let skipped = 0;
  const data = [];
  for (const row of rows) {
    const raw = row[amount >= 0 ? amount : debit]?.trim();
    const value = Number(raw?.replace(/[$,]/g,'').replace(/^\((.*)\)$/,'-$1'));
    if (!value || !Number.isFinite(value) || !row[date] || !row[description]) { skipped++; continue; }
    const kind = row[type]?.trim().toLowerCase() || '';
    const purchase = /^(sale|purchase|debit)$/.test(kind) || (!/payment|return|refund|credit|transfer|fee|adjustment/.test(kind) && (amount < 0 || (sign === 'negative' ? value < 0 : value > 0)));
    const details = [...new Set([row[description],...infoIndexes.map(i => row[i])].filter(Boolean))].join(' · ');
    data.push({date:row[date], description:details, amount:Math.abs(value), category:purchase ? classify(details,row[bank] || '') : 'Excluded'});
  }
  return {data,skipped};
}
function rank(totals, months, catalog) {
  return catalog.map(card => {
    const breakdown = Object.entries(totals).filter(([key, amount]) => key !== 'Excluded' && amount > 0).map(([key, amount]) => {
      const annual = amount * 12 / months;
      const rate = card.rates[key] ?? card.base;
      const qualifying = Math.min(annual,card.caps?.[key] ?? Infinity);
      return {key, amount:qualifying * rate + (annual - qualifying) * card.base};
    }).sort((a,b) => b.amount - a.amount);
    const gross = breakdown.reduce((sum,item) => sum + item.amount,0);
    return {...card, breakdown, gross, net:gross - card.fee};
  }).sort((a,b) => b.net - a.net);
}
if (typeof module !== 'undefined') module.exports = {parseCSV,classify,importCSV,rank};
