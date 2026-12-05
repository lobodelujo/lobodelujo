// Aviso al publicar: si a una prenda se le subió una foto de medidas de una talla (📏 Más fotos de medidas)
// que NO está marcada en "Tallas disponibles", el panel pregunta antes de guardar. La página solo muestra
// las tallas marcadas, así que sin esto esa talla no aparecía (pasó con la Rough Play PL-050 y la XL).
//
// Solo avisa por fotos de medidas NUEVAS (las que todavía no están publicadas en la web): si una talla se
// vende y se desmarca, su foto de medidas vieja no vuelve a molestar ni hace reaparecer la talla.
(function () {
  var ORDEN = ["XS", "S", "M", "L", "XL", "XXL", "36", "38", "40", "42", "44", "46", "38-41", "42-45", "Única"];
  var lugar = function (t) { var i = ORDEN.indexOf(t); return i < 0 ? ORDEN.length : i; };
  var lista = function (v) { return v && v.toJS ? v.toJS() : Array.isArray(v) ? v : []; };

  // Fotos de medidas que ya están publicadas (se lee la versión de la web al momento de guardar)
  var publicadas = function () {
    return fetch("/datos/productos.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var fotos = {};
        ((d && d.productos) || []).forEach(function (p) {
          (p.medidasTallas || []).forEach(function (m) { if (m && m.foto) fotos[m.foto] = true; });
        });
        return fotos;
      })
      .catch(function () { return {}; });
  };

  // Devuelve los datos a guardar (iguales o con las tallas agregadas), o lanza un error para no guardar
  var revisar = function (datos, preguntar) {
    var productos = datos && datos.get && datos.get("productos");
    if (!productos || !productos.forEach) return Promise.resolve(undefined); // "Datos de la tienda" u otro archivo
    return publicadas().then(function (yaEstan) {
      var faltan = [];
      productos.forEach(function (p, i) {
        if (!p || !p.get) return;
        var tallas = lista(p.get("tallas"));
        var nuevas = [];
        lista(p.get("medidasTallas")).forEach(function (m) {
          if (m && m.talla && m.foto && !yaEstan[m.foto] && tallas.indexOf(m.talla) < 0 && nuevas.indexOf(m.talla) < 0) nuevas.push(m.talla);
        });
        if (nuevas.length) {
          var colores = lista(p.get("colores")).join("/");
          faltan.push({ i: i, tallas: nuevas, nombre: (p.get("nombre") || "Prenda") + (colores ? " (" + colores + ")" : "") });
        }
      });
      if (!faltan.length) return undefined;

      var detalle = faltan.map(function (f) {
        return "• " + f.nombre + ": subiste medidas de la talla " + f.tallas.join(" y ") + ", pero no está marcada en «Tallas disponibles».";
      }).join("\n");
      var agregar = preguntar("⚠️ Ojo con las tallas\n\n" + detalle +
        "\n\nSi no la marcas, esa talla NO aparece en la página.\n\nAceptar = la marco yo y guardo.\nCancelar = ver otras opciones.");
      if (agregar) {
        var vacia = productos.clear();
        faltan.forEach(function (f) {
          datos = datos.updateIn(["productos", f.i, "tallas"], function (t) {
            var todas = lista(t).concat(f.tallas).sort(function (a, b) { return lugar(a) - lugar(b); });
            return vacia.concat(todas);
          });
        });
        return datos;
      }
      if (preguntar("¿Guardar igual, SIN marcar esa talla?\n\nAceptar = guardar así.\nCancelar = no guardar todavía (vuelves a la prenda para revisarla).")) return undefined;
      throw new Error("No se guardó: revisa las tallas de la prenda y vuelve a Publicar.");
    });
  };

  window.loboRevisarTallas = revisar; // para probarlo sin publicar
  if (window.CMS && CMS.registerEventListener) {
    CMS.registerEventListener({
      name: "preSave",
      handler: function (e) {
        var datos = e && e.entry && e.entry.get ? e.entry.get("data") : null;
        return revisar(datos, function (texto) { return window.confirm(texto); });
      },
    });
  }
})();
