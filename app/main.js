// Hash router + render + state for The Family Ledger.
// State lives in memory and is saved to localStorage (persistence only, no network).
// Every figure on screen is recomputed from the ledger on each render.

(function () {
  'use strict';

  var STORE_KEY = 'family-ledger-v1';

  function defaultState() {
    return {
      envelopes: DATA.envelopes.map(function (e) { return { id: e.id, planned: e.planned }; }),
      transactions: DATA.transactions.map(function (t) { return { id: t.id, date: t.date, envelope: t.envelope, merchant: t.merchant, amount: t.amount }; }),
      potMoves: {},
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.envelopes) || !Array.isArray(s.transactions)) return defaultState();
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
  }

  var state = loadState();
  var ui = { filter: 'all', search: '', sort: 'date-desc', whatIfId: null };
  var lastDeleted = null;

  function incomeTotal() {
    return DATA.income.reduce(function (s, x) { return s + x.amount; }, 0);
  }

  function plannedOf(id) {
    var e = state.envelopes.find(function (x) { return x.id === id; });
    return e ? e.planned : 0;
  }

  function spentByEnvelope() {
    var out = {};
    state.transactions.forEach(function (t) {
      out[t.envelope] = (out[t.envelope] || 0) + t.amount;
    });
    return out;
  }

  function potMovedTotal() {
    return Object.keys(state.potMoves).reduce(function (s, k) { return s + state.potMoves[k]; }, 0);
  }

  function compute() {
    var income = incomeTotal();
    var spentMap = spentByEnvelope();
    var envelopes = DATA.envelopes.map(function (e) {
      var planned = plannedOf(e.id);
      var spent = Math.round((spentMap[e.id] || 0) * 100) / 100;
      return { id: e.id, name: e.name, planned: planned, spent: spent, remaining: Math.round((planned - spent) * 100) / 100 };
    });
    var planned = envelopes.reduce(function (s, e) { return s + e.planned; }, 0);
    var spent = envelopes.reduce(function (s, e) { return s + e.spent; }, 0);
    var pots = DATA.pots.map(function (p) {
      return { id: p.id, name: p.name, note: p.note, goal: p.goal, saved: Math.round((p.saved + (state.potMoves[p.id] || 0)) * 100) / 100 };
    });
    var potsById = {};
    pots.forEach(function (p) { potsById[p.id] = p; });
    var buffer = envelopes.find(function (e) { return e.id === 'buffer'; });
    var moved = potMovedTotal();
    var weekSpent = state.transactions
      .filter(function (t) { return t.date >= '2026-11-20'; })
      .reduce(function (s, t) { return s + t.amount; }, 0);
    var savings = envelopes.find(function (e) { return e.id === 'savings'; });
    var visibleTx = visibleTransactions();
    return {
      household: DATA.household,
      income: income,
      planned: planned,
      spent: Math.round(spent * 100) / 100,
      left: Math.round((income - spent) * 100) / 100,
      leftToAssign: Math.round((income - planned) * 100) / 100,
      savingsRate: (savings.planned / income * 100).toFixed(1),
      envelopes: envelopes,
      transactions: state.transactions,
      visibleTx: visibleTx,
      pots: pots,
      potsById: potsById,
      potsTotal: Math.round(pots.reduce(function (s, p) { return s + p.saved; }, 0) * 100) / 100,
      bufferAvailable: Math.round((buffer.planned - buffer.spent - moved) * 100) / 100,
      bufferPlanned: buffer.planned,
      potMovedTotal: moved,
      weekSpent: Math.round(weekSpent * 100) / 100,
      nextBill: DATA.nextBill,
      october: DATA.october,
      insights: DATA.insights,
      whatIfOptions: DATA.whatIf,
      whatIf: ui.whatIfId ? DATA.whatIf.find(function (o) { return o.id === ui.whatIfId; }) : null,
      filter: ui.filter,
      search: ui.search,
      sort: ui.sort,
      envelopeName: function (id) {
        var e = DATA.envelopes.find(function (x) { return x.id === id; });
        return e ? e.name : id;
      },
    };
  }

  function visibleTransactions() {
    var list = state.transactions.slice();
    if (ui.filter !== 'all') list = list.filter(function (t) { return t.envelope === ui.filter; });
    if (ui.search) {
      var q = ui.search.toLowerCase();
      list = list.filter(function (t) { return t.merchant.toLowerCase().indexOf(q) !== -1; });
    }
    var by = ui.sort;
    list.sort(function (a, b) {
      if (by === 'date-asc') return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0);
      if (by === 'amount-desc') return b.amount - a.amount;
      if (by === 'amount-asc') return a.amount - b.amount;
      return a.date > b.date ? -1 : (a.date < b.date ? 1 : 0); // date-desc
    });
    return list;
  }

  function route() {
    var hash = window.location.hash || '#/';
    var path = hash.replace(/^#\/?/, '').split('?')[0];
    return path === '' ? 'dashboard' : path;
  }

  function render() {
    var s = compute();
    var r = route();
    var app = document.getElementById('app');
    window.__shotReady = false;
    if (r === 'plan') app.innerHTML = viewPlan(s);
    else if (r === 'spending') app.innerHTML = viewSpending(s);
    else if (r === 'goals') app.innerHTML = viewGoals(s);
    else if (r === 'review') app.innerHTML = viewReview(s);
    else app.innerHTML = viewDashboard(s);
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      var key = a.getAttribute('data-route');
      a.classList.toggle('active', (key === '' && r === 'dashboard') || key === r);
    });
    wire(s);
    requestAnimationFrame(function () {
      try {
        var donut = document.getElementById('donut');
        if (donut) drawDonut(donut, s.envelopes.filter(function (e) { return e.spent > 0; }).map(function (e) { return { label: e.name, value: e.spent }; }));
        var bars = document.getElementById('bars');
        if (bars) drawBars(bars, s.envelopes.map(function (e) { return { label: e.name, planned: e.planned, actual: e.spent }; }));
      } catch (e) { /* charts are decorative; the numbers beside them are the source of truth */ }
      window.__shotReady = true;
    });
  }

  function wire(s) {
    // Plan: live re-balance of "left to assign" without losing the input's focus.
    document.querySelectorAll('input[data-envelope]').forEach(function (input) {
      input.addEventListener('input', function () {
        var v = Math.max(0, Math.round(Number(input.value) || 0));
        var env = state.envelopes.find(function (x) { return x.id === input.getAttribute('data-envelope'); });
        if (env) env.planned = v;
        saveState();
        var fresh = compute();
        var meter = document.querySelector('.assign-meter');
        if (meter) {
          meter.querySelector('.assign-number').textContent = money(fresh.leftToAssign);
          var note = fresh.leftToAssign === 0
            ? 'Every dollar has a job — the plan is balanced.'
            : (fresh.leftToAssign > 0 ? money(fresh.leftToAssign) + ' still needs a job.' : 'Over-assigned by ' + money(-fresh.leftToAssign) + ' — trim an envelope.');
          meter.querySelector('.assign-note').textContent = note;
          meter.className = 'assign-meter ' + (fresh.leftToAssign === 0 ? 'zero' : (fresh.leftToAssign > 0 ? 'under' : 'over'));
        }
        var row = input.closest('.plan-row');
        if (row) {
          var e = fresh.envelopes.find(function (x) { return x.id === input.getAttribute('data-envelope'); });
          var left = row.querySelector('.plan-left');
          left.textContent = e.remaining < 0 ? 'over by ' + money(-e.remaining) : money(e.remaining) + ' left';
          left.classList.toggle('over', e.remaining < 0);
          row.classList.toggle('over', e.remaining < 0);
          row.querySelector('.plan-spent').textContent = 'spent ' + money(e.spent);
        }
      });
    });

    // Spending: add an expense.
    var form = document.getElementById('add-expense');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(form);
        var amount = Math.round(Number(fd.get('amount')) * 100) / 100;
        var merchant = String(fd.get('merchant') || '').trim();
        var date = String(fd.get('date') || '2026-11-26');
        var envelope = String(fd.get('envelope') || 'groceries');
        if (!merchant || !(amount > 0)) return;
        state.transactions.push({ id: 'u' + Date.now(), date: date, envelope: envelope, merchant: merchant, amount: amount });
        saveState();
        var note = document.getElementById('add-note');
        render();
        var note2 = document.getElementById('add-note');
        if (note2) note2.textContent = 'Added ' + merchant + ' — ' + money(amount) + ' to ' + compute().envelopeName(envelope) + '. Totals, envelopes and charts updated.';
        if (note) { /* replaced by render */ }
      });
    }

    // Spending: filters, search, sort.
    var fEnv = document.getElementById('filter-envelope');
    if (fEnv) fEnv.addEventListener('change', function () { ui.filter = fEnv.value; render(); });
    var fSort = document.getElementById('filter-sort');
    if (fSort) fSort.addEventListener('change', function () { ui.sort = fSort.value; render(); });
    var fSearch = document.getElementById('filter-search');
    if (fSearch) {
      fSearch.addEventListener('input', function () {
        ui.search = fSearch.value;
        var fresh = compute();
        var tbody = document.querySelector('.tx tbody');
        var count = document.querySelector('.count');
        if (tbody) {
          tbody.innerHTML = fresh.visibleTx.map(function (t) {
            return '<tr><td data-label="Date">' + shortDate(t.date) + '</td><td data-label="What">' + esc(t.merchant) + '</td><td data-label="Envelope">' + esc(fresh.envelopeName(t.envelope)) + '</td><td data-label="Amount" class="num">' + money(t.amount) + '</td><td><button class="link-btn" data-delete="' + t.id + '" type="button">Delete</button></td></tr>';
          }).join('') || '<tr><td colspan="5">Nothing matches — clear the search or pick another envelope.</td></tr>';
        }
        if (count) count.textContent = '(' + fresh.visibleTx.length + ' shown)';
      });
    }

    // Spending: delete a transaction, with undo.
    document.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-delete');
        var idx = state.transactions.findIndex(function (t) { return t.id === id; });
        if (idx === -1) return;
        lastDeleted = state.transactions[idx];
        state.transactions.splice(idx, 1);
        saveState();
        render();
        var undo = document.getElementById('undo-note');
        if (undo) {
          undo.hidden = false;
          undo.innerHTML = '';
          undo.appendChild(document.createTextNode('Deleted ' + lastDeleted.merchant + ' (' + money(lastDeleted.amount) + '). '));
          var u = document.createElement('button');
          u.type = 'button'; u.className = 'link-btn'; u.textContent = 'Undo';
          u.addEventListener('click', function () {
            if (!lastDeleted) return;
            state.transactions.push(lastDeleted);
            lastDeleted = null;
            saveState();
            render();
          });
          undo.appendChild(u);
        }
      });
    });

    // Pots: move $25 from Buffer.
    document.querySelectorAll('[data-pot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-pot');
        var fresh = compute();
        if (fresh.bufferAvailable < 25) return;
        state.potMoves[id] = (state.potMoves[id] || 0) + 25;
        saveState();
        render();
      });
    });

    // Review: what-if tool.
    var whatif = document.getElementById('whatif');
    if (whatif) {
      whatif.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var fd = new FormData(whatif);
        ui.whatIfId = String(fd.get('habit') || 'takeaway');
        render();
      });
    }
  }

  document.getElementById('reset-ledger').addEventListener('click', function () {
    try { window.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    state = defaultState();
    ui.whatIfId = null;
    lastDeleted = null;
    render();
  });

  window.addEventListener('hashchange', render);
  render();
})();
