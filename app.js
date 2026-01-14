const views = {
  dashboard: document.getElementById('view-dashboard'),
  play: document.getElementById('view-play'),
  history: document.getElementById('view-history'),
  fairness: document.getElementById('view-fairness'),
};

const navButtons = Array.from(document.querySelectorAll('[data-nav]'));
const bottomNavButtons = Array.from(document.querySelectorAll('.bottomnav .navbtn'));

function showView(name){
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('active', k === name));
  bottomNavButtons.forEach(b => b.classList.toggle('active', b.dataset.nav === name));
  window.location.hash = name;
}

navButtons.forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.nav)));

window.addEventListener('hashchange', () => {
  const name = (window.location.hash || '#dashboard').slice(1);
  if(views[name]) showView(name);
});

showView((window.location.hash || '#dashboard').slice(1));

/* ===== Demo state ===== */
let round = 240;
let balance = 7350;
let totalSpins = 128;
let wins = 61;
let biggestWin = 2400;

const betCategory = document.getElementById('betCategory');
const betType = document.getElementById('betType');
const betAmount = document.getElementById('betAmount');
const payoutMult = document.getElementById('payoutMult');
const oddsPct = document.getElementById('oddsPct');

const wheel = document.getElementById('wheel');
const spinBtn = document.getElementById('spinBtn');
const toast = document.getElementById('toast');
const lastNumber = document.getElementById('lastNumber');
const lastTag = document.getElementById('lastTag');

const recentRows = document.getElementById('recentRows');
const historyRows = document.getElementById('historyRows');
const seedBtn = document.getElementById('seedBtn');

const statSpins = document.getElementById('statSpins');
const statWinRate = document.getElementById('statWinRate');
const statBigWin = document.getElementById('statBigWin');
const statBal = document.getElementById('statBal');

const maxBtn = document.getElementById('maxBtn');

const BETS = {
  color: [
    { id: 'Red', label:'Red', mult:2, odds:50, tag: 'RED' },
    { id: 'Black', label:'Black', mult:2, odds:50, tag: 'BLACK' },
  ],
  parity: [
    { id: 'Odd', label:'Odd', mult:2, odds:50, tag: 'ODD' },
    { id: 'Even', label:'Even', mult:2, odds:50, tag: 'EVEN' },
  ],
  combo: [
    { id: 'RedOdd', label:'Red + Odd', mult:4, odds:25, tag: 'RED/ODD' },
    { id: 'RedEven', label:'Red + Even', mult:4, odds:25, tag: 'RED/EVEN' },
    { id: 'BlackOdd', label:'Black + Odd', mult:4, odds:25, tag: 'BLACK/ODD' },
    { id: 'BlackEven', label:'Black + Even', mult:4, odds:25, tag: 'BLACK/EVEN' },
  ],
};

function populateBetTypes(){
  const cat = betCategory.value;
  betType.innerHTML = '';
  BETS[cat].forEach((b, i) => {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = b.label;
    betType.appendChild(opt);
  });
  betType.value = BETS[cat][0].id;
  updateBetMeta();
}

function currentBet(){
  const cat = betCategory.value;
  return BETS[cat].find(b => b.id === betType.value);
}

function updateBetMeta(){
  const b = currentBet();
  payoutMult.textContent = String(b.mult);
  oddsPct.textContent = String(b.odds);
}

betCategory.addEventListener('change', populateBetTypes);
betType.addEventListener('change', updateBetMeta);

maxBtn.addEventListener('click', () => {
  betAmount.value = String(Math.max(1, Math.floor(balance)));
});

function toastMsg(msg){
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2200);
}

/* ===== Wheel math =====
Wheel slots: 1..20, alternating starting 1=Red.
Pointer is at 0deg (top). We rotate wheel so desired slot lands at top.
Each slot is 360/20 = 18deg. We'll target center of slot.
*/
const SLOT_DEG = 360 / 20;
let spinning = false;
let wheelAngle = 0;

function traits(num){
  const isRed = (num % 2 === 1);
  const isOdd = (num % 2 === 1);
  return { isRed, isOdd, color: isRed ? 'Red' : 'Black', parity: isOdd ? 'Odd' : 'Even' };
}

function winsBet(betId, num){
  const t = traits(num);
  switch(betId){
    case 'Red': return t.color === 'Red';
    case 'Black': return t.color === 'Black';
    case 'Odd': return t.parity === 'Odd';
    case 'Even': return t.parity === 'Even';
    case 'RedOdd': return t.color === 'Red' && t.parity === 'Odd';
    case 'RedEven': return t.color === 'Red' && t.parity === 'Even';
    case 'BlackOdd': return t.color === 'Black' && t.parity === 'Odd';
    case 'BlackEven': return t.color === 'Black' && t.parity === 'Even';
    default: return false;
  }
}

function renderStats(){
  statSpins.textContent = String(totalSpins);
  statBal.textContent = String(Math.max(0, Math.floor(balance)));
  statBigWin.textContent = String(biggestWin);
  const rate = totalSpins ? Math.round((wins / totalSpins) * 100) : 0;
  statWinRate.textContent = String(rate);
}

function addHistoryRow({roundId, betLabel, wager, result, payout, won}){
  const tr1 = document.createElement('div');
  tr1.className = 'tr';
  tr1.innerHTML = `<div class="mono">${roundId}</div>
    <div>${betLabel}</div>
    <div class="mono">${result}</div>
    <div class="mono" style="justify-self:end">${payout}</div>`;
  historyRows.prepend(tr1);

  const tr2 = document.createElement('div');
  tr2.className = 'tr';
  tr2.innerHTML = `<div class="mono">${roundId}</div>
    <div>${betLabel}</div>
    <div class="mono">${wager} TSG</div>
    <div class="badge ${won ? 'good':'bad'}">${won ? 'Won':'Lost'}</div>`;
  recentRows.prepend(tr2);

  // keep short
  while(recentRows.children.length > 5) recentRows.removeChild(recentRows.lastChild);
  while(historyRows.children.length > 20) historyRows.removeChild(historyRows.lastChild);
}

function seedDemo(){
  recentRows.innerHTML = '';
  historyRows.innerHTML = '';
  const demoBets = [...BETS.color, ...BETS.parity, ...BETS.combo];
  for(let i=0;i<8;i++){
    const rId = round - i;
    const b = demoBets[Math.floor(Math.random()*demoBets.length)];
    const wager = [50,75,100,150,200,300][Math.floor(Math.random()*6)];
    const result = (Math.floor(Math.random()*20) + 1);
    const won = winsBet(b.id, result);
    const payout = won ? wager * b.mult : 0;
    addHistoryRow({
      roundId: rId,
      betLabel: b.label,
      wager,
      result: `${result} • ${traits(result).color}/${traits(result).parity}`,
      payout: won ? `${payout} TSG` : '—',
      won
    });
  }
}
seedBtn.addEventListener('click', () => {
  seedDemo();
  toastMsg('Demo history refreshed');
});

populateBetTypes();
seedDemo();
renderStats();

spinBtn.addEventListener('click', async () => {
  if(spinning) return;
  const wager = Math.max(1, Number(betAmount.value || 0));
  if(wager > balance){
    toastMsg('Insufficient TSG balance (demo). Tap Max or lower amount.');
    return;
  }
  const b = currentBet();

  spinning = true;
  spinBtn.disabled = true;
  toastMsg('Spinning… (demo animation)');

  // pick result
  const result = (Math.floor(Math.random()*20) + 1);

  // compute target rotation:
  // slot index: 1..20. We'll put its center at top (0deg).
  // if slot 1 starts at 0..18deg, its center is 9deg.
  // slot k center = (k-1)*18 + 9
  const centerDeg = (result - 1) * SLOT_DEG + (SLOT_DEG/2);
  // to bring centerDeg to top, wheel needs to rotate so that centerDeg becomes 0:
  // rotation = -(centerDeg) + full spins + some extra
  const fullSpins = 4 + Math.floor(Math.random()*3); // 4-6 spins
  const target = (fullSpins * 360) - centerDeg;

  wheelAngle += target;
  wheel.style.transition = 'transform 3.1s cubic-bezier(.12,.85,.14,1)';
  wheel.style.transform = `rotate(${wheelAngle}deg)`;

  // wait for animation
  await new Promise(r => setTimeout(r, 3200));

  const won = winsBet(b.id, result);
  const payout = won ? wager * b.mult : 0;

  // update demo stats
  round += 1;
  totalSpins += 1;
  if(won){
    wins += 1;
    balance += (payout - wager); // stake already "spent"
    if(payout > biggestWin) biggestWin = payout;
  }else{
    balance -= wager;
  }
  renderStats();

  lastNumber.textContent = String(result);
  lastTag.textContent = `${traits(result).color} / ${traits(result).parity}`;

  addHistoryRow({
    roundId: round,
    betLabel: b.label,
    wager,
    result: `${result} • ${traits(result).color}/${traits(result).parity}`,
    payout: won ? `${payout} TSG` : '—',
    won
  });

  toastMsg(won ? `Win! +${payout} TSG payout (demo)` : 'No win this time (demo)');
  spinning = false;
  spinBtn.disabled = false;
});

