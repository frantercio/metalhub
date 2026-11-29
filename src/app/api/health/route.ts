export async function GET() {
  return Response.json({
    ok: true,
    service: "metalhub",
    time: new Date().toISOString(),
  });
}
