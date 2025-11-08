const express = require('express');
const multer = require('multer');
const { Worker } = require('worker_threads');
const path = require('path');
const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const worker = new Worker(path.join(__dirname, '../workers/uploadWorker.js'), {
    workerData: {
      fileBuffer: req.file.buffer,
      filename: req.file.originalname,
      mongoUri: process.env.MONGO_URI
    }
  });

  worker.on('message', msg => {
    if (msg.success) res.json({ message: `Inserted ${msg.inserted} rows successfully.` });
    else res.status(500).json({ error: msg.error });
  });

  worker.on('error', err => res.status(500).json({ error: err.message }));
  worker.on('exit', code => { if (code !== 0) console.error('Worker stopped with code', code); });
});

module.exports = router;
