import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const generateToken = (user) =>
    jwt.sign(
        { id: user.user_id, username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { username, email, password, name, phone } = req.body;

    if (!username || !email || !password || !name || !phone) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    try {
        // Check if username or email already exists
        const [existing] = await pool.query(
            'SELECT user_id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existing.length > 0) {
            return res.status(409).json({ success: false, message: 'Username or email already taken' });
        }

        // Hash password using SHA2-256 to match your DB schema
        const hashedPassword = bcrypt.hashSync(password, 10);

        await pool.query(
            'INSERT INTO users (username, email, password_hash, name, phone) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashedPassword, name, phone]
        );

        res.status(201).json({ success: true, message: 'User registered successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username and password required' });
    }

    try {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const user = rows[0];
        const isMatch = bcrypt.compareSync(password, user.password_hash);

        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const token = generateToken(user);

        res.json({
            success: true,
            token,
            user: {
                id: user.user_id,
                username: user.username,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

export default router;