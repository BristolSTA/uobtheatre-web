import { HttpResponse } from 'msw/http';

export default (data) => {
  console.log('GenericApolloResponse', data);
  return new HttpResponse.json(data);
};
