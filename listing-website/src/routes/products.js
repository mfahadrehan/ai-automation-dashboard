import { Router } from 'express';
import { getProducts } from '../db/db.js';

const router = Router();

// GET /products — returns JSON array
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const products = await getProducts(limit);
    res.json({ success: true, data: products, count: products.length });
  } catch (err) {
    console.error('GET /products error:', err.message);
    res.status(500).json({ success: false, error: 'Failed to fetch products' });
  }
});

// GET /products/:id
router.get('/:id', async (req, res) => {
  try {
    const { pool } = await import('../db/db.js');
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
