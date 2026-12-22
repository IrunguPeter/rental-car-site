import { noStore, withClient } from './_db.js';
import { assertCsrf, logAudit, requireRole } from './_auth.js';

function setCors(res, req) {
  const allowedOrigin = process.env.SITE_URL;
  const origin = req.headers.origin;
  if (allowedOrigin && origin === allowedOrigin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With');
}

async function notifyOwner(lead) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFICATION_EMAIL;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !to || !from) return false;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `New rental enquiry from ${lead.name}`,
      text: [
        `Name: ${lead.name}`,
        `Phone: ${lead.phone}`,
        lead.email ? `Email: ${lead.email}` : '',
        '',
        lead.message,
        '',
        'Open the admin dashboard to manage this lead.'
      ].filter(Boolean).join('\n')
    })
  });
  return response.ok;
}

export default async function handler(req, res) {
  noStore(res);
  setCors(res, req);
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    if (!(await requireRole(req, res, ['admin', 'worker']))) return;
    try {
      return await withClient(async (client) => {
        const result = await client.query(
          `SELECT id, name, phone, email, message, status, created_at
           FROM leads ORDER BY created_at DESC LIMIT 200`
        );
        return res.status(200).json(result.rows);
      });
    } catch (error) {
      console.error('leads list API error:', error);
      return res.status(500).json({ error: 'Unable to load leads' });
    }
  }

  if (req.method === 'PATCH') {
    if (!assertCsrf(req, res)) return;
    if (!(await requireRole(req, res, ['admin', 'worker']))) return;
    const id = Number(req.query?.id);
    const status = String(req.body?.status || '').trim();
    const validStatuses = new Set(['new', 'contacted', 'converted', 'closed']);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Valid lead ID required' });
    if (!validStatuses.has(status)) return res.status(400).json({ error: 'Invalid lead status' });
    try {
      return await withClient(async (client) => {
        const result = await client.query(
          `UPDATE leads SET status = $1 WHERE id = $2
           RETURNING id, name, phone, email, message, status, created_at`,
          [status, id]
        );
        if (!result.rows.length) return res.status(404).json({ error: 'Lead not found' });
        await logAudit(req, 'lead.status_updated', 'lead', { id, status });
        return res.status(200).json(result.rows[0]);
      });
    } catch (error) {
      console.error('lead update API error:', error);
      return res.status(500).json({ error: 'Unable to update lead' });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, phone, email = '', message } = req.body || {};
  if (!name || !phone || !message) return res.status(400).json({ error: 'Name, phone, and message are required' });
  if (String(name).trim().length < 2 || String(phone).trim().length < 7) return res.status(400).json({ error: 'Please provide a valid name and phone number' });
  if (String(message).trim().length < 10) return res.status(400).json({ error: 'Please include a little more detail about your trip' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) return res.status(400).json({ error: 'Please provide a valid email address' });

  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return res.status(500).json({ error: 'Enquiry service is not configured' });

  try {
    const lead = await withClient(async (client) => {
      const result = await client.query(
        `INSERT INTO leads (name, phone, email, message)
         VALUES ($1, $2, NULLIF($3, ''), $4)
         RETURNING id, name, phone, email, message, status, created_at`,
        [String(name).trim(), String(phone).trim(), String(email).trim(), String(message).trim()]
      );
      return result.rows[0];
    });

    let emailNotified = false;
    try { emailNotified = await notifyOwner(lead); } catch (error) { console.error('lead notification error:', error); }
    return res.status(201).json({ success: true, lead_id: lead.id, created_at: lead.created_at, email_notified: emailNotified });
  } catch (error) {
    console.error('leads API error:', error);
    return res.status(500).json({ error: 'We could not save your enquiry. Please use WhatsApp instead.' });
  }
}
