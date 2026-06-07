import { Router } from 'express';
import { getServices } from '../db/db.js';

const router = Router();

// GET /services — returns JSON array
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const services = await getServices(limit);
    res.json({ success: true, data: services, count: services.length });
  } catch (err) {
    console.error('GET /services error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch services' });
  }
});

// GET /services/:id
router.get('/:id', async (req, res) => {
  try {
    const { pool } = await import('../db/db.js');
    const result = await pool.query('SELECT * FROM services WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
