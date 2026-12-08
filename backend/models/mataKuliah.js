
const mongoose = require('mongoose');

const mataKuliahSchema = new mongoose.Schema({
    kode: {
        type: String,
        required: true,
        unique: true
    },

    nama: {
        type: String,
        required: true
    },

    sks: {
        type: Number,
        required: true,
        min: 1
    }
});

module.exports = mongoose.model(
    'MataKuliah',
    mataKuliahSchema,
    'mata_kuliah'
);
