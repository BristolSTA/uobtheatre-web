import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable
} from '@apollo/client/core';
import { provideApolloClient } from '@vue/apollo-composable';
import { vi } from 'vitest';
import { handleTicketScan } from '@/services/ticketScanService';

const offline = () => new Error('Failed to fetch');

/** Answers each operation by name. An Error is a request that never got through. */
const answerWith = (answers) =>
  provideApolloClient(
    new ApolloClient({
      cache: new InMemoryCache(),
      link: new ApolloLink(
        ({ operationName }) =>
          new Observable((observer) => {
            const answer = answers[operationName] ?? offline();
            if (answer instanceof Error) return observer.error(answer);
            observer.next({ data: answer });
            observer.complete();
          })
      )
    })
  );

const scan = (autoCheckIn) =>
  handleTicketScan(autoCheckIn, 'performance-1', 'ABC123', 'ticket-1', false);

describe('handleTicketScan', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

  it('reports an error if a ticket cannot be looked up', async () => {
    answerWith({});
    const { error, booking } = await scan(false);
    expect(error).toBe('Unable to look up this ticket');
    expect(booking).toBeUndefined();
  });

  it('keeps the reason a check in was refused when the booking cannot be looked up', async () => {
    answerWith({
      checkInBooking: {
        checkInBooking: {
          __typename: 'CheckInBooking',
          success: false,
          errors: [
            {
              __typename: 'NonFieldError',
              message: 'This ticket is for another performance',
              code: null
            }
          ],
          booking: null
        }
      }
    });
    expect((await scan(true)).error).toBe(
      'This ticket is for another performance'
    );
  });
});
