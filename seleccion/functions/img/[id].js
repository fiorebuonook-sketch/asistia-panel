// Devuelve la imagen de portada que eligió la asesora, para la vista previa del link (WhatsApp, etc.)
export async function onRequestGet({ params, env }) {
  const id = String(params.id || '').toLowerCase();
  if (!/^[a-z0-9-]{3,60}$/.test(id)) return new Response('No encontrada', { status: 404 });
  const raw = await env.SEL.get(id);
  if (!raw) return new Response('No encontrada', { status: 404 });
  const d = JSON.parse(raw);
  const m = String(d.portada || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m) return new Response('Sin portada', { status: 404 });
  const bin = atob(m[2]), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { 'Content-Type': m[1], 'Cache-Control': 'public, max-age=3600' } });
}
