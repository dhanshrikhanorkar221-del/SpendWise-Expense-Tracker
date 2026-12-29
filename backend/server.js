const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'dhanu@123', // apna MySQL password yahan likho
  database: 'expense_db',
  dateStrings: true
});

// Data check karta hai aur query ke liye values deta hai
function getValues(body = {}) {
  const { amount, category, date, note = '' } = body;
  if (!(Number(amount) > 0) || !category || !date) return null;
  return [Number(amount), category, date, note];
}

app.get('/expenses', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM expenses ORDER BY date DESC, id DESC');
  res.json(rows);
});

app.post('/expenses', async (req, res) => {
  const values = getValues(req.body);
  if (!values) return res.status(400).json({ message: 'Invalid data' });
  await db.query('INSERT INTO expenses (amount, category, date, note) VALUES (?, ?, ?, ?)', values);
  res.status(201).json({ message: 'Added' });
});

app.put('/expenses/:id', async (req, res) => {
  const values = getValues(req.body);
  if (!values) return res.status(400).json({ message: 'Invalid data' });
  await db.query('UPDATE expenses SET amount=?, category=?, date=?, note=? WHERE id=?', [...values, req.params.id]);
  res.json({ message: 'Updated' });
});

app.delete('/expenses/:id', async (req, res) => {
  await db.query('DELETE FROM expenses WHERE id=?', [req.params.id]);
  res.json({ message: 'Deleted' });
});

app.listen(5000, () => console.log('Server: http://localhost:5000'));
