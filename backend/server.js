require('dotenv').config();

var express = require('express');
var cors = require('cors');
var jwt = require('jsonwebtoken');
var bcrypt = require('bcryptjs');
var mongoose = require('mongoose');

const Mahasiswa = require('./models/mahasiswa');
const User = require('./models/user');
const authMiddleware = require('./middleware/auth');
const roleMiddleware = require('./middleware/role');
const MataKuliah = require('./models/mataKuliah');
const Pertemuan = require('./models/pertemuan');
const KRS = require('./models/krs');
const Berita = require('./models/berita');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

var app = express();

const uploadDir = path.join(__dirname, 'uploads', 'berita');

fs.mkdirSync(uploadDir, { recursive: true });

app.use('/uploads', express.static(
    path.join(__dirname, 'uploads')
));

const storageBerita = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const namaFile = `berita-${Date.now()}${ext}`;
        cb(null, namaFile);
    }
});

const uploadBerita = multer({
    storage: storageBerita,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const tipeDiizinkan = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (tipeDiizinkan.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Format gambar harus JPG, PNG, atau WebP'));
        }
    }
});

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('MongoDB connected!');
    })
    .catch((error) => {
        console.error('MongoDB connection error:', error);
    });

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Backend KampusHub berjalan!');
});

app.get('/test-mahasiswa', authMiddleware, roleMiddleware('mahasiswa'), async (req, res) => {
    try {
        const mahasiswa = await Mahasiswa.find();
        res.json(mahasiswa);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data mahasiswa',
            error: error.message
        });
    }
});

app.get('/mahasiswa/profile', authMiddleware, roleMiddleware('mahasiswa'), async (req, res) => {
    try {
        const mahasiswa = await Mahasiswa.findOne({ nim: req.user.nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Data mahasiswa tidak ditemukan!'
            });
        }

        res.json({
            nim: mahasiswa.nim,
            nama: mahasiswa.nama,
            email: mahasiswa.email,
            jurusan: mahasiswa.jurusan
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil profile mahasiswa',
            error: error.message
        });
    }
});

app.get('/admin/mahasiswa', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const mahasiswa = await Mahasiswa.find();
        res.json(mahasiswa);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data mahasiswa',
            error: error.message
        });
    }
});

app.post('/admin/mahasiswa', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { nim, nama, email, jurusan } = req.body;

        if (!nim || !nama || !email || !jurusan) {
            return res.status(400).json({
                message: 'NIM, nama, email, dan jurusan wajib diisi!'
            });
        }

        const existingMahasiswa = await Mahasiswa.findOne({ nim });

        if (existingMahasiswa) {
            return res.status(409).json({
                message: 'NIM mahasiswa sudah terdaftar!'
            });
        }

        const mahasiswa = new Mahasiswa({ nim, nama, email, jurusan });
        await mahasiswa.save();

        res.status(201).json({
            message: 'Mahasiswa berhasil ditambahkan!',
            mahasiswa
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal menambahkan mahasiswa',
            error: error.message
        });
    }
});

app.put('/admin/mahasiswa/:nim', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { nim } = req.params;
        const { nama, email, jurusan } = req.body;

        if (!nama || !email || !jurusan) {
            return res.status(400).json({
                message: 'Nama, email, dan jurusan wajib diisi!'
            });
        }

        const mahasiswa = await Mahasiswa.findOne({ nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Mahasiswa tidak ditemukan!'
            });
        }

        mahasiswa.nama = nama;
        mahasiswa.email = email;
        mahasiswa.jurusan = jurusan;
        await mahasiswa.save();

        res.json({
            message: 'Data mahasiswa berhasil diperbarui!',
            mahasiswa
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal memperbarui data mahasiswa',
            error: error.message
        });
    }
});

app.delete('/admin/mahasiswa/:nim', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { nim } = req.params;
        const mahasiswa = await Mahasiswa.findOne({ nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Mahasiswa tidak ditemukan!'
            });
        }

        await Mahasiswa.deleteOne({ nim });

        res.json({
            message: 'Mahasiswa berhasil dihapus!',
            mahasiswa
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal menghapus mahasiswa',
            error: error.message
        });
    }
});

app.post('/register', async (req, res) => {
    try {
        const { nim, password } = req.body;

        if (!nim || !password) {
            return res.status(400).json({
                message: 'NIM dan password wajib diisi!'
            });
        }

        const mahasiswa = await Mahasiswa.findOne({ nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'NIM belum terdaftar sebagai mahasiswa!'
            });
        }

        const existingUser = await User.findOne({ nim });

        if (existingUser) {
            return res.status(409).json({
                message: 'NIM sudah memiliki akun!'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            nim,
            password: hashedPassword,
            role: 'mahasiswa'
        });

        await user.save();

        res.status(201).json({
            message: 'Register berhasil!',
            user: {
                nim: user.nim,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Register gagal',
            error: error.message
        });
    }
});

app.post('/create-admin', async (req, res) => {
    try {
        const { nim, password } = req.body;

        if (!nim || !password) {
            return res.status(400).json({
                message: 'NIM dan password wajib diisi!'
            });
        }

        const existingUser = await User.findOne({ nim });

        if (existingUser) {
            return res.status(409).json({
                message: 'User dengan NIM tersebut sudah ada!'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const admin = new User({
            nim,
            password: hashedPassword,
            role: 'admin'
        });

        await admin.save();

        res.status(201).json({
            message: 'Admin berhasil dibuat!',
            user: {
                nim: admin.nim,
                role: admin.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal membuat admin',
            error: error.message
        });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { nim, password } = req.body;

        if (!nim || !password) {
            return res.status(400).json({
                message: 'NIM dan password wajib diisi!'
            });
        }

        const user = await User.findOne({ nim });

        if (!user) {
            return res.status(401).json({
                message: 'NIM atau password salah!'
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'NIM atau password salah!'
            });
        }

        const token = jwt.sign(
            { nim: user.nim, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.json({
            message: 'Login berhasil!',
            token,
            user: {
                nim: user.nim,
                role: user.role
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Login gagal',
            error: error.message
        });
    }
});

app.get('/admin/mata-kuliah', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const mataKuliah = await MataKuliah.find();
        res.json(mataKuliah);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data mata kuliah',
            error: error.message
        });
    }
});

app.post('/admin/mata-kuliah', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { kode, nama, sks } = req.body;

        if (!kode || !nama || sks === undefined) {
            return res.status(400).json({
                message: 'Kode, nama, dan SKS wajib diisi!'
            });
        }

        const existing = await MataKuliah.findOne({ kode });

        if (existing) {
            return res.status(409).json({
                message: 'Kode mata kuliah sudah digunakan!'
            });
        }

        const mataKuliah = new MataKuliah({ kode, nama, sks });
        await mataKuliah.save();

        res.status(201).json({
            message: 'Mata kuliah berhasil ditambahkan!',
            mataKuliah
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal menambahkan mata kuliah',
            error: error.message
        });
    }
});

app.put('/admin/mata-kuliah/:kode', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { kode } = req.params;
        const { nama, sks } = req.body;

        if (!nama || sks === undefined) {
            return res.status(400).json({
                message: 'Nama dan SKS wajib diisi!'
            });
        }

        const mataKuliah = await MataKuliah.findOne({ kode });

        if (!mataKuliah) {
            return res.status(404).json({
                message: 'Mata kuliah tidak ditemukan!'
            });
        }

        mataKuliah.nama = nama;
        mataKuliah.sks = sks;
        await mataKuliah.save();

        res.json({
            message: 'Mata kuliah berhasil diperbarui!',
            mataKuliah
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal memperbarui mata kuliah',
            error: error.message
        });
    }
});

app.delete('/admin/mata-kuliah/:kode', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { kode } = req.params;
        const mataKuliah = await MataKuliah.findOne({ kode });

        if (!mataKuliah) {
            return res.status(404).json({
                message: 'Mata kuliah tidak ditemukan!'
            });
        }

        await MataKuliah.deleteOne({ kode });

        res.json({
            message: 'Mata kuliah berhasil dihapus!',
            mataKuliah
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghapus mata kuliah',
            error: error.message
        });
    }
});

app.get('/admin/pertemuan', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const filter = {};

        if (req.query.mataKuliahId) {
            filter.mataKuliahId = req.query.mataKuliahId;
        }

        const data = await Pertemuan.find(filter)
            .populate('mataKuliahId', 'kode nama sks')
            .sort({ mataKuliahId: 1, pertemuanKe: 1 });

        res.json(data);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data pertemuan',
            error: error.message
        });
    }
});

app.post('/admin/mata-kuliah/:mataKuliahId/pertemuan', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { mataKuliahId } = req.params;
        const { pertemuanKe, topik, tanggal } = req.body;

        if (pertemuanKe === undefined || !topik || !tanggal) {
            return res.status(400).json({
                message: 'Nomor pertemuan, topik, dan tanggal wajib diisi!'
            });
        }

        if (!mongoose.Types.ObjectId.isValid(mataKuliahId)) {
            return res.status(400).json({
                message: 'ID mata kuliah tidak valid!'
            });
        }

        const mataKuliah = await MataKuliah.findById(mataKuliahId);

        if (!mataKuliah) {
            return res.status(404).json({
                message: 'Mata kuliah tidak ditemukan!'
            });
        }

        const nomor = Number(pertemuanKe);

        if (!Number.isInteger(nomor) || nomor < 1) {
            return res.status(400).json({
                message: 'Nomor pertemuan harus bilangan bulat minimal 1!'
            });
        }

        const pertemuan = new Pertemuan({
            mataKuliahId,
            pertemuanKe: nomor,
            topik,
            tanggal
        });

        await pertemuan.save();
        await pertemuan.populate('mataKuliahId', 'kode nama sks');

        res.status(201).json({
            message: 'Pertemuan berhasil ditambahkan!',
            pertemuan
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Nomor pertemuan tersebut sudah digunakan pada mata kuliah ini!'
            });
        }

        res.status(500).json({
            message: 'Gagal menambahkan pertemuan',
            error: error.message
        });
    }
});

app.put('/admin/pertemuan/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { pertemuanKe, topik, tanggal } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'ID pertemuan tidak valid!'
            });
        }

        if (pertemuanKe === undefined || !topik || !tanggal) {
            return res.status(400).json({
                message: 'Nomor pertemuan, topik, dan tanggal wajib diisi!'
            });
        }

        const nomor = Number(pertemuanKe);

        if (!Number.isInteger(nomor) || nomor < 1) {
            return res.status(400).json({
                message: 'Nomor pertemuan harus bilangan bulat minimal 1!'
            });
        }

        const pertemuan = await Pertemuan.findById(id);

        if (!pertemuan) {
            return res.status(404).json({
                message: 'Pertemuan tidak ditemukan!'
            });
        }

        pertemuan.pertemuanKe = nomor;
        pertemuan.topik = topik;
        pertemuan.tanggal = tanggal;
        await pertemuan.save();
        await pertemuan.populate('mataKuliahId', 'kode nama sks');

        res.json({
            message: 'Pertemuan berhasil diperbarui!',
            pertemuan
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Nomor pertemuan tersebut sudah digunakan pada mata kuliah ini!'
            });
        }

        res.status(500).json({
            message: 'Gagal memperbarui pertemuan',
            error: error.message
        });
    }
});

app.delete('/admin/pertemuan/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'ID pertemuan tidak valid!'
            });
        }

        const pertemuan = await Pertemuan.findByIdAndDelete(id);

        if (!pertemuan) {
            return res.status(404).json({
                message: 'Pertemuan tidak ditemukan!'
            });
        }

        res.json({
            message: 'Pertemuan berhasil dihapus!',
            pertemuan
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghapus pertemuan',
            error: error.message
        });
    }
});

app.get('/admin/krs', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const daftarKRS = await KRS.find()
            .populate('mahasiswaId', 'nim nama email jurusan')
            .populate('mataKuliahId', 'kode nama sks')
            .sort({ createdAt: -1 });

        res.json(daftarKRS);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data KRS',
            error: error.message
        });
    }
});

app.post('/admin/krs', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { mahasiswaId, mataKuliahId, semester } = req.body;

        if (!mahasiswaId || !mataKuliahId || !semester) {
            return res.status(400).json({
                message: 'Mahasiswa, mata kuliah, dan semester wajib diisi!'
            });
        }

        if (
            !mongoose.Types.ObjectId.isValid(mahasiswaId) ||
            !mongoose.Types.ObjectId.isValid(mataKuliahId)
        ) {
            return res.status(400).json({
                message: 'ID mahasiswa atau mata kuliah tidak valid!'
            });
        }

        const mahasiswa = await Mahasiswa.findById(mahasiswaId);

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Mahasiswa tidak ditemukan!'
            });
        }

        const mataKuliah = await MataKuliah.findById(mataKuliahId);

        if (!mataKuliah) {
            return res.status(404).json({
                message: 'Mata kuliah tidak ditemukan!'
            });
        }

        const semesterBersih = semester.trim();
        const krsAda = await KRS.findOne({
            mahasiswaId,
            mataKuliahId,
            semester: semesterBersih
        });

        if (krsAda) {
            return res.status(409).json({
                message: 'Mahasiswa sudah terdaftar pada mata kuliah ini di semester tersebut!'
            });
        }

        const krs = new KRS({
            mahasiswaId,
            mataKuliahId,
            semester: semesterBersih
        });

        await krs.save();
        await krs.populate([
            { path: 'mahasiswaId', select: 'nim nama email jurusan' },
            { path: 'mataKuliahId', select: 'kode nama sks' }
        ]);

        res.status(201).json({
            message: 'KRS berhasil ditambahkan!',
            krs
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Data KRS tersebut sudah terdaftar!'
            });
        }

        res.status(500).json({
            message: 'Gagal menambahkan KRS',
            error: error.message
        });
    }
});

app.delete('/admin/krs/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: 'ID KRS tidak valid!'
            });
        }

        const krs = await KRS.findByIdAndDelete(id);

        if (!krs) {
            return res.status(404).json({
                message: 'Data KRS tidak ditemukan!'
            });
        }

        res.json({
            message: 'KRS berhasil dihapus!',
            krs
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal menghapus KRS',
            error: error.message
        });
    }
});

app.get('/mahasiswa/mata-kuliah', authMiddleware, roleMiddleware('mahasiswa'), async (req, res) => {
    try {
        const mahasiswa = await Mahasiswa.findOne({ nim: req.user.nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Data mahasiswa tidak ditemukan!'
            });
        }

        const daftarKRS = await KRS.find({ mahasiswaId: mahasiswa._id })
            .populate('mataKuliahId', 'kode nama sks')
            .sort({ semester: 1 });

        res.json({
            mahasiswa: {
                nim: mahasiswa.nim,
                nama: mahasiswa.nama
            },
            mataKuliah: daftarKRS
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil mata kuliah mahasiswa',
            error: error.message
        });
    }
});

app.get('/mahasiswa/mata-kuliah/:mataKuliahId/pertemuan', authMiddleware, roleMiddleware('mahasiswa'), async (req, res) => {
    try {
        const { mataKuliahId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(mataKuliahId)) {
            return res.status(400).json({
                message: 'ID mata kuliah tidak valid!'
            });
        }

        const mahasiswa = await Mahasiswa.findOne({ nim: req.user.nim });

        if (!mahasiswa) {
            return res.status(404).json({
                message: 'Data mahasiswa tidak ditemukan!'
            });
        }

        const krs = await KRS.findOne({
            mahasiswaId: mahasiswa._id,
            mataKuliahId
        });

        if (!krs) {
            return res.status(403).json({
                message: 'Anda tidak terdaftar pada mata kuliah ini!'
            });
        }

        const mataKuliah = await MataKuliah.findById(mataKuliahId);

        if (!mataKuliah) {
            return res.status(404).json({
                message: 'Mata kuliah tidak ditemukan!'
            });
        }

        const daftarPertemuan = await Pertemuan.find({ mataKuliahId })
            .sort({ pertemuanKe: 1 });

        res.json({
            mataKuliah: {
                _id: mataKuliah._id,
                kode: mataKuliah.kode,
                nama: mataKuliah.nama,
                sks: mataKuliah.sks
            },
            semester: krs.semester,
            pertemuan: daftarPertemuan
        });
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil daftar pertemuan',
            error: error.message
        });
    }
});

app.get('/berita', async (req, res) => {
    try {
        const berita = await Berita.find()
            .sort({ tanggalPublikasi: -1 });

        res.json(berita);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil data berita',
            error: error.message
        });
    }
});

app.get('/berita/:id', async (req, res) => {
    try {
        const berita = await Berita.findById(req.params.id);

        if (!berita) {
            return res.status(404).json({
                message: 'Berita tidak ditemukan'
            });
        }

        res.json(berita);
    } catch (error) {
        res.status(500).json({
            message: 'Gagal mengambil detail berita',
            error: error.message
        });
    }
});

app.post('/admin/berita',
    authMiddleware,
    roleMiddleware('admin'),
    async (req, res) => {
        try {
            const {
                judul,
                ringkasan,
                isi,
                gambar,
                penulis
            } = req.body;

            if (!judul || !ringkasan || !isi || !penulis) {
                return res.status(400).json({
                    message: 'Judul, ringkasan, isi, dan penulis wajib diisi'
                });
            }

            const beritaBaru = new Berita({
                judul,
                ringkasan,
                isi,
                gambar,
                penulis
            });

            await beritaBaru.save();

            res.status(201).json({
                message: 'Berita berhasil ditambahkan',
                data: beritaBaru
            });
        } catch (error) {
            res.status(500).json({
                message: 'Gagal menambahkan berita',
                error: error.message
            });
        }
    }
);

app.put('/admin/berita/:id',
    authMiddleware,
    roleMiddleware('admin'),
    async (req, res) => {
        try {
            const berita = await Berita.findByIdAndUpdate(
                req.params.id,
                req.body,
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!berita) {
                return res.status(404).json({
                    message: 'Berita tidak ditemukan'
                });
            }

            res.json({
                message: 'Berita berhasil diperbarui',
                data: berita
            });
        } catch (error) {
            res.status(500).json({
                message: 'Gagal memperbarui berita',
                error: error.message
            });
        }
    }
);

app.delete('/admin/berita/:id',
    authMiddleware,
    roleMiddleware('admin'),
    async (req, res) => {
        try {
            const berita = await Berita.findByIdAndDelete(
                req.params.id
            );

            if (!berita) {
                return res.status(404).json({
                    message: 'Berita tidak ditemukan'
                });
            }

            res.json({
                message: 'Berita berhasil dihapus'
            });
        } catch (error) {
            res.status(500).json({
                message: 'Gagal menghapus berita',
                error: error.message
            });
        }
    }
);

app.post(
    '/admin/berita/upload-image',
    authMiddleware,
    roleMiddleware('admin'),
    (req, res) => {
        uploadBerita.single('gambar')(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    message: error.message
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    message: 'Silakan pilih gambar terlebih dahulu'
                });
            }

            res.status(201).json({
                message: 'Gambar berhasil diunggah',
                gambar: `/uploads/berita/${req.file.filename}`
            });
        });
    }
);

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});