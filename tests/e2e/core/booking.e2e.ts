import { addTickets, continueToPayment, openTickets } from '../support/booking';
import { performances, users } from '../support/data';
import { expect, test } from '../support/test';

test('booking tickets reaches payment with the right seats and price @iphone', async ({
  pageFor
}, { project }) => {
  const page = await pageFor(
    project.name === 'core-iphone' ? users.iphoneBooker : users.booker
  );
  await openTickets(page, performances.booking);
  await addTickets(page, performances.booking, 2);
  await continueToPayment(page);
  await expect(page.getByText('2 Tickets')).toBeVisible();
  // Square is blocked here, so the button is on the page but can't be used
  await expect(page.getByRole('button', { name: 'Pay £26.65' })).toBeAttached();
});

test('an unfinished booking can be resumed', async ({ pageFor }) => {
  const { slug, id } = performances.resume;
  const page = await pageFor(users.resumer);
  await openTickets(page, performances.resume);
  await addTickets(page, performances.resume, 2);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page).toHaveURL((url) =>
    url.pathname.endsWith('/accessibility')
  );

  await page.goto(`/production/${slug}/book/${id}`);
  await expect(page.getByText('Resume previous booking?')).toBeVisible();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await page.getByRole('button', { name: 'Continue Booking' }).click();
  await expect(
    page.getByRole('row', { name: /Accessible Companion\s+2\s+£21\.00/ })
  ).toBeVisible();
});

test('the last seat can only be reserved once', async ({ pageFor }) => {
  const winner = await pageFor(users.lastSeatWinner);
  const loser = await pageFor(users.lastSeatLoser);

  // Section B is already full in the seed data. Section A has one seat left.
  await openTickets(loser, performances.lastSeat);
  await expect(loser.getByText('Sold Out')).toHaveCount(1);

  await openTickets(winner, performances.lastSeat);
  await addTickets(winner, performances.lastSeat, 1);
  await winner.getByRole('button', { name: 'Next' }).click();
  await expect(winner).toHaveURL((url) =>
    url.pathname.endsWith('/accessibility')
  );

  await openTickets(loser, performances.lastSeat);
  await expect(loser.getByText('Sold Out')).toHaveCount(2);
});

test('a booking is visible to its owner only', async ({ pageFor }) => {
  const owner = await pageFor(users.bookingOwner);
  await owner.goto('/user/booking/BK0000002030');
  await expect(owner.getByText('Reference - BK0000002030')).toBeVisible();
  await owner.getByRole('heading', { name: 'View Tickets' }).click();
  await expect(owner.getByText('Booking Ref: BK0000002030')).toHaveCount(2);

  const stranger = await pageFor(users.stranger);
  await stranger.goto('/user/booking/BK0000002030');
  await expect(stranger.getByText('This booking does not exist')).toBeVisible();
});
