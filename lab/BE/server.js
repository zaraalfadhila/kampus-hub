
var express = require('express');
var cors = require('cors');
var session = require('express-session');

var app = express();

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());

app.use(session({
    secret: 'kampushub-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false,
        httpOnly: true,
        sameSite: 'lax'
    }
}));

app.get('/', (req, res) => {
    res.send('Backend KampusHub berjalan!');
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: 'Username dan password wajib diisi!'
        });
    }

    req.session.user = username;

    res.json({
        message: 'Login berhasil!',
        username: username
    });
});

app.get('/me', (req, res) => {
    if (req.session.user) {
        return res.json({
            loggedIn: true,
            username: req.session.user
        });
    }

    res.status(401).json({
        loggedIn: false,
        message: 'Belum login'
    });
});

app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: 'Logout gagal'
            });
        }

        res.clearCookie('connect.sid');

        res.json({
            message: 'Logout berhasil!'
        });
    });
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});
