const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    nim: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'mahasiswa'],
        default: 'mahasiswa'
    }
});

module.exports = mongoose.model(
    'User',
    userSchema,
    'users'
);