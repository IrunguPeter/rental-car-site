import { isValidIsoDate, noStore, parsePositiveInt, withClient } from './_db.js';
import { assertCsrf, logAudit, requireRole } from './_auth.js';

export default async function handler(req, res) {
  noStore(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && !assertCsrf(req, res)) return;

  const rawId = req.query?.id;
  const id = rawId !== undefined ? parsePositiveInt(rawId) : null;
  if (rawId !== undefined && !id) {
    return res.status(400).json({ error: 'Valid booking ID required' });
  }

  try {
    if (!(await requireRole(req, res, ['admin', 'worker']))) return;

    return await withClient(async (client) => {
      if (req.method === 'GET') {
        if (id) {
          const result = await client.query(
            `SELECT b.id, b.vehicle_id, v.name AS vehicle_name,
                    b.customer_name, b.customer_phone, b.customer_email,
                    to_char(b.start_date, 'YYYY-MM-DD') AS start_date,
                    to_char(b.end_date, 'YYYY-MM-DD') AS end_date,
                    b.status, b.created_at
             FROM bookings b
             LEFT JOIN vehicles v ON v.id = b.vehicle_id
             WHERE b.id = $1`,
            [id]
          );
          if (!result.rows.length) return res.status(404).json({ error: 'Booking not found' });
          return res.status(200).json(result.rows[0]);
        }
        const result = await client.query(
          `SELECT b.id, b.vehicle_id, v.name AS vehicle_name,
                  b.customer_name, b.customer_phone, b.customer_email,
                  to_char(b.start_date, 'YYYY-MM-DD') AS start_date,
                  to_char(b.end_date, 'YYYY-MM-DD') AS end_date,
                  b.status, b.created_at
           FROM bookings b
           LEFT JOIN vehicles v ON v.id = b.vehicle_id
           ORDER BY b.created_at DESC`
        );
        return res.status(200).json(result.rows);
      }

      if (req.method === 'POST') {
        const body = req.body || {};
        const vehicleId = parsePositiveInt(body.vehicle_id);
        const customerName = String(body.customer_name || '').trim();
        const customerPhone = body.customer_phone ? String(body.customer_phone).trim() : null;
        const customerEmail = body.customer_email ? String(body.customer_email).trim() : null;
        const startDate = String(body.start_date || '').trim();
        const endDate = String(body.end_date || '').trim();
        const status = String(body.status || 'pending').trim();

        if (!vehicleId || !customerName || !startDate || !endDate) {
          return res.status(400).json({ error: 'vehicle_id, customer_name, start_date, and end_date are required' });
        }
        if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
          return res.status(400).json({ error: 'start_date and end_date must be valid YYYY-MM-DD dates' });
        }
        if (endDate <= startDate) {
          return res.status(400).json({ error: 'end_date must be after start_date' });
        }

        const vehicle = await client.query('SELECT id FROM vehicles WHERE id = $1 AND status <> $2', [vehicleId, 'archived']);
        if (!vehicle.rows.length) return res.status(404).json({ error: 'Vehicle not found or archived' });

        const overlap = await client.query(
          `SELECT id FROM bookings
           WHERE vehicle_id = $1
             AND status NOT IN ('cancelled', 'completed')
             AND start_date < $3
             AND end_date > $2
           LIMIT 1`,
          [vehicleId, startDate, endDate]
        );
        if (overlap.rows.length) {
          return res.status(409).json({ error: 'Vehicle is already booked for part of those dates' });
        }

        const result = await client.query(
          `INSERT INTO bookings (vehicle_id, customer_name, customer_phone, customer_email, start_date, end_date, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id, vehicle_id, customer_name, customer_phone, customer_email,
                     to_char(start_date, 'YYYY-MM-DD') AS start_date,
                     to_char(end_date, 'YYYY-MM-DD') AS end_date,
                     status, created_at`,
          [vehicleId, customerName, customerPhone, customerEmail, startDate, endDate, status]
        );
        await logAudit(req, 'booking.created', 'booking', { id: result.rows[0].id, vehicle_id: vehicleId, customer_name: customerName });
        return res.status(201).json(result.rows[0]);
      }

      if (req.method === 'DELETE') {
        if (!id) return res.status(400).json({ error: 'Booking ID required' });
        const deleted = await client.query('DELETE FROM bookings WHERE id = $1 RETURNING id', [id]);
        if (!deleted.rows.length) return res.status(404).json({ error: 'Booking not found' });
        await logAudit(req, 'booking.deleted', 'booking', { id });
        return res.status(200).json({ success: true });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    });
  } catch (err) {
    console.error('bookings API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
