
const mongoose = require('mongoose');

const pertemuanSchema = new mongoose.Schema({
    mataKuliahId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MataKuliah',
        required: true
    },

    pertemuanKe: {
        type: Number,
        required: true,
        min: 1
    },

    topik: {
        type: String,
        required: true,
        trim: true
    },

    tanggal: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

pertemuanSchema.index(
    { mataKuliahId: 1, pertemuanKe: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    'Pertemuan',
    pertemuanSchema,
    'pertemuan'
);
