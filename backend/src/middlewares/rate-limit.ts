// Route options that limit requests per IP. Spread them into a route definition.
export function limitRequests(max: number, timeWindow = '1 minute') {
  return { config: { rateLimit: { max, timeWindow } } };
}
