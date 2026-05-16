const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { csrfCheck } = require('./auth');

const UPLOADS_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(path.join(UPLOADS_DIR, 'photos'), { recursive: true });

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use(csrfCheck);

app.use('/api/auth', require('./routes/auth'));

app.use('/api/employees', require('./routes/employees'));
app.use('/api/departments', require('./routes/departments'));
app.use('/api/positions', require('./routes/positions'));
app.use('/api/benefits', require('./routes/benefits'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/vacations', require('./routes/vacations'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/changelog', require('./routes/changelog'));
app.use('/api/statistics', require('./routes/statistics'));
app.use('/api/users', require('./routes/users'));
app.use('/api', require('./routes/employee-benefits'));

app.use('/uploads', express.static(UPLOADS_DIR));

app.use(express.static(path.join(__dirname, '..')));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`HR сервер запущен: http://localhost:${PORT}`);
});
