const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// SQLite modulu
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

app.use(express.json());

// =============================================
// 1. SQLite bazasının hazırlanması
// =============================================
const db = new sqlite3.Database('library.db', (err) => {
    if (err) {
        console.error('Baza açılmadı:', err.message);
    } else {
        console.log('library.db bazasına qoşuldu.');
    }
});

// books cədvəlini yarat (yoxdursa)
db.run(`
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        year INTEGER NOT NULL
    )
`, (err) => {
    if (err) console.error('Cədvəl yaradılmadı:', err.message);
    else console.log('books cədvəli hazırdır.');
});


// =============================================
// 2. CRUD Əməliyyatları
// =============================================

// CREATE — Yeni kitab əlavə et (POST simulyasiyası)
function createBook(title, author, year, callback) {
    const sql = `INSERT INTO books (title, author, year) VALUES (?, ?, ?)`;
    db.run(sql, [title, author, year], function(err) {
        if (err) callback(err, null);
        else callback(null, { id: this.lastID, title, author, year });
    });
}

// READ — Bütün kitabları oxu (GET simulyasiyası)
function getAllBooks(callback) {
    db.all(`SELECT * FROM books`, [], (err, rows) => {
        if (err) callback(err, null);
        else callback(null, rows);
    });
}

// UPDATE — Kitabı yenilə
function updateBook(id, title, author, callback) {
    const sql = `UPDATE books SET title = ?, author = ? WHERE id = ?`;
    db.run(sql, [title, author, id], function(err) {
        if (err) callback(err, null);
        else callback(null, { updated: this.changes });
    });
}

// DELETE — Kitabı sil
function deleteBook(id, callback) {
    db.run(`DELETE FROM books WHERE id = ?`, [id], function(err) {
        if (err) callback(err, null);
        else callback(null, { deleted: this.changes });
    });
}


// =============================================
// 3. HTTP Endpointlər (GET / POST simulyasiyası)
// =============================================

// GET — Bütün kitabları JSON formatında qaytar
app.get('/api/v1/books', (req, res) => {
    getAllBooks((err, books) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        // GET simulyasiyası: sanki API-dən cavab alırıq
        res.status(200).json({
            status: 'success',
            data: books
        });
    });
});

// POST — Yeni kitab əlavə et (məlumat serverə "göndərilirmiş" kimi)
app.post('/api/v1/books', (req, res) => {
    const { title, author, year } = req.body;
    if (!title || !author || !year) {
        return res.status(400).json({ status: 'error', message: 'title, author, year tələb olunur.' });
    }
    // POST simulyasiyası: məlumat serverə göndərilir
    console.log('POST simulyasiyası — qəbul edilən məlumat:', req.body);
    createBook(title, author, parseInt(year), (err, book) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        res.status(201).json({
            status: 'created',
            message: 'Məlumat uğurla qəbul edildi.',
            receivedData: book
        });
    });
});

// PUT — Kitabı yenilə
app.put('/api/v1/books/:id', (req, res) => {
    const { title, author } = req.body;
    updateBook(req.params.id, title, author, (err, result) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        res.status(200).json({ status: 'updated', result });
    });
});

// DELETE — Kitabı sil
app.delete('/api/v1/books/:id', (req, res) => {
    deleteBook(req.params.id, (err, result) => {
        if (err) return res.status(500).json({ status: 'error', message: err.message });
        res.status(200).json({ status: 'deleted', result });
    });
});


// =============================================
// 4. JSON faylı ilə iş (config.json)
// =============================================
const CONFIG_FILE = 'config.json';

// config.json yoxdursa yarat
if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig = { theme: 'dark', language: 'az', version: 1.0 };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2));
    console.log('config.json yaradıldı:', defaultConfig);
} else {
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    console.log('Mövcud sazlamalar:', config);
}

// GET — config oxu
app.get('/api/v1/config', (req, res) => {
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    res.status(200).json({ status: 'success', config });
});

// POST — config yenilə (dil və ya mövzu dəyiş)
app.post('/api/v1/config', (req, res) => {
    const { theme, language } = req.body;
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    if (theme) config.theme = theme;
    if (language) config.language = language;
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
    console.log('Config yeniləndi:', config);
    res.status(200).json({ status: 'updated', config });
});


// =============================================
// Köhnə endpointlər (mövcud GET/POST saxlandı)
// =============================================
app.get('/api/v1/data', (req, res) => {
    const sampleData = [
        { id: 1, name: "Whey Protein", type: "Protein" },
        { id: 2, name: "Kreatin", type: "Güc" },
        { id: 3, name: "Vitaminlər", type: "Sağlamlıq" }
    ];
    res.status(200).json({ status: "success", data: sampleData });
});

app.post('/api/v1/data', (req, res) => {
    const payload = req.body;
    console.log("Qəbul edilən məlumat:", payload);
    res.status(201).json({
        status: "created",
        message: "Məlumat uğurla qəbul edildi.",
        receivedData: payload
    });
});


// =============================================
// Server başlat
// =============================================
app.listen(PORT, () => {
    console.log(`Server http://localhost:${PORT} portunda aktivdir.`);
});