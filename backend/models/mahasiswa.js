const mongoose = require('mongoose');

const mahasiswaSchema = new mongoose.Schema({
    nim: {
        type: String,
        required: true,
        unique: true
    },
    nama: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    jurusan: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model(
    'Mahasiswa',
    mahasiswaSchema,
    'mahasiswa'
);