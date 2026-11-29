// Vercel function: GET /api/config tells the app which optional keys are set (never the keys).
export function GET() {
  return Response.json({ aiKeySet: Boolean(process.env.SARVAM_API_KEY), sttKeySet: Boolean(process.env.SARVAM_API_KEY) });
}
