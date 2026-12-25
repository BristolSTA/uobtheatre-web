import { Client } from 'pg';
import { DATABASE } from './env';

const NAME = 'uobtheatre_e2e';
const SNAPSHOT = 'uobtheatre_e2e_seed';

async function withDatabase(
  database: string,
  action: (client: Client) => Promise<void>
) {
  const client = new Client({ ...DATABASE, database });
  await client.connect();
  try {
    await action(client);
  } finally {
    await client.end();
  }
}

/** Puts the database back to its seed data, taking a snapshot the first time. */
export const resetDatabase = () =>
  withDatabase('postgres', async (client) => {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [SNAPSHOT]
    );
    if (!rowCount) {
      // Postgres can only copy a database that nothing is connected to
      await client.query(
        'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1',
        [NAME]
      );
      await client.query(`CREATE DATABASE ${SNAPSHOT} TEMPLATE ${NAME}`);
    }
    await client.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${NAME} TEMPLATE ${SNAPSHOT}`);
  });

/** Stops a booking left by an earlier attempt from changing how a test starts. */
export const clearUnfinishedBookings = (email: string) =>
  withDatabase(NAME, async (client) => {
    const unfinished = `SELECT b.id FROM bookings_booking b
      JOIN users_user u ON u.id = b.user_id
      WHERE u.email = $1 AND b.status = 'IN_PROGRESS'`;
    await client.query(
      `DELETE FROM bookings_ticket WHERE booking_id IN (${unfinished})`,
      [email]
    );
    await client.query(
      `DELETE FROM bookings_booking WHERE id IN (${unfinished})`,
      [email]
    );
  });
