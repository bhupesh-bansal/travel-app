import express from 'express';
import pool from '../db.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All booking routes are protected — user must be logged in

// POST /api/bookings/book
router.post('/book', protect, async (req, res) => {
    const { trip_id, seat_id, payment_method } = req.body;
    const user_id = req.user.id;

    if (!trip_id || !seat_id || !payment_method) {
        return res.status(400).json({ success: false, message: 'trip_id, seat_id and payment_method are required' });
    }

    try {
        const [result] = await pool.query(
            'CALL sp_book_ticket(?, ?, ?, ?)',
            [user_id, trip_id, seat_id, payment_method]
        );
        res.status(201).json({ success: true, message: 'Booking confirmed', data: result[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// POST /api/bookings/book_multiple
router.post('/book_multiple', protect, async (req, res) => {
    const { trip_id, quantity, payment_method } = req.body;
    const user_id = req.user.id;

    if (!trip_id || !quantity || !payment_method) {
        return res.status(400).json({ success: false, message: 'trip_id, quantity and payment_method are required' });
    }

    const qty = parseInt(quantity, 10);
    if (qty < 1 || qty > 5) return res.status(400).json({ success: false, message: 'Invalid quantity (1-5 limit)' });

    try {
        const [seats] = await pool.query(
            "SELECT seat_id FROM seats WHERE trip_id = ? AND seat_status = 'Available' LIMIT ?",
            [trip_id, qty]
        );

        if (seats.length < qty) {
            return res.status(400).json({ success: false, message: `Only ${seats.length} seats available.`});
        }

        const results = [];
        for (const seat of seats) {
            const [bRes] = await pool.query(
                'CALL sp_book_ticket(?, ?, ?, ?)',
                [user_id, trip_id, seat.seat_id, payment_method]
            );
            results.push(bRes[0]);
        }

        res.status(201).json({ success: true, message: `Successfully booked ${qty} seats.`, data: results });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// POST /api/bookings/cancel
router.post('/cancel', protect, async (req, res) => {
    const { booking_id } = req.body;
    const user_id = req.user.id;

    if (!booking_id) {
        return res.status(400).json({ success: false, message: 'booking_id is required' });
    }

    try {
        await pool.query('CALL sp_cancel_booking(?, ?)', [booking_id, user_id]);
        res.json({ success: true, message: 'Booking cancelled and refund processed' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// POST /api/bookings/waitlist
router.post('/waitlist', protect, async (req, res) => {
    const { trip_id } = req.body;
    const user_id = req.user.id;

    if (!trip_id) {
        return res.status(400).json({ success: false, message: 'trip_id is required' });
    }

    try {
        await pool.query('CALL sp_join_waitlist(?, ?)', [user_id, trip_id]);
        res.status(201).json({ success: true, message: 'Added to waitlist successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/bookings/my  — fetch logged-in user's bookings
router.get('/my', protect, async (req, res) => {
    const user_id = req.user.id;

    try {
        const [bookings] = await pool.query(
            'SELECT * FROM vw_user_booking_details WHERE user_id = ?',
            [user_id]
        );
        res.json({ success: true, bookings });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

export default router;