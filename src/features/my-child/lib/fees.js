// Fee status as C5 sends it. Overdue is worked out by the server (business time zone).
export const FEE_STATUS = { PAID: 'Paid', PENDING: 'Pending', OVERDUE: 'Overdue' };

// A fee still to be paid at the front desk.
export const isFeeDue = (fee) => fee.status === FEE_STATUS.PENDING || fee.status === FEE_STATUS.OVERDUE;

export const FEE_TONE = { [FEE_STATUS.PAID]: 'success', [FEE_STATUS.PENDING]: 'warning', [FEE_STATUS.OVERDUE]: 'danger' };
