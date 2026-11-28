// Page templates. Each view takes the computed state `s` from main.js and returns
// an HTML string. No network, no inline code-loading handlers — controls are plain
// form elements wired up by main.js after render.

function viewDashboard(s) {
  const top = s.envelopes
    .filter((e) => e.id !== 'savings' && e.id !== 'buffer')
    .slice()
    .sort((a, b) => b.remaining - a.remaining)
    .slice(0, 5);
  const donutSlices = s.envelopes.filter((e) => e.spent > 0).map((e) => ({ label: e.name, value: e.spent }));
  const rows = top.map((e) => `
      <li class="env-row">
        <span class="env-name">${esc(e.name)}</span>
        <span class="env-bar"><span style="width:${pct(e.spent, e.planned)}%"></span></span>
        <span class="env-fig">${money(e.remaining)} left</span>
      </li>`).join('');
  return `
  <section class="hero">
    <p class="kicker">November 2026 · day 26 of 30 · ${esc(s.household.name)}</p>
    <h1>Every dollar has a job.</h1>
    <p class="lede">The Alvarez household runs on a zero-based plan: ${money0(s.income)} comes in,
    ${money0(s.income)} is assigned before the month starts, and nothing is left floating.</p>
    <div class="big-figure"><span class="big-label">Left to spend</span>
      <span class="big-number">${money(s.left)}</span>
      <span class="big-sub">of ${money0(s.income)} income · ${money(s.spent)} spent so far</span></div>
    <div class="month-progress"><span style="width:${pct(s.household.dayNow, s.household.monthDays)}%"></span></div>
    <p class="progress-note">${s.household.dayNow} of ${s.household.monthDays} days gone · savings rate ${s.savingsRate}% (target 15%)</p>
  </section>
  <div class="ledger-rule" aria-hidden="true"><span>§</span></div>
  <section class="cards">
    <div class="card"><span class="card-label">Income</span><span class="card-num">${money(s.income)}</span>
      <span class="card-sub">Maya ${money0(4200)} · Jordan ${money0(2450)} · other ${money0(200)}</span></div>
    <div class="card"><span class="card-label">Spent so far</span><span class="card-num">${money(s.spent)}</span>
      <span class="card-sub">${s.transactions.length} transactions, Nov 1–26</span></div>
    <div class="card"><span class="card-label">In the pots</span><span class="card-num">${money(s.potsTotal)}</span>
      <span class="card-sub">4 savings jars · <a href="#/goals">see the pots</a></span></div>
    <div class="card"><span class="card-label">Next bill due</span><span class="card-num">${money0(s.nextBill.amount)}</span>
      <span class="card-sub">${esc(s.nextBill.label)} · due ${esc(s.nextBill.due)}</span></div>
  </section>
  <section class="split">
    <div class="panel">
      <h2>Where the money went</h2>
      <canvas id="donut" class="donut" width="300" height="220" role="img"
        aria-label="Donut chart of November spending by envelope"></canvas>
      <ul class="legend">${donutSlices.map((d, i) => `<li><span class="swatch" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span>${esc(d.label)} · ${money(d.value)}</li>`).join('')}</ul>
    </div>
    <div class="panel">
      <h2>Most room left</h2>
      <ul class="env-list">${rows}</ul>
      <p class="panel-note">Buffer still holds ${money(s.bufferAvailable)} for surprises.
      <a href="#/plan">Open the plan</a> · <a href="#/spending">See every transaction</a></p>
      <h2>This week</h2>
      <p class="week-fig">${money(s.weekSpent)} <span>spent Nov 20–26</span></p>
      <p class="panel-note">Groceries, one physio visit, snacks, fuel and the weekly shop.</p>
    </div>
  </section>`;
}

function viewPlan(s) {
  const rows = s.envelopes.map((e) => `
      <li class="plan-row ${e.remaining < 0 ? 'over' : ''}">
        <label for="plan-${e.id}">${esc(e.name)}</label>
        <span class="plan-input">$<input id="plan-${e.id}" type="number" min="0" step="1"
          value="${e.planned}" data-envelope="${e.id}" inputmode="numeric"></span>
        <span class="plan-spent">spent ${money(e.spent)}</span>
        <span class="plan-left ${e.remaining < 0 ? 'over' : ''}">${e.remaining < 0 ? 'over by ' + money(-e.remaining) : money(e.remaining) + ' left'}</span>
      </li>`).join('');
  const assignClass = s.leftToAssign === 0 ? 'zero' : (s.leftToAssign > 0 ? 'under' : 'over');
  const assignText = s.leftToAssign === 0
    ? 'Every dollar has a job — the plan is balanced.'
    : (s.leftToAssign > 0 ? money(s.leftToAssign) + ' still needs a job.' : 'Over-assigned by ' + money(-s.leftToAssign) + ' — trim an envelope.');
  return `
  <section class="page-head">
    <p class="kicker">Zero-based plan · November 2026</p>
    <h1>The plan</h1>
    <p class="lede">Income is ${money(s.income)}. The twelve envelopes below must add up to exactly
    that. Change any planned amount and the meter below re-balances on the spot.</p>
  </section>
  <section class="assign-meter ${assignClass}">
    <span class="assign-label">Left to assign</span>
    <span class="assign-number">${money(s.leftToAssign)}</span>
    <span class="assign-note">${assignText}</span>
  </section>
  <section class="panel">
    <h2>Twelve envelopes, ${money0(s.planned)} planned</h2>
    <ul class="plan-list">${rows}</ul>
    <p class="panel-note">Tip: give the Buffer envelope whatever is left after the real jobs —
    it is the money that catches the surprises. <a href="#/spending">Check the spending log</a>
    to see what each envelope has actually cost.</p>
  </section>`;
}

function viewSpending(s) {
  const opts = s.envelopes.map((e) => `<option value="${e.id}" ${s.filter === e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
  const rows = s.visibleTx.map((t) => `
      <tr>
        <td data-label="Date">${shortDate(t.date)}</td>
        <td data-label="What">${esc(t.merchant)}</td>
        <td data-label="Envelope">${esc(s.envelopeName(t.envelope))}</td>
        <td data-label="Amount" class="num">${money(t.amount)}</td>
        <td><button class="link-btn" data-delete="${t.id}" type="button">Delete</button></td>
      </tr>`).join('');
  return `
  <section class="page-head">
    <p class="kicker">Spending log · November 2026</p>
    <h1>Spending</h1>
    <p class="lede">${s.transactions.length} transactions, ${money(s.spent)} spent.
    Adding an expense below updates the totals, the envelopes and the charts at once.</p>
  </section>
  <section class="panel">
    <h2>Add an expense</h2>
    <form id="add-expense" class="add-form">
      <label>Date <input type="date" name="date" value="2026-11-26" min="2026-11-01" max="2026-11-30" required></label>
      <label>Envelope <select name="envelope">${s.envelopes.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select></label>
      <label>What was it? <input type="text" name="merchant" placeholder="e.g. GreenMart" maxlength="60" required></label>
      <label>Amount $ <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button type="submit" class="btn">Add expense</button>
    </form>
    <p class="panel-note" id="add-note">New expenses are saved in this browser only.</p>
  </section>
  <section class="panel">
    <h2>All transactions <span class="count">(${s.visibleTx.length} shown)</span></h2>
    <div class="filters">
      <label>Envelope <select id="filter-envelope"><option value="all">All envelopes</option>${opts}</select></label>
      <label>Search <input id="filter-search" type="search" placeholder="Search merchant…" value="${esc(s.search)}"></label>
      <label>Sort <select id="filter-sort">
        <option value="date-desc" ${s.sort === 'date-desc' ? 'selected' : ''}>Newest first</option>
        <option value="date-asc" ${s.sort === 'date-asc' ? 'selected' : ''}>Oldest first</option>
        <option value="amount-desc" ${s.sort === 'amount-desc' ? 'selected' : ''}>Largest first</option>
        <option value="amount-asc" ${s.sort === 'amount-asc' ? 'selected' : ''}>Smallest first</option>
      </select></label>
    </div>
    <p class="panel-note" id="undo-note" hidden></p>
    <div class="table-wrap"><table class="tx">
      <thead><tr><th>Date</th><th>What</th><th>Envelope</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">Nothing matches — clear the search or pick another envelope.</td></tr>'}</tbody>
    </table></div>
  </section>`;
}

function viewGoals(s) {
  const cards = s.pots.map((p) => `
      <article class="pot">
        <h3>${esc(p.name)}</h3>
        <p class="pot-note">${esc(p.note)}</p>
        <p class="pot-fig"><strong>${money(p.saved)}</strong> of ${money(p.goal)} · ${pct(p.saved, p.goal)}%</p>
        <div class="pot-bar"><span style="width:${pct(p.saved, p.goal)}%"></span></div>
        <p class="pot-left">${money(p.goal - p.saved)} to go</p>
        <button class="btn small" type="button" data-pot="${p.id}" ${s.bufferAvailable < 25 ? 'disabled' : ''}>Add $25 from Buffer</button>
      </article>`).join('');
  return `
  <section class="page-head">
    <p class="kicker">Savings jars · November 2026</p>
    <h1>The pots</h1>
    <p class="lede">${money(s.potsTotal)} sits in four jars. “Add $25” moves money out of the
    Buffer envelope and into a pot — the Buffer figure drops by the same $25, so the books
    always balance.</p>
  </section>
  <section class="buffer-line">
    <span>Buffer available to move: <strong>${money(s.bufferAvailable)}</strong></span>
    <span>Buffer planned: ${money(s.bufferPlanned)} · already moved to pots: ${money(s.potMovedTotal)}</span>
  </section>
  <section class="pots">${cards}</section>
  <section class="panel">
    <h2>How the pots work</h2>
    <p>Each pot is a job for saved money, not a bank account. The Emergency fund is the
    first job: six months of rent, built $25 at a time from whatever the Buffer does not
    need. When a pot reaches its goal, the household picks the next job — it never just
    spends the pot.</p>
  </section>`;
}

function viewReview(s) {
  const insights = s.insights.map((x) => `
      <li><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></li>`).join('');
  const w = s.whatIf;
  return `
  <section class="page-head">
    <p class="kicker">Month-end review · November 2026</p>
    <h1>The review</h1>
    <p class="lede">Planned against actual, with four days still to go. The bars below are drawn
    from the same ledger as the plan and the spending log — nothing here is typed by hand.</p>
  </section>
  <section class="panel">
    <h2>Planned vs actual, by envelope</h2>
    <canvas id="bars" class="bars" width="900" height="380" role="img"
      aria-label="Bar chart of planned versus actual spending per envelope"></canvas>
    <p class="panel-note">Red bars are envelopes over plan. So far only the plan itself is over
    nowhere — every envelope is at or under its number.</p>
  </section>
  <section class="panel">
    <h2>What the month says</h2>
    <ul class="insights">${insights}</ul>
  </section>
  <section class="split">
    <div class="panel">
      <h2>What-if: one habit, one year</h2>
      <form id="whatif" class="whatif-form">
        <label>Pick a change
          <select name="habit">${s.whatIfOptions.map((o) => `<option value="${o.id}" ${w && w.id === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        </label>
        <button type="submit" class="btn">Work it out</button>
      </form>
      ${w ? `<p class="whatif-result"><strong>${esc(w.label)}</strong> saves
        <strong>${money(w.monthly)} a month</strong> — <strong>${money(w.monthly * 12)} a year</strong>.
        Put into the Emergency fund, it would stand at <strong>${money(s.potsById.emergency.saved + w.monthly * 12)}</strong>
        instead of ${money(s.potsById.emergency.saved)}.</p>` : ''}
    </div>
    <div class="panel">
      <h2>Against October</h2>
      <p class="compare"><span>October spent</span><strong>${money(s.october.spent)}</strong></p>
      <p class="compare"><span>November so far</span><strong>${money(s.spent)}</strong></p>
      <p class="compare diff"><span>Difference</span><strong>${money(s.spent - s.october.spent)} more</strong></p>
      <p class="panel-note">November runs ${money(s.spent - s.october.spent)} ahead of October with
      four days left — mostly the dentist copay and the kids’ shoes. Income was the same
      both months, so the savings rate is what absorbs it.</p>
    </div>
  </section>`;
}
