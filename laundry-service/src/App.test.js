import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { checkArea, getAvailability, placeOrder } from './api/bookings';
import { createCaptcha } from './api/turnstile';
import { createCardForm, getCardToken } from './api/square';

jest.mock('./api/bookings', () => ({
  ...jest.requireActual('./api/bookings'),
  getAvailability: jest.fn(),
  placeOrder: jest.fn(),
  checkArea: jest.fn(),
}));

// Stand-in for Square's card form, which only loads from their site.
jest.mock('./api/turnstile', () => ({ createCaptcha: jest.fn() }));
jest.mock('./api/square', () => ({ createCardForm: jest.fn(), getCardToken: jest.fn() }));

const dayFromNow = (count) => {
  const { addDays, toDateString } = jest.requireActual('./api/bookings');
  return toDateString(addDays(new Date(), count));
};

beforeEach(() => {
  checkArea.mockResolvedValue({ area: 'city' });
  // No randomUUID, like older phones and pages opened without https.
  const { randomFillSync } = require('crypto');
  Object.defineProperty(window, 'crypto', { value: { getRandomValues: (bytes) => randomFillSync(bytes) }, configurable: true });
  window.scrollTo = jest.fn();
  window.history.replaceState(null, '');
  sessionStorage.clear();
  createCardForm.mockResolvedValue({ destroy: jest.fn() });
  getCardToken.mockResolvedValue('card-token');
  getAvailability.mockResolvedValue({
    earliestPickup: dayFromNow(1),
    latestPickup: dayFromNow(60),
    fullDays: [],
    prices: { bag: 35, sameDay: 5, extra: 2, surrounding: 10 },
    detergents: ['House Detergent'],
    premiumDetergents: ['Fancy Detergent'],
    extras: [
      { name: 'Stain treatment', choices: ['Our stain remover'], note: 'Keep them separate.' },
      { name: 'Scent beads', choices: ['Ocean', 'Forest'] },
    ],
    own: "I'm supplying my own",
    maxBags: 10,
    maxDaysToDropoff: 5,
    square: { applicationId: 'app', locationId: 'loc', scriptUrl: 'https://example.com/square.js' },
  });
});

const turnOnCaptcha = async () => {
  getAvailability.mockResolvedValue({ ...(await getAvailability()), captchaSiteKey: 'site-key' });
  const captcha = { reset: jest.fn(), remove: jest.fn() };
  createCaptcha.mockImplementation(async (key, element, onToken) => { onToken('captcha-token'); return captcha; });
  return captcha;
};

const openDay = () => document.querySelector('.react-datepicker__day:not(.react-datepicker__day--disabled)');

async function goToReview({ phone = '417-555-0100', bags = '1', scent = /^Ocean/, detergent = /^House/ } = {}) {
  render(<App />);
  userEvent.click(screen.getAllByText('Schedule Pickup')[0]);
  await screen.findByText('Choose your pickup day');
  userEvent.click(openDay());
  userEvent.click(openDay()); // Same day twice: same day drop off
  userEvent.click(screen.getByText('Next'));
  userEvent.type(screen.getByLabelText(/^Name/), 'Pat');
  userEvent.type(screen.getByLabelText(/^Email/), 'pat@example.com');
  userEvent.type(screen.getByLabelText(/^Phone/), phone);
  userEvent.type(screen.getByLabelText(/^Street/), '1 Main St');
  userEvent.type(screen.getByLabelText(/^City/), 'Springfield');
  userEvent.type(screen.getByLabelText(/^ZIP/), '65806');
  userEvent.clear(screen.getByLabelText(/bags/));
  userEvent.type(screen.getByLabelText(/bags/), bags);
  userEvent.click(screen.getByLabelText(detergent));
  userEvent.click(screen.getByLabelText('Scent beads'));
  if (scent) userEvent.click(within(screen.getByRole('radiogroup')).getByLabelText(scent));
  userEvent.click(screen.getByText('Next'));
  await waitFor(() => expect(screen.queryByRole('alert') || screen.queryByText('Place Order')).toBeInTheDocument());
  if (!screen.queryByText('Place Order')) return;
  userEvent.click(screen.getByLabelText(/Save my card/));
  await waitFor(() => expect(screen.getByText('Place Order')).toBeEnabled());
}

test('books a same day order', async () => {
  placeOrder.mockResolvedValue({
    orderNumber: 1001, pickupDate: dayFromNow(1), dropoffDate: dayFromNow(1), email: 'pat@example.com', total: 42,
  });
  await goToReview();
  expect(screen.getByText('Total: $42')).toBeInTheDocument();
  userEvent.click(screen.getByText('Place Order'));

  expect(await screen.findByText("You're booked!")).toBeInTheDocument();
  const order = placeOrder.mock.calls[0][0];
  expect(order.pickupDate).toBe(order.dropoffDate);
  expect(order).toMatchObject({ requestId: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/), cardToken: 'card-token', bags: 1, total: 42, detergent: 'House Detergent', extras: { 'Scent beads': 'Ocean' } });
});

test('sends the customer back to the dates if the day fills up', async () => {
  placeOrder.mockRejectedValue(Object.assign(new Error('That pickup day just filled up.'), { pickNewDay: true }));
  await goToReview();
  userEvent.click(screen.getByText('Place Order'));

  expect(await screen.findByText(/filled up/)).toBeInTheDocument();
  expect(await screen.findByText('Choose your pickup day')).toBeInTheDocument();
});

test("shows card problems without placing the order", async () => {
  placeOrder.mockClear();
  getCardToken.mockRejectedValue(new Error('Card number is not valid'));
  await goToReview();
  userEvent.click(screen.getByText('Place Order'));

  expect(await screen.findByRole('alert')).toHaveTextContent('Card number is not valid');
  expect(placeOrder).not.toHaveBeenCalled();
});

test('asks for a full phone number before the payment step', async () => {
  await goToReview({ phone: '555-0100' });
  expect(screen.getByRole('alert')).toHaveTextContent('phone number with area code');
  expect(screen.queryByText('Place Order')).not.toBeInTheDocument();
});

test('charges extras for every bag', async () => {
  await goToReview({ bags: '3' });
  expect(screen.getByText('Scent beads: Ocean, 3 x $2')).toBeInTheDocument();
  expect(screen.getByText('Total: $116')).toBeInTheDocument(); // 3 x $35 + 3 x $2 + $5 same day
});

test('sends the CAPTCHA result and gets a new one after a failed try', async () => {
  const captcha = await turnOnCaptcha();
  placeOrder.mockClear();
  placeOrder.mockRejectedValue(new Error('Your card was declined.'));
  await goToReview();
  userEvent.click(screen.getByText('Place Order'));

  expect(await screen.findByText('Your card was declined.')).toBeInTheDocument();
  expect(placeOrder.mock.calls[0][0].captchaToken).toBe('captcha-token');
  await waitFor(() => expect(captcha.reset).toHaveBeenCalledTimes(1));
});

test("doesn't allow an order until the CAPTCHA passes", async () => {
  await turnOnCaptcha();
  createCaptcha.mockImplementation(async () => ({ reset: jest.fn(), remove: jest.fn() }));
  await expect(goToReview()).rejects.toThrow(); // Place Order never becomes clickable
  expect(screen.getByText('Place Order')).toBeDisabled();
});

test('adds the surrounding area fee', async () => {
  checkArea.mockResolvedValue({ area: 'surrounding' });
  await goToReview();
  expect(screen.getByText('Pickup outside Springfield city limits: $10')).toBeInTheDocument();
  expect(screen.getByText('Total: $52')).toBeInTheDocument();
});

test("stops at the address if we don't serve it", async () => {
  checkArea.mockRejectedValue(new Error('That address is outside our service area.'));
  await goToReview();
  expect(screen.getByRole('alert')).toHaveTextContent('outside our service area');
  expect(screen.queryByText('Place Order')).not.toBeInTheDocument();
});

test("doesn't charge for an extra the customer supplies", async () => {
  await goToReview({ bags: '3', scent: /^I'm supplying/ });
  expect(screen.getByText('Scent beads: Your own, no charge')).toBeInTheDocument();
  expect(screen.getByText('Total: $110')).toBeInTheDocument();
});

test('asks which product to use for a ticked extra', async () => {
  await goToReview({ scent: null });
  expect(screen.getByRole('alert')).toHaveTextContent('choose an option for scent beads');
});

test("the phone's Back button goes back one step and keeps the details", async () => {
  await goToReview();
  window.history.back();
  expect(await screen.findByLabelText(/^Name/)).toHaveValue('Pat');
  window.history.back();
  expect(await screen.findByText('Your days are set')).toBeInTheDocument();
  window.history.back();
  expect(await screen.findByText('How it works')).toBeInTheDocument();

  userEvent.click(screen.getAllByText('Schedule Pickup')[1]); // The one under the prices
  expect(await screen.findByText('Your days are set')).toBeInTheDocument();
  userEvent.click(screen.getByText('Next'));
  expect(screen.getByLabelText(/^Name/)).toHaveValue('Pat');
});

test('forgets the saved details once the order is placed', async () => {
  placeOrder.mockResolvedValue({
    orderNumber: 1001, pickupDate: dayFromNow(1), dropoffDate: dayFromNow(1), email: 'pat@example.com', total: 42,
  });
  await goToReview();
  expect(sessionStorage).toHaveLength(1);
  userEvent.click(screen.getByText('Place Order'));
  await screen.findByText("You're booked!");
  expect(sessionStorage).toHaveLength(0);
  window.history.back();
  expect(await screen.findByText('How it works')).toBeInTheDocument();
});

test('charges for a premium detergent on every bag', async () => {
  await goToReview({ bags: '3', detergent: /^Fancy Detergent \(\+\$2 per bag\)/ });
  expect(screen.getByText('Detergent: Fancy Detergent, 3 x $2')).toBeInTheDocument();
  expect(screen.getByText('Total: $122')).toBeInTheDocument(); // 3 x $35 + 3 x $2 + 3 x $2 + $5 same day
});

test('still works if the server has no premium detergents', async () => {
  const { premiumDetergents, ...older } = await getAvailability();
  getAvailability.mockResolvedValue(older);
  await goToReview();
  expect(screen.getByText('Detergent: House Detergent, included')).toBeInTheDocument();
  expect(screen.getByText('Total: $42')).toBeInTheDocument();
});
