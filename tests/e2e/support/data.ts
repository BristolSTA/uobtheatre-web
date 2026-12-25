// Values from the API's seed data (the fixtures.json files in uobtheatre-api).
// Each user and performance belongs to one test, so that tests can run in parallel.

export const PASSWORD = 'strongpassword';

export const users = {
  admin: 'admin@email.com',
  login: 'liam.owen@example.com',
  booker: 'sophia.martins@example.com',
  iphoneBooker: 'lucas.nguyen@example.com',
  resumer: 'emily.thompson@example.com',
  lastSeatWinner: 'ethan.singh@example.com',
  lastSeatLoser: 'aria.lopez@example.com',
  bookingOwner: 'henry.patel@example.com',
  stranger: 'zara.hughes@example.com',
  forgetful: 'olivia.khan@example.com',
  ordinary: 'logan.foster@example.com',
  cardPayer: 'mason.aziz@example.com',
  cardDeclined: 'ava.silva@example.com'
};

export type Performance = { slug: string; id: string; section: string };

/** The ID the API gives an object: its type and database ID, base64-encoded. */
const globalId = (type: string, pk: number) =>
  Buffer.from(`${type}:${pk}`).toString('base64');

const performance = (
  slug: string,
  pk: number,
  section: string
): Performance => ({ slug, id: globalId('PerformanceNode', pk), section });

export const performances = {
  login: performance('aurora-nights', 4, 'Winston Theatre Section A'),
  booking: performance('prism-dreams', 68, 'Harbourside Playhouse Section A'),
  resume: performance('electric-bloom', 27, 'Beacon Arts Centre Section A'),
  lastSeat: performance('aurora-nights', 2, 'Winston Theatre Section A'),
  boxOffice: performance('prism-dreams', 67, 'Pegg Studio Section A'),
  cardPaid: performance('echoes-of-tomorrow', 38, 'Clifton Pavilion Section A'),
  cardDeclined: performance('electric-bloom', 26, 'Pegg Studio Section A')
};
