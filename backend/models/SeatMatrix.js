import mongoose from 'mongoose';

const seatMatrixSchema = new mongoose.Schema(
  {
    mainCategory: {
      type: String,
      enum: ['UR', 'EWS', 'OBC', 'SC', 'ST'],
      required: true,
    },
    subCategory: {
      type: String,
      enum: ['OPEN', 'PH', 'EX', 'FF', 'NCC'],
      required: true,
    },
    total_seats: { type: Number, required: true, min: 0 },
    filled_seats: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

seatMatrixSchema.index({ mainCategory: 1, subCategory: 1 }, { unique: true });

seatMatrixSchema.virtual('remaining_seats').get(function remainingSeats() {
  return Math.max(0, this.total_seats - this.filled_seats);
});

seatMatrixSchema.set('toJSON', { virtuals: true });
seatMatrixSchema.set('toObject', { virtuals: true });

export const SeatMatrix = mongoose.model('SeatMatrix', seatMatrixSchema);

export const SGPGIMS_BASELINE = [
  { mainCategory: 'UR', subCategory: 'OPEN', total_seats: 21 },
  { mainCategory: 'UR', subCategory: 'PH', total_seats: 1 },
  { mainCategory: 'UR', subCategory: 'EX', total_seats: 1 },
  { mainCategory: 'UR', subCategory: 'FF', total_seats: 1 },
  { mainCategory: 'UR', subCategory: 'NCC', total_seats: 0 },
  { mainCategory: 'EWS', subCategory: 'OPEN', total_seats: 5 },
  { mainCategory: 'EWS', subCategory: 'PH', total_seats: 1 },
  { mainCategory: 'EWS', subCategory: 'EX', total_seats: 0 },
  { mainCategory: 'EWS', subCategory: 'FF', total_seats: 0 },
  { mainCategory: 'EWS', subCategory: 'NCC', total_seats: 0 },
  { mainCategory: 'OBC', subCategory: 'OPEN', total_seats: 16 },
  { mainCategory: 'OBC', subCategory: 'PH', total_seats: 1 },
  { mainCategory: 'OBC', subCategory: 'EX', total_seats: 0 },
  { mainCategory: 'OBC', subCategory: 'FF', total_seats: 0 },
  { mainCategory: 'OBC', subCategory: 'NCC', total_seats: 0 },
  { mainCategory: 'SC', subCategory: 'OPEN', total_seats: 11 },
  { mainCategory: 'SC', subCategory: 'PH', total_seats: 1 },
  { mainCategory: 'SC', subCategory: 'EX', total_seats: 0 },
  { mainCategory: 'SC', subCategory: 'FF', total_seats: 0 },
  { mainCategory: 'SC', subCategory: 'NCC', total_seats: 0 },
  { mainCategory: 'ST', subCategory: 'OPEN', total_seats: 1 },
  { mainCategory: 'ST', subCategory: 'PH', total_seats: 0 },
  { mainCategory: 'ST', subCategory: 'EX', total_seats: 0 },
  { mainCategory: 'ST', subCategory: 'FF', total_seats: 0 },
  { mainCategory: 'ST', subCategory: 'NCC', total_seats: 0 },
];

export async function syncSeatMatrixBaseline() {
  for (const row of SGPGIMS_BASELINE) {
    const existing = await SeatMatrix.findOne({
      mainCategory: row.mainCategory,
      subCategory: row.subCategory,
    });

    if (existing) {
      existing.total_seats = row.total_seats;
      if (existing.filled_seats > row.total_seats) {
        existing.filled_seats = row.total_seats;
      }
      await existing.save();
    } else {
      await SeatMatrix.create({ ...row, filled_seats: 0 });
    }
  }
}
