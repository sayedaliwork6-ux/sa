require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const db = require('./src/config/database');
const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'futureai-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.lang = req.query.lang || req.cookies.lang || 'en';
  res.locals.dir = res.locals.lang === 'ar' ? 'rtl' : 'ltr';

  const settings = {};
  try {
    const rows = db.prepare('SELECT key, value FROM settings').all();
    rows.forEach(r => { settings[r.key] = r.value; });
  } catch (e) {}
  res.locals.settings = settings;
  res.locals.siteName = settings.site_name || 'Future AI Academy';
  res.locals.whatsapp = settings.whatsapp || process.env.WHATSAPP_NUMBER || '971542181772';
  next();
});

app.use('/', require('./src/routes/pages'));
app.use('/auth', require('./src/routes/auth'));
app.use('/api', require('./src/routes/api'));
app.use('/admin', require('./src/routes/admin'));

app.use((req, res) => {
  res.status(404).render('pages/404', { title: '404 - Page Not Found' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/500', { title: 'Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Future AI Academy running on http://localhost:${PORT}`);
});
