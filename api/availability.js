import { isValidIsoDate, noStore, withClient } from './_db.js';

export default async function handler(req, res) {
  noStore(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const startDate = String(req.query?.start_date || '').trim();
  const endDate = String(req.query?.end_date || '').trim();

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'start_date and end_date are required' });
  }
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    return res.status(400).json({ error: 'start_date and end_date must be valid YYYY-MM-DD dates' });
  }
  if (endDate <= startDate) {
    return res.status(400).json({ error: 'end_date must be after start_date' });
  }

  try {
    return await withClient(async (client) => {
      // Find vehicle IDs that have overlapping non-cancelled, non-completed bookings
      const result = await client.query(
        `SELECT DISTINCT vehicle_id FROM bookings
         WHERE status NOT IN ('cancelled', 'completed')
           AND start_date < $2
           AND end_date > $1`,
        [startDate, endDate]
      );
      const bookedVehicleIds = result.rows.map((r) => r.vehicle_id);
      return res.status(200).json({ booked_vehicle_ids: bookedVehicleIds });
    });
  } catch (err) {
    console.error('availability API error:', err);
    return res.status(500).json({ error: 'Unable to check availability' });
  }
}
