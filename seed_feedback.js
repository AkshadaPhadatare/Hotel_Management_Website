const { promisePool: db } = require('./config/db');

async function seedFeedback() {
    try {
        console.log('Seeding feedback...');

        // Get some guest IDs
        const [guests] = await db.query('SELECT id FROM guests LIMIT 3');
        if (guests.length === 0) {
            console.log('No guests found to attach feedback to.');
            process.exit(0);
        }

        const feedbacks = [
            {
                guest_id: guests[0].id,
                rating: 5,
                comment: "Absolutely stunning resort! The staff was incredibly helpful and the room was pristine."
            },
            {
                guest_id: guests[0].id,
                rating: 4,
                comment: "Great experience overall, but the spa was fully booked."
            },
            {
                guest_id: guests[guests.length > 1 ? 1 : 0].id,
                rating: 5,
                comment: "Best vacation ever. The 'Suite' was worth every penny."
            }
        ];

        for (const f of feedbacks) {
            await db.query(
                'INSERT INTO feedback (guest_id, rating, comment) VALUES (?, ?, ?)',
                [f.guest_id, f.rating, f.comment]
            );
        }

        console.log('Feedback seeded successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Error seeding feedback:', err);
        process.exit(1);
    }
}

seedFeedback();
