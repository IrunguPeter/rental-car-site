import { createHash } from 'crypto';
import { noStore, parsePositiveInt, withClient } from './_db.js';
import { assertCsrf, logAudit, requireRole } from './_auth.js';

const VALID_STATUSES = new Set(['available', 'archived', 'unavailable']);
const MAX_IMAGES = 8;

function sanitizeImages(value) {
  if (!Array.isArray(value)) return null;
  if (value.length > MAX_IMAGES) return null;
  const seen = new Set();
  const clean = [];
  for (const item of value) {
    if (typeof item !== 'string') return null;
    const raw = item.trim();
    if (!raw) continue;
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return null;
    }
    if (!seen.has(raw)) {
      seen.add(raw);
      clean.push(raw);
    }
  }
  return clean;
}

export default async function handler(req, res) {
  noStore(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    if (!assertCsrf(req, res)) return;
    if (!(await requireRole(req, res, ['admin']))) return;
  }

  if (req.method === 'POST' && req.query?.action === 'sign-upload') {
    const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    const apiKey = String(process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = String(process.env.CLOUDINARY_API_SECRET || '').trim();
    const folder = String(process.env.CLOUDINARY_UPLOAD_FOLDER || 'rental-car-site/vehicles').trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return res.status(503).json({
        error: 'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Vercel.',
      });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
    const signature = createHash('sha1').update(`${paramsToSign}${apiSecret}`).digest('hex');

    return res.status(200).json({
      cloudName,
      apiKey,
      folder,
      timestamp,
      signature,
    });
  }

  const rawId = req.query?.id;
  const id = rawId !== undefined ? parsePositiveInt(rawId) : null;
  if (rawId !== undefined && !id) {
    return res.status(400).json({ error: 'Valid vehicle ID required' });
  }

  try {
    return await withClient(async (client) => {
      if (req.method === 'GET') {
        if (id) {
          const result = await client.query(
            'SELECT id, name, type, price, status, images, created_at FROM vehicles WHERE id = $1',
            [id]
          );
          if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
          return res.status(200).json(result.rows[0]);
        }
        const result = await client.query(
          'SELECT id, name, type, price, status, images, created_at FROM vehicles ORDER BY created_at DESC'
        );
        return res.status(200).json(result.rows);
      }

      const body = req.body || {};

      if (req.method === 'POST') {
        const name = String(body.name || '').trim();
        const type = String(body.type || '').trim();
        const rawPrice = body.price;
        const status = String(body.status || 'available').trim();
        const priceNum = Number(rawPrice);

        if (!name || !type || rawPrice === undefined || rawPrice === null || rawPrice === '') {
          return res.status(400).json({ error: 'name, type, and price are required' });
        }
        if (!Number.isFinite(priceNum) || priceNum < 0) {
          return res.status(400).json({ error: 'price must be a non-negative number' });
        }
        if (!VALID_STATUSES.has(status)) {
          return res.status(400).json({ error: 'Invalid vehicle status' });
        }
        const images = body.images === undefined ? [] : sanitizeImages(body.images);
        if (images === null) {
          return res.status(400).json({ error: `images must be an array of up to ${MAX_IMAGES} HTTPS Cloudinary URLs` });
        }

        const result = await client.query(
          'INSERT INTO vehicles (name, type, price, status, images) VALUES ($1, $2, $3, $4, $5::jsonb) RETURNING id, name, type, price, status, images, created_at',
          [name, type, Math.round(priceNum), status, JSON.stringify(images)]
        );
        await logAudit(req, 'vehicle.created', 'vehicle', { id: result.rows[0].id, name });
        return res.status(201).json(result.rows[0]);
      }

      if (req.method === 'PUT') {
        if (!id) return res.status(400).json({ error: 'Vehicle ID required' });
        const { name, type, price, status } = body;
        const fields = [];
        const values = [];
        let paramIdx = 1;

        if (name !== undefined) {
          const cleanName = String(name).trim();
          if (!cleanName) return res.status(400).json({ error: 'Vehicle name cannot be empty' });
          fields.push(`name = $${paramIdx++}`);
          values.push(cleanName);
        }
        if (type !== undefined) {
          const cleanType = String(type).trim();
          if (!cleanType) return res.status(400).json({ error: 'Vehicle type cannot be empty' });
          fields.push(`type = $${paramIdx++}`);
          values.push(cleanType);
        }
        if (price !== undefined) {
          const priceNum = Number(price);
          if (!Number.isFinite(priceNum) || priceNum < 0) {
            return res.status(400).json({ error: 'price must be a non-negative number' });
          }
          fields.push(`price = $${paramIdx++}`);
          values.push(Math.round(priceNum));
        }
        if (status !== undefined) {
          const cleanStatus = String(status).trim();
          if (!VALID_STATUSES.has(cleanStatus)) {
            return res.status(400).json({ error: 'Invalid vehicle status' });
          }
          fields.push(`status = $${paramIdx++}`);
          values.push(cleanStatus);
        }
        if (body.images !== undefined) {
          const cleanImages = sanitizeImages(body.images);
          if (cleanImages === null) {
            return res.status(400).json({ error: `images must be an array of up to ${MAX_IMAGES} HTTPS Cloudinary URLs` });
          }
          fields.push(`images = $${paramIdx++}::jsonb`);
          values.push(JSON.stringify(cleanImages));
        }
        if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' });

        values.push(id);
        const result = await client.query(
          `UPDATE vehicles SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING id, name, type, price, status, images, created_at`,
          values
        );
        if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
        await logAudit(req, 'vehicle.updated', 'vehicle', { id: result.rows[0].id, fields: Object.keys(body) });
        return res.status(200).json(result.rows[0]);
      }

      if (req.method === 'DELETE') {
        if (!id) return res.status(400).json({ error: 'Vehicle ID required' });
        const deleted = await client.query('DELETE FROM vehicles WHERE id = $1 RETURNING id', [id]);
        if (!deleted.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
        await logAudit(req, 'vehicle.deleted', 'vehicle', { id });
        return res.status(200).json({ success: true });
      }

      return res.status(405).json({ error: 'Method not allowed' });
    });
  } catch (err) {
    console.error('vehicles API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
