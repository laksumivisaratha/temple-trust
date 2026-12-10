export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (value) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const DONATION_PURPOSES = [
  'General Temple Maintenance',
  'Annadhanam',
  'Temple Renovation',
  'Daily Pooja',
  'Education and Charity',
  'Festival Contributions',
];

export const EXPENSE_CATEGORIES = [
  'Temple Maintenance',
  'Electricity and Water',
  'Annadhanam',
  'Employee Salaries',
  'Festival Arrangements',
  'Renovation',
  'Pooja Materials',
  'Charity Activities',
];

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};
