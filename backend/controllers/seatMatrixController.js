import { SeatMatrix } from '../models/SeatMatrix.js';

export async function getSeatMatrix(req, res) {
  try {
    const rows = await SeatMatrix.find().sort({ mainCategory: 1, subCategory: 1 });
    const enriched = rows.map((row) => ({
      ...row.toObject(),
      remaining_seats: row.total_seats - row.filled_seats,
    }));

    const totals = enriched.reduce(
      (acc, row) => {
        acc.total_seats += row.total_seats;
        acc.filled_seats += row.filled_seats;
        acc.remaining_seats += row.remaining_seats;
        return acc;
      },
      { total_seats: 0, filled_seats: 0, remaining_seats: 0 }
    );

    res.json({ rows: enriched, totals });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function checkSeatAvailability(req, res) {
  try {
    const { mainCategory, subCategory } = req.query;
    const row = await SeatMatrix.findOne({ mainCategory, subCategory });
    if (!row) return res.status(404).json({ error: 'Seat matrix row not found' });

    const remaining = row.total_seats - row.filled_seats;
    res.json({
      mainCategory,
      subCategory,
      total_seats: row.total_seats,
      filled_seats: row.filled_seats,
      remaining_seats: remaining,
      available: remaining > 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
