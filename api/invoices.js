import { isValidIsoDate, noStore, parsePositiveInt, withClient } from './_db.js';
import { assertCsrf, logAudit, requireRole } from './_auth.js';

const VALID_STATUSES = new Set(['pending', 'settled', 'overdue']);

export default async function handler(req, res) {
  noStore(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && !assertCsrf(req, res)) return;

  const rawId = req.query?.id;
  const id = rawId !== undefined ? parsePositiveInt(rawId) : null;
  if (rawId !== undefined && !id) {
    return res.status(400).json({ error: 'Valid invoice ID required' });
  }

  try {
    if (!(await requireRole(req, res, ['admin']))) return;

    return await withClient(async (client) => {
      if (req.method === 'GET') {
        if (id) {
          const result = await client.query(
            `SELECT i.id, i.booking_id, i.amount, i.status,
                    to_char(i.due_date, 'YYYY-MM-DD') AS due_date,
                    i.settled_at, i.created_at,
                    b.customer_name,
                    to_char(b.start_date, 'YYYY-MM-DD') AS start_date,
                    to_char(b.end_date, 'YYYY-MM-DD') AS end_date,
                    v.name AS vehicle_name
             FROM invoices i
             JOIN bookings b ON b.id = i.booking_id
             JOIN vehicles v ON v.id = b.vehicle_id
             WHERE i.id = $1`,
            [id]
          );
          if (!result.rows.length) return res.status(404).json({ error: 'Invoice not found' });
          return res.status(200).json(result.rows[0]);
        }
        const result = await client.query(
          `SELECT i.id, i.booking_id, i.amount, i.status,
                  to_char(i.due_date, 'YYYY-MM-DD') AS due_date,
                  i.settled_at, i.created_at,
                  b.customer_name,
                  to_char(b.start_date, 'YYYY-MM-DD') AS start_date,
                  to_char(b.end_date, 'YYYY-MM-DD') AS end_date,
                  v.name AS vehicle_name
           FROM invoices i
           JOIN bookings b ON b.id = i.booking_id
           JOIN vehicles v ON v.id = b.vehicle_id
           ORDER BY i.created_at DESC`
        );
        return res.status(200).json(result.rows);
      }

      const body = req.body || {};

      if (req.method === 'POST') {
        const bookingId = parsePositiveInt(body.booking_id);
        const amountNum = Number(body.amount);
        const status = String(body.status || 'pending').trim();
        const dueDate = String(body.due_date || '').trim();

        if (!bookingId || body.amount === undefined || body.amount === null || !dueDate) {
          return res.status(400).json({ error: 'booking_id, amount, and due_date are required' });
        }
        if (!Number.isFinite(amountNum) || Math.round(amountNum) <= 0) {
          return res.status(400).json({ error: 'amount must be a positive number' });
        }
        if (!VALID_STATUSES.has(status)) {
          return res.status(400).json({ error: 'Invalid invoice status' });
        }
        if (!isValidIsoDate(dueDate)) {
          return res.status(400).json({ error: 'due_date must be a valid YYYY-MM-DD date' });
        }

        const booking = await client.query('SELECT id FROM bookings WHERE id = $1', [bookingId]);
        if (!booking.rows.length) {
          return res.status(404).json({ error: 'Booking not found' });
        }

        const settledAt = status === 'settled' ? new Date().toISOString() : null;
        const amountInt = Math.round(amountNum);
        const result = await client.query(
          `INSERT INTO invoices (booking_id, amount, status, due_date, settled_at)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id, booking_id, amount, status, to_char(due_date, 'YYYY-MM-DD') AS due_date, settled_at, created_at`,
          [bookingId, amountInt, status, dueDate, settledAt]
        );
        await logAudit(req, 'invoice.created', 'invoice', { id: result.rows[0].id, booking_id: bookingId, amount: amountInt });
        return res.status(201).json(result.rows[0]);
      }

      if (req.method === 'PUT') {
        if (!id) return res.status(400).json({ error: 'Invoice ID required' });
        const { amount, status, due_date } = body;
        const fields = [];
        const values = [];
        let paramIdx = 1;

        if (amount !== undefined) {
          const amountNum = Number(amount);
          if (!Number.isFinite(amountNum) || Math.round(amountNum) <= 0) {
            return res.status(400).json({ error: 'amount must be a positive number' });
          }
          fields.push(`amount = $${paramIdx++}`);
          values.push(Math.round(amountNum));
        }
        if (status !== undefined) {
          const cleanStatus = String(status).trim();
          if (!VALID_STATUSES.has(cleanStatus)) {
            return res.status(400).json({ error: 'Invalid invoice status' });
          }
          fields.push(`status = $${paramIdx++}`);
          values.push(cleanStatus);
          if (cleanStatus === 'settled') fields.push('settled_at = NOW()');
          else fields.push('settled_at = NULL');
        }
        if (due_date !== undefined) {
          const cleanDue = String(due_date).trim();
          if (!isValidIsoDate(cleanDue)) {
            return res.status(400).json({ error: 'due_date must be a valid YYYY-MM-DD date' });
          }
          fields.push(`due_date = $${paramIdx++}`);
          values.push(cleanDue);
        }
        if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' });

        values.push(id);
        const result = await client.query(
          `UPDATE invoices SET ${fields.join(', ')} WHERE id = $${paramIdx}
           RETURNING id, booking_id, amount, status, to_char(due_date, 'YYYY-MM-DD') AS due_date, settled_at, created_at`,
          values
        );
        if (!result.rows.length) return res.status(404).json({ error: 'Invoice not found' });
        await logAudit(req, 'invoice.updated', 'invoice', { id: result.rows[0].id, fields: Object.keys(body) });
        return res.status(200).json(result.rows[0]);
      }

      if (req.method === 'DELETE') {
        if (!id) return res.status(400).json({ error: 'Invoice ID required' });
        const deleted = await client.query('DELETE FROM invoices WHERE id = $1 RETURNING id', [id]);
        if (!deleted.rows.length) return res.status(404).json({ error: 'Invoice not found' });
        await logAudit(req, 'invoice.deleted', 'invoice', { id });
        return res.status(200).json({ success: true });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    });
  } catch (err) {
    console.error('invoices API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
