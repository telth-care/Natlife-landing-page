// Sample order used by tests and the preview / test-send script.
export function sampleOrder(overrides = {}) {
  return {
    orderId: 'ord_7f3a9c21',
    orderNumber: 'NL-10234',
    createdAt: '2026-12-19T09:42:00.000Z',
    currency: 'INR',
    customer: { name: 'Ananya Raman', email: 'ananya.raman@example.com', phone: '+91 98400 12345' },
    items: [
      { name: 'Heritage red rice', sku: 'TRZ-RR-1KG', variant: '1 kg pack', quantity: 2, unitPrice: 1180 },
      { name: 'Forest honey selection', sku: 'JGL-HNY-500', variant: '500 g jar', quantity: 1, unitPrice: 899 },
      { name: 'Seven-grain breakfast', sku: 'TZU-7G-750', variant: '750 g', quantity: 1, unitPrice: 760 },
    ],
    totals: { subtotal: 4019, shipping: 120, discount: 200, tax: 0, total: 3939 },
    discountCode: 'WELCOME10',
    shippingAddress: { name: 'Ananya Raman', line1: '14 Lake View Road', line2: 'Flat 3B, T. Nagar', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600017', country: 'India' },
    payment: { status: 'paid', method: 'UPI', reference: 'pay_Q2x81LmA' },
    notes: 'Please leave with the security desk.',
    ...overrides,
  };
}
