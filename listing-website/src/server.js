/**
 * server.js — Listing Website Backend
 * Simple Express server. No auth, read-only display.
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import productsRouter from './routes/products.js';
import blogsRouter    from './routes/blogs.js';
import servicesRouter from './routes/services.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app  = express();
const PORT = process.env.PORT || 3001;

// Static files
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.json());

// API Routes
app.use('/products', productsRouter);
app.use('/blogs',    blogsRouter);
app.use('/services', servicesRouter);

// HTML page routes
app.get('/',          (_, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.get('/products-page', (_, res) => res.sendFile(path.join(__dirname, '..', 'public', 'products.html')));
app.get('/blogs-page',    (_, res) => res.sendFile(path.join(__dirname, '..', 'public', 'blogs.html')));
app.get('/services-page', (_, res) => res.sendFile(path.join(__dirname, '..', 'public', 'services.html')));

app.listen(PORT, () => {
  console.log(`🚀 Listing website running at http://localhost:${PORT}`);
});
