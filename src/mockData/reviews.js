const NAMES = ['Aarav S.', 'Priya M.', 'Rohan K.', 'Sneha P.', 'Vikram R.', 'Ananya D.', 'Mohit G.', 'Kavya N.', 'Arjun T.', 'Neha B.', 'Rahul V.', 'Isha C.'];
const TITLES = [
  ['Worth every rupee', 'Great quality and exactly as described. Delivery was quick and the packaging was solid.'],
  ['Very good', 'Does what I expected. Happy with the purchase and would recommend it to friends.'],
  ['Excellent product', 'Build and finish are better than I expected for this price. Using it daily without any issue.'],
  ['Good, but not perfect', 'Overall a good buy. Small things could be better, but nothing that spoils the experience.'],
  ['Satisfied', 'Looks as good as the pictures. Support helped quickly when I had a question.'],
  ['Highly recommended', 'Bought this after reading reviews and it did not disappoint. Value for money.'],
  ['Average experience', 'It is okay for the price. Expected slightly better quality in a few areas.'],
];

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);

// Builds a few reviews that always look the same for a given product.
export const makeReviews = (product) => {
  const base = hash(product.id);
  const count = 4 + (base % 3);
  return Array.from({ length: count }, (_, i) => {
    const h = hash(`${product.id}-${i}`);
    const [title, body] = TITLES[h % TITLES.length];
    const rating = Math.max(2, Math.min(5, Math.round(product.rating + ((h % 3) - 1) * 0.8)));
    const d = new Date();
    d.setDate(d.getDate() - (3 + (h % 120)));
    return { id: `${product.id}-r${i + 1}`, productId: product.id, author: NAMES[h % NAMES.length], rating, title, body, verified: h % 4 !== 0, date: d.toISOString(), helpful: h % 40 };
  });
};
