import express from 'express';
import pool from '../db.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/trips/search?source=Delhi&destination=Mumbai&date=2026-04-10
router.get('/search', async (req, res) => {
    const { source, destination, date } = req.query;

    if (!source || !destination || !date) {
        return res.status(400).json({ success: false, message: 'source, destination and date are required' });
    }

    try {
        const [rows] = await pool.query(
            'CALL sp_search_trips(?, ?, ?)',
            [source, destination, date]
        );
        // MySQL stored procedure results come in rows[0]
        res.json({ success: true, trips: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/trips/all  — must be BEFORE /:id/seats to avoid route collision
router.get('/all', async (req, res) => {
    try {
        const [trips] = await pool.query(`
            SELECT 
                t.trip_id, r.source, r.destination, v.vehicle_label AS vehicle_name,
                v.vehicle_type, t.departure_time, t.arrival_time, 
                t.current_price AS fare, t.base_price AS base_fare,
                (SELECT COUNT(*) FROM seats WHERE trip_id = t.trip_id AND seat_status = 'Available') AS available_seats
            FROM trips t
            JOIN routes r ON t.route_id = r.route_id
            JOIN vehicles v ON t.vehicle_id = v.vehicle_id
            WHERE t.status = 'Scheduled'
              AND t.departure_time >= NOW()
            ORDER BY t.departure_time ASC
        `);
        res.json({ success: true, trips });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/trips/:id/seats  — get available seats for a trip
router.get('/:id/seats', protect, async (req, res) => {
    const tripId = req.params.id;

    try {
        const [seats] = await pool.query(
            `SELECT seat_id, seat_number, seat_status 
       FROM seats WHERE trip_id = ? ORDER BY seat_number`,
            [tripId]
        );
        res.json({ success: true, seats });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

export default router;