
import { useEffect, useState } from 'react';
import './style.css';

const API = 'http://localhost:5000/expenses';

const CATEGORIES = [
  'Food', 'Travel', 'Shopping', 'Bills', 'Education', 'Other'
];

const EMPTY = {
  amount: '',
  category: 'Food',
  date: new Date().toISOString().slice(0, 10),
  note: ''
};

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [page, setPage] = useState('Dashboard');
  const [category, setCategory] = useState('');
  const [month, setMonth] = useState('');
  const [search, setSearch] = useState('');
  const [budget, setBudget] = useState(
    localStorage.getItem('budget') || ''
  );
  const [error, setError] = useState('');

  async function request(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error('Request failed');
    if (res.status === 204) return null;
    return res.json();
  }

  async function load() {
    try {
      const data = await request(API);
      setExpenses(data);
      setError('');
    } catch {
      setError('Backend connection failed. Start your server.');
    }
  }

  useEffect(() => {
    load();
  }, []);

  const total = list =>
    list.reduce((sum, x) => sum + Number(x.amount || 0), 0);

  const now = new Date();
  const thisMonth =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const monthExpenses = expenses.filter(x =>
    String(x.date).startsWith(thisMonth)
  );

  const monthTotal = total(monthExpenses);
  const allTotal = total(expenses);
  const largest = Math.max(0, ...expenses.map(x => Number(x.amount)));

  const used = budget > 0 ? (monthTotal / Number(budget)) * 100 : 0;

  const filtered = expenses.filter(x =>
    (!category || x.category === category) &&
    (!month || String(x.date).startsWith(month)) &&
    (`${x.note || ''} ${x.category}`.toLowerCase()
      .includes(search.toLowerCase()))
  );

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function reset() {
    setForm(EMPTY);
    setEditId(null);
  }

  async function save(e) {
    e.preventDefault();

    try {
      await request(
        editId ? `${API}/${editId}` : API,
        {
          method: editId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            amount: Number(form.amount)
          })
        }
      );

      reset();
      await load();
      setPage('Transactions');
    } catch {
      setError('Could not save transaction.');
    }
  }

  function edit(x) {
    setEditId(x.id);
    setForm({
      amount: x.amount,
      category: x.category,
      date: String(x.date).slice(0, 10),
      note: x.note || ''
    });
    setPage('Transactions');
    window.scrollTo(0, 0);
  }

  async function remove(id) {
    if (!window.confirm('Delete this transaction?')) return;

    try {
      await request(`${API}/${id}`, { method: 'DELETE' });
      if (id === editId) reset();
      await load();
    } catch {
      setError('Could not delete transaction.');
    }
  }

  function changeBudget(e) {
    setBudget(e.target.value);
    localStorage.setItem('budget', e.target.value);
  }

  function download() {
    const rows = filtered.map(x =>
      [
        x.date,
        x.category,
        `"${String(x.note || '').replaceAll('"', '""')}"`,
        x.amount
      ].join(',')
    );

    const csv = [
      'Date,Category,Note,Amount',
      ...rows
    ].join('\n');

    const link = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    );

    link.href = url;
    link.download = 'my-expenses.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const categoryData = CATEGORIES.map(c => ({
    name: c,
    amount: total(expenses.filter(x => x.category === c))
  })).filter(x => x.amount > 0);

  const colors = [
    '#6258e8', '#16a085', '#f39c52',
    '#e65b75', '#3898db', '#9b59b6'
  ];

  return (
    <div className="app-layout">

      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">₹</span>
          <span>SpendWise</span>
        </div>

        <p className="nav-heading">MENU</p>

        {[
          ['Dashboard', '▦'],
          ['Transactions', '⇄'],
          ['Reports', '◷']
        ].map(([name, icon]) => (
          <button
            key={name}
            className={`nav-link ${page === name ? 'active' : ''}`}
            onClick={() => setPage(name)}
          >
            <span>{icon}</span> {name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">U</div>
            <div>
              <strong>My Account</strong>
              <small>Personal Finance</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <div>
            <h2>{page}</h2>
            <p>Manage your money smartly.</p>
          </div>
          <div className="top-date">
            {now.toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </div>
        </header>

        {error && <div className="error-box">{error}</div>}

        {page === 'Dashboard' && (
          <>
            <div className="welcome">
              <div>
                <h2>Welcome back! 👋</h2>
                <p>Here's what's happening with your money.</p>
              </div>
              <button
                className="primary-btn"
                onClick={() => setPage('Transactions')}
              >
                + Add Expense
              </button>
            </div>

            <div className="stats-grid">
              <div className="stat-card purple">
                <div className="stat-top">
                  <span>Total Expenses</span>
                  <span>₹</span>
                </div>
                <h2>₹{allTotal.toFixed(2)}</h2>
                <small>All recorded transactions</small>
              </div>

              <div className="stat-card green">
                <div className="stat-top">
                  <span>This Month</span>
                  <span>↗</span>
                </div>
                <h2>₹{monthTotal.toFixed(2)}</h2>
                <small>Current month's spending</small>
              </div>

              <div className="stat-card orange">
                <div className="stat-top">
                  <span>Highest Expense</span>
                  <span>★</span>
                </div>
                <h2>₹{largest.toFixed(2)}</h2>
                <small>Largest transaction</small>
              </div>
            </div>

            <div className="dashboard-grid">
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Monthly Budget</h3>
                    <p>Keep your spending under control.</p>
                  </div>
                  <span className="panel-icon">◎</span>
                </div>

                <label className="field-label">
                  Your monthly budget (₹)
                </label>

                <input
                  className="custom-input"
                  type="number"
                  min="0"
                  placeholder="Enter your budget"
                  value={budget}
                  onChange={changeBudget}
                />

                {budget > 0 ? (
                  <>
                    <div className="budget-info">
                      <strong>{used.toFixed(1)}% used</strong>
                      <span>₹{Number(budget).toFixed(2)}</span>
                    </div>

                    <div className="budget-track">
                      <div
                        className={`budget-fill ${used > 100 ? 'over' : ''}`}
                        style={{ width: `${Math.min(used, 100)}%` }}
                      />
                    </div>

                    <p className={used > 100 ? 'danger-text' : 'success-text'}>
                      {used > 100
                        ? `Budget exceeded by ₹${(monthTotal - budget).toFixed(2)}`
                        : `₹${(budget - monthTotal).toFixed(2)} remaining`}
                    </p>
                  </>
                ) : (
                  <p className="muted">
                    Set a budget to track your spending.
                  </p>
                )}
              </section>

              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Category Breakdown</h3>
                    <p>Where does your money go?</p>
                  </div>
                  <span className="panel-icon">◉</span>
                </div>

                {categoryData.length ? categoryData.map((item, i) => (
                  <div className="category-row" key={item.name}>
                    <div className="category-label">
                      <span>{item.name}</span>
                      <strong>₹{item.amount.toFixed(2)}</strong>
                    </div>

                    <div className="category-track">
                      <div
                        style={{
                          width: `${item.amount / allTotal * 100}%`,
                          background: colors[i % colors.length]
                        }}
                      />
                    </div>
                  </div>
                )) : (
                  <p className="muted">Add expenses to see categories.</p>
                )}
              </section>
            </div>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Transactions</h3>
                  <p>Your latest expenses.</p>
                </div>
                <button
                  className="text-btn"
                  onClick={() => setPage('Transactions')}
                >
                  View All →
                </button>
              </div>

              <TransactionTable
                items={[...expenses].sort((a, b) =>
                  String(b.date).localeCompare(String(a.date))
                ).slice(0, 5)}
                edit={edit}
                remove={remove}
              />
            </section>
          </>
        )}

        {page === 'Transactions' && (
          <>
            <div className="welcome">
              <div>
                <h2>All Transactions</h2>
                <p>Add and manage your daily expenses.</p>
              </div>
              <button className="secondary-btn" onClick={download}>
                ↓ Export CSV
              </button>
            </div>

            <form className="panel transaction-form" onSubmit={save}>
              <h3>{editId ? 'Edit Transaction' : 'Add New Transaction'}</h3>

              <div className="form-grid">
                <div>
                  <label className="field-label">Amount (₹)</label>
                  <input
                    className="custom-input"
                    type="number"
                    name="amount"
                    min="0.01"
                    step="0.01"
                    placeholder="Enter amount"
                    value={form.amount}
                    onChange={change}
                    required
                  />
                </div>

                <div>
                  <label className="field-label">Category</label>
                  <select
                    className="custom-input"
                    name="category"
                    value={form.category}
                    onChange={change}
                  >
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="field-label">Date</label>
                  <input
                    className="custom-input"
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={change}
                    required
                  />
                </div>

                <div>
                  <label className="field-label">Description</label>
                  <input
                    className="custom-input"
                    name="note"
                    placeholder="What did you spend on?"
                    value={form.note}
                    onChange={change}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button className="primary-btn">
                  {editId ? 'Update Transaction' : '+ Save Transaction'}
                </button>

                {editId && (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={reset}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <section className="panel">
              <h3>Transaction History</h3>

              <div className="filter-grid">
                <input
                  className="custom-input"
                  placeholder="Search transactions..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <select
                  className="custom-input"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>

                <input
                  className="custom-input"
                  type="month"
                  value={month}
                  onChange={e => setMonth(e.target.value)}
                />
              </div>

              <div className="filtered-total">
                <span>Filtered total</span>
                <strong>₹{total(filtered).toFixed(2)}</strong>
              </div>

              <TransactionTable
                items={filtered}
                edit={edit}
                remove={remove}
              />
            </section>
          </>
        )}

        {page === 'Reports' && (
          <>
            <div className="welcome">
              <div>
                <h2>Expense Reports</h2>
                <p>Understand your spending habits.</p>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat-card purple">
                <span>Total Spending</span>
                <h2>₹{allTotal.toFixed(2)}</h2>
              </div>

              <div className="stat-card green">
                <span>This Month</span>
                <h2>₹{monthTotal.toFixed(2)}</h2>
              </div>

              <div className="stat-card orange">
                <span>Transactions</span>
                <h2>{expenses.length}</h2>
              </div>
            </div>

            <section className="panel">
              <h3>Spending by Category</h3>

              {categoryData.length ? categoryData.map((item, i) => (
                <div className="report-row" key={item.name}>
                  <div className="report-name">
                    <span
                      className="report-dot"
                      style={{ background: colors[i % colors.length] }}
                    />
                    <strong>{item.name}</strong>
                    <span>₹{item.amount.toFixed(2)}</span>
                  </div>

                  <div className="category-track">
                    <div
                      style={{
                        width: `${item.amount / allTotal * 100}%`,
                        background: colors[i % colors.length]
                      }}
                    />
                  </div>

                  <small>
                    {(item.amount / allTotal * 100).toFixed(1)}% of total
                  </small>
                </div>
              )) : (
                <p className="muted">No report data available yet.</p>
              )}
            </section>

            <section className="panel">
              <h3>Monthly Spending</h3>

              {(() => {
                const monthly = {};

                expenses.forEach(x => {
                  const key = String(x.date).slice(0, 7);
                  monthly[key] = (monthly[key] || 0) + Number(x.amount);
                });

                const entries = Object.entries(monthly)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .slice(-6);

                const max = Math.max(1, ...entries.map(([, v]) => v));

                return entries.length ? (
                  <div className="monthly-chart">
                    {entries.map(([key, value]) => (
                      <div className="chart-column" key={key}>
                        <strong>₹{value.toFixed(0)}</strong>
                        <div className="chart-bar-area">
                          <div
                            className="chart-bar"
                            style={{ height: `${value / max * 100}%` }}
                          />
                        </div>
                        <small>{key}</small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted">Add transactions to generate reports.</p>
                );
              })()}
            </section>
          </>
        )}

        <footer className="footer">
          SpendWise © {now.getFullYear()} | Personal Expense Management
        </footer>

      </main>
    </div>
  );
}

function TransactionTable({ items, edit, remove }) {
  return (
    <div className="table-wrap">
      <table className="expense-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Amount</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {items.map(x => (
            <tr key={x.id}>
              <td>{String(x.date).slice(0, 10)}</td>
              <td>
                <span className="category-pill">{x.category}</span>
              </td>
              <td>{x.note || '—'}</td>
              <td className="amount-cell">
                ₹{Number(x.amount).toFixed(2)}
              </td>
              <td>
                <button className="edit-btn" onClick={() => edit(x)}>
                  Edit
                </button>
                <button className="delete-btn" onClick={() => remove(x.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}

          {items.length === 0 && (
            <tr>
              <td colSpan="5" className="empty-cell">
                No transactions found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
