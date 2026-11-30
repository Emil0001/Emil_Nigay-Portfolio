// Vercel supplies this coarse country header. No IP address is stored or sent
// to another geolocation service. Never cache a visitor's result for others.
export function GET(request: Request): Response {
  const header = request.headers.get('x-vercel-ip-country')?.trim().toUpperCase();
  const country = header && /^[A-Z]{2}$/.test(header) ? header : null;
  return Response.json(
    { country },
    {
      headers: { 'Cache-Control': 'private, no-store', Vary: 'x-vercel-ip-country' },
    },
  );
}
