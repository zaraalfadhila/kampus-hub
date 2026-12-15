const mongoose = require('mongoose');

const beritaSchema = new mongoose.Schema({
    judul: {
        type: String,
        required: true,
        trim: true
    },
    ringkasan: {
        type: String,
        required: true,
        trim: true
    },
    isi: {
        type: String,
        required: true
    },
    gambar: {
        type: String,
        default: ''
    },
    penulis: {
        type: String,
        required: true
    },
    tanggalPublikasi: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Berita', beritaSchema, 'berita');
