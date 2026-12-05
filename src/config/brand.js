import logo from '../assets/logo.svg';

export const brand = { name: 'Dine', poweredBy: 'DineOS', logo };

export const ORDER_STEPS = ['Received', 'Preparing', 'Ready', 'Served'];
export const ORDER_STEP_INDEX = { pending: 0, preparing: 1, ready: 2, served: 3 };

export const STATUS_COPY = {
  pending: 'Waiting for the kitchen to accept',
  preparing: 'Being prepared',
  ready: 'Ready, on its way to your table',
  served: 'Served. Enjoy your meal!',
  rejected: 'The kitchen could not prepare this order',
  cancelled: 'This order was cancelled',
};

export const REQUESTS = {
  call_waiter: { title: 'Call a waiter', text: 'Someone will come to your table', done: 'A waiter has been called' },
  clean_table: { title: 'Clean the table', text: 'Ask for the table to be cleaned', done: 'Cleaning has been requested' },
  request_bill: { title: 'Request the bill', text: 'We will bring the bill to your table', done: 'The bill has been requested' },
};
