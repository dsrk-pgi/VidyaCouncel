import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { SeatMatrix, SGPGIMS_BASELINE, syncSeatMatrixBaseline } from '../models/SeatMatrix.js';

dotenv.config();

async function seedSeatMatrix() {
  await connectDB();
  await syncSeatMatrixBaseline();

  const total = SGPGIMS_BASELINE.reduce((sum, row) => sum + row.total_seats, 0);
  console.log(`Seat matrix synced: ${SGPGIMS_BASELINE.length} rows, ${total} total seats`);
  process.exit(0);
}

seedSeatMatrix().catch((err) => {
  console.error(err);
  process.exit(1);
});
