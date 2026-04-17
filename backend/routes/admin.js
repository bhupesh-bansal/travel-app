import express from 'express';
import pool from '../db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// All admin routes require login + admin role
router.use(protect, adminOnly);

// GET /api/admin/trips  — all trips with occupancy & revenue
router.get('/trips', async (req, res) => {
    try {
        const [trips] = await pool.query(`
            SELECT t.trip_id, r.source, r.destination, v.vehicle_label AS vehicle_name,
                   t.departure_time, t.status, t.current_price, v.total_seats,
                   COUNT(DISTINCT CASE WHEN b.status != 'cancelled' THEN b.booking_id END) AS booked_seats,
                   COUNT(DISTINCT CASE WHEN b.status != 'cancelled' THEN b.booking_id END) * t.current_price AS total_revenue,
                   ROUND(
                     COUNT(DISTINCT CASE WHEN b.status != 'cancelled' THEN b.booking_id END)
                     / v.total_seats * 100, 1
                   ) AS occupancy_pct
            FROM trips t
            JOIN routes r ON t.route_id = r.route_id
            JOIN vehicles v ON t.vehicle_id = v.vehicle_id
            LEFT JOIN bookings b ON b.trip_id = t.trip_id
            GROUP BY t.trip_id, r.source, r.destination, v.vehicle_label,
                     t.departure_time, t.status, t.current_price, v.total_seats
            ORDER BY t.departure_time DESC
        `);
        res.json({ success: true, trips });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/admin/routes  — most booked routes
router.get('/routes', async (req, res) => {
    try {
        const [routes] = await pool.query('SELECT * FROM vw_most_booked_routes');
        res.json({ success: true, routes });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/admin/revenue  — revenue per trip
router.get('/revenue', async (req, res) => {
    try {
        const [revenue] = await pool.query('SELECT * FROM vw_revenue_per_trip');
        res.json({ success: true, revenue });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// GET /api/admin/users  — all users
router.get('/users', async (req, res) => {
    try {
        const [users] = await pool.query(
            'SELECT user_id, username, email, name, phone, role, created_at FROM users'
        );
        res.json({ success: true, users });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// GET /api/admin/system_data  — fetch available routes and vehicles
router.get('/system_data', async (req, res) => {
    try {
        const [routes] = await pool.query('SELECT route_id, source, destination FROM routes');
        const [vehicles] = await pool.query('SELECT vehicle_id, vehicle_label, total_seats FROM vehicles');
        res.json({ success: true, routes, vehicles });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// POST /api/admin/trip  — create a new trip
router.post('/trip', async (req, res) => {
    const { source, destination, vehicle_type, total_seats, departure_time, arrival_time, base_price, current_price } = req.body;
    if (!source || !destination || !vehicle_type || !departure_time || !arrival_time || !base_price || !current_price) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        let vehicle_id;
        let requestedSeats = parseInt(total_seats) || 20;

        const [existingAuth] = await connection.query('SELECT vehicle_id FROM vehicles WHERE vehicle_type = ? AND total_seats = ? LIMIT 1', [vehicle_type, requestedSeats]);
        
        if (existingAuth.length > 0) {
            vehicle_id = existingAuth[0].vehicle_id;
        } else {
            const label = vehicle_type.charAt(0).toUpperCase() + vehicle_type.slice(1);
            const [vRes] = await connection.query('INSERT INTO vehicles (vehicle_label, vehicle_type, total_seats, vehicle_code) VALUES (?, ?, ?, ?)', [label, vehicle_type, requestedSeats, 'NEW-' + Date.now()]);
            vehicle_id = vRes.insertId;
        }

        let route_id;
        const [existingRoute] = await connection.query('SELECT route_id FROM routes WHERE source = ? AND destination = ? LIMIT 1', [source, destination]);
        if (existingRoute.length > 0) {
            route_id = existingRoute[0].route_id;
        } else {
            const [rRes] = await connection.query('INSERT INTO routes (source, destination, distance_km) VALUES (?, ?, ?)', [source, destination, 10.0]);
            route_id = rRes.insertId;
        }

        const [result] = await connection.query(
            'INSERT INTO trips (route_id, vehicle_id, departure_time, arrival_time, base_price, current_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [route_id, vehicle_id, departure_time, arrival_time, base_price, current_price, 'Scheduled']
        );

        await connection.commit();
        res.json({ success: true, message: 'Trip deployed with custom seats successfully!' });
    } catch (err) {
        if (connection) await connection.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        if (connection) connection.release();
    }
});

// DELETE /api/admin/trip/:id  — delete a specific trip
router.delete('/trip/:id', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [bookings] = await connection.query('SELECT COUNT(*) as count FROM bookings WHERE trip_id = ? AND status != "cancelled"', [req.params.id]);
        if (bookings[0].count > 0) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Cannot delete trip with active bookings.' });
        }

        await connection.query('DELETE FROM trips WHERE trip_id = ?', [req.params.id]);
        await connection.commit();
        res.json({ success: true, message: 'Trip completely deleted.' });
    } catch (err) {
        if (connection) await connection.rollback();
        res.status(500).json({ success: false, message: err.message });
    } finally {
        if (connection) connection.release();
    }
});

export default router;