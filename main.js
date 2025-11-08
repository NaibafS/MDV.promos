import { useEffect, useMemo, useState } from "react";

function formatDate(iso) {
  try {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString();
  } catch {
    return iso;
  }
}

function Badge({ children }) {
  return (
    <span className="px-2 py-0.5 text-xs rounded-full bg-gray-200 text-gray-700">
      {children}
    </span>
  );
}

function Card({ promo }) {
  const now = new Date();
  const to = promo.validTo ? new Date(promo.validTo + "T23:59:59") : null;
  const isExpired = to && to < now;

  return (
    <article className="group relative rounded-2xl shadow-sm ring-1 ring-gray-200 overflow-hidden bg-white hover:shadow-md transition">
      <div className="aspect-[4/3] w-full overflow-hidden bg-gray-50">
        <img
          src={promo.image}
          alt={promo.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover group-hover:scale-[1.02] transition"
        />
      </div>
      <div className="p-4 space-y-2">
        <h3 className="text-base font-semibold leading-tight line-clamp-2">
          {promo.title}
        </h3>
        {promo.priceText && (
          <p className="text-xl font-bold">{promo.priceText}</p>
        )}
        {promo.description && (
          <p className="text-sm text-gray-600 line-clamp-2">{promo.description}</p>
        )}
        <div className="flex flex-wrap gap-1 pt-1">
          {promo.tags?.slice(0, 4).map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        {(promo.validFrom || promo.validTo) && (
          <p className={`text-xs pt-1 ${isExpired ? "text-red-600" : "text-gray-500"}`}>
            Vigencia:
            {promo.validFrom && ` desde ${formatDate(promo.validFrom)}`}
            {promo.validTo && ` hasta ${formatDate(promo.validTo)}`}
            {isExpired && " (vencida)"}
          </p>
        )}
      </div>
    </article>
  );
}

export default function OfertasApp() {
  const [promos, setPromos] = useState([]);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/promos.json", { credentials: "omit", cache: "no-cache" });
        if (!res.ok) throw new Error("No se pudo cargar promos.json");
        const data = await res.json();
        if (alive) setPromos(Array.isArray(data) ? data : []);
      } catch (e) {
        if (alive) setError("No se pudo cargar la lista de promociones.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const allTags = useMemo(() => {
    const s = new Set();
    promos.forEach((p) => p.tags?.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [promos]);

  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase();
    return promos.filter((p) => {
      const textHit = !text
        || p.title?.toLowerCase().includes(text)
        || p.description?.toLowerCase().includes(text)
        || p.tags?.some((t) => t.toLowerCase().includes(text));
      const tagHit = !tag || p.tags?.includes(tag);
      return textHit && tagHit;
    });
  }, [promos, q, tag]);

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* Encabezado */}
      <header className="sticky top-0 z-10 backdrop-blur bg-white/80 border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M3 3h18v2H3V3zm0 6h18v2H3V9zm0 6h18v2H3v-2zm0 6h18v2H3v-2z" />
            </svg>
            <h1 className="text-xl md:text-2xl font-bold">Ofertas</h1>
          </div>

          <div className="flex flex-col md:flex-row gap-2 md:items-center w-full md:w-auto">
            <label className="sr-only" htmlFor="q">Buscar</label>
            <input
              id="q"
              type="search"
              inputMode="search"
              placeholder="Buscar producto o categoría…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full md:w-80 rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
              autoComplete="off"
            />

            <label className="sr-only" htmlFor="tag">Filtrar por etiqueta</label>
            <select
              id="tag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="w-full md:w-56 rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400"
            >
              <option value="">Todas las categorías</option>
              {allTags.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Contenido */}
      <section className="max-w-6xl mx-auto px-4 py-6">
        {loading && (
          <p className="text-gray-600">Cargando promociones…</p>
        )}
        {!loading && error && (
          <div className="text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{error}</div>
        )}

        {!loading && !error && (
          <>
            {filtered.length === 0 ? (
              <p className="text-gray-600">No hay resultados para la búsqueda.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((p) => (
                  <Card key={p.id} promo={p} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Pie */}
      <footer className="border-t bg-white/80">
        <div className="max-w-6xl mx-auto px-4 py-6 text-sm text-gray-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} Tu Empresa. Todos los derechos reservados.</p>
          <nav className="flex gap-4">
            <a href="#" className="hover:underline">Política de privacidad</a>
            <a href="#" className="hover:underline">Términos</a>
            <a href="#" className="hover:underline">Contacto</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
