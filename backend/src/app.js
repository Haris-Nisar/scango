const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const logger = require('./config/logger');
const { corsOptions } = require('./config/cors');
const apiRoutes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');

const app = express();

// Behind Render/other proxies: use X-Forwarded-Proto so generated URLs are https
app.set('trust proxy', 1);

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../public/uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Security HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Serve static uploaded product images
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

// Product images are also stored in Firestore because the host disk is ephemeral
// (files vanish on every redeploy/restart). Serve them from there when not on disk.
app.get('/uploads/products/:file', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const doc = await db.collection('product_images').doc(req.params.file).get();
    if (!doc.exists) return res.status(404).end();
    const { content_type, data } = doc.data();
    res.set('Content-Type', content_type || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.send(Buffer.from(data, 'base64'));
  } catch (error) {
    logger.error('Serving product image failed: ' + error.message);
    return res.status(404).end();
  }
});

// Enable CORS (allowlist from CORS_ORIGINS; see config/cors.js)
app.use(cors(corsOptions));

// HTTP request logger
const morganStream = {
  write: (message) => logger.http(message.trim()),
};
app.use(morgan(':method :url :status :res[content-length] - :response-time ms', { stream: morganStream }));

// JSON & URL-encoded body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Base API routing
const apiPrefix = process.env.API_PREFIX || '/api/v1';
app.use(apiPrefix, require('./services/usage.service').middleware, apiRoutes);

// Root path fallback
app.get('/', (req, res) => {
  res.json({
    project: 'Scan&Go - Integrated Self-Checkout System API',
    version: '1.0.0',
    documentation: '/docs',
    healthCheck: `${apiPrefix}/health`,
  });
});

// 404 handler
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

module.exports = app;
