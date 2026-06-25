import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';
import seatMatrixRoutes from './routes/seatMatrixRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import { SeatMatrix, SGPGIMS_BASELINE, syncSeatMatrixBaseline } from './models/SeatMatrix.js';
import { fixRegistrationIdIndex, healMisclassifiedRejections } from './models/Candidate.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, '../frontend/dist');

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

function getLanAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((iface) => iface?.family === 'IPv4' && !iface.internal)
    .map((iface) => iface.address);
}

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/seat-matrix', seatMatrixRoutes);
app.use('/api/exports', exportRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CounselFlow API', examQuestions: 120, totalSeats: 60 });
});

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  console.log(`Serving frontend from ${frontendDist}`);
}

async function bootstrapSeatMatrix() {
  const count = await SeatMatrix.countDocuments();
  if (count === 0) {
    for (const row of SGPGIMS_BASELINE) {
      await SeatMatrix.create({ ...row, filled_seats: 0 });
    }
    console.log('SGPGIMS 60-seat baseline injected');
  }
  await syncSeatMatrixBaseline();
  console.log('Seat matrix synced to consolidated baseline');
}

async function start() {
  await connectDB();
  await fixRegistrationIdIndex();
  await healMisclassifiedRejections();
  await bootstrapSeatMatrix();
  app.listen(PORT, HOST, () => {
    console.log(`CounselFlow running on http://localhost:${PORT}`);
    for (const ip of getLanAddresses()) {
      console.log(`  LAN: http://${ip}:${PORT}`);
    }
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
