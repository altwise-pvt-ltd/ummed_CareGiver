// A fee still to be paid at the front desk.
export const isFeeDue = (fee) => fee.status === 'Pending' || fee.status === 'Overdue';
export const FEE_TONE = { Paid: 'success', Pending: 'warning', Overdue: 'danger' };
