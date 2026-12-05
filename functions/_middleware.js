// La dirección antigua (lobodelujo.pages.dev) lleva siempre a lobodelujo.cl, a la misma página
// (también el panel y los links de cada prenda). Las vistas previas de Cloudflare (xxxx.lobodelujo.pages.dev)
// no se tocan. Es una redirección temporal (302): si algún día se quita este archivo, todo vuelve como antes.
const ANTIGUO = "lobodelujo.pages.dev";
const NUEVO = "https://lobodelujo.cl";

// Fotos que todavía no existen: justo después de publicar desde el panel, Cloudflare tarda ~1 minuto en subir
// las fotos nuevas. Si alguien (el panel, la página) pide la foto en ese minuto, Cloudflare respondía con la
// página de inicio en vez de un error, y como las fotos se guardan 30 días en caché (_headers), esa página quedaba
// guardada como si fuera la foto y se veía en blanco por un mes. Ahora se responde "no encontrada" sin guardar
// nada, así que apenas la foto termina de subir, se ve.
const RUTA_FOTOS = /^\/(admin\/)?img\//;

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === ANTIGUO) return Response.redirect(NUEVO + url.pathname + url.search, 302);
  const res = await context.next();
  if (RUTA_FOTOS.test(url.pathname) && (res.headers.get("content-type") || "").includes("text/html")) {
    return new Response("Foto no encontrada", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return res;
}
