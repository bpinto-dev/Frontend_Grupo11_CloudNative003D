import { useState, useEffect } from 'react';
import { fetchWithToken } from "../api";

function Audit() {
  const [eventos, setEventos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('TODOS');
  const [filtroOrigen, setFiltroOrigen] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');

  const cargarAuditoria = async () => {
    try {
      setCargando(true);
      setError('');
      const data = await fetchWithToken("/api/audit");
      setEventos(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error al cargar eventos de auditoría:", err);
      setError("No se pudieron cargar los eventos de auditoría desde Kafka/Oracle.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarAuditoria();
  }, []);

  const tiposDisponibles = ['TODOS', ...new Set(eventos.map((e) => e.eventType).filter(Boolean))];
  const origenesDisponibles = ['TODOS', ...new Set(eventos.map((e) => e.sourceService).filter(Boolean))];

  const eventosFiltrados = eventos.filter((ev) => {
    const coincideTipo = filtroTipo === 'TODOS' || ev.eventType === filtroTipo;
    const coincideOrigen = filtroOrigen === 'TODOS' || ev.sourceService === filtroOrigen;
    const texto = busqueda.trim().toLowerCase();
    const coincideTexto = !texto ||
      String(ev.entityId || '').toLowerCase().includes(texto) ||
      String(ev.summary || '').toLowerCase().includes(texto) ||
      String(ev.actor || '').toLowerCase().includes(texto) ||
      String(ev.kafkaTopic || '').toLowerCase().includes(texto);
    return coincideTipo && coincideOrigen && coincideTexto;
  });

  const formatearFecha = (iso) => {
    if (!iso) return '-';
    try {
      return new Date(iso).toLocaleString('es-CL');
    } catch {
      return iso;
    }
  };

  return (
    <main className="reservations">
      <section className="page-header">
        <div>
          <h2>Auditoría (Timeline en Tiempo Real)</h2>
          <p>Registro inmutable de eventos capturados desde Apache Kafka (<code>reservations.events</code> y <code>audit.timeline</code>)</p>
        </div>
        <button onClick={cargarAuditoria} disabled={cargando}>
          {cargando ? 'Actualizando...' : 'Actualizar timeline'}
        </button>
      </section>

      {error && (
        <section className="reservation-form">
          <p style={{ color: '#721c24', backgroundColor: '#f8d7da', padding: '12px', borderRadius: '6px', margin: 0 }}>
            {error}
          </p>
        </section>
      )}

      {/* FILTROS */}
      <section className="reservation-form" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 200px' }}>
          <label>Buscar por ID, resumen o actor</label>
          <input
            type="text"
            placeholder="Ej: 15, Juan, Cabaña..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <div style={{ flex: '1 1 180px' }}>
          <label>Tipo de evento</label>
          <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
            {tiposDisponibles.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: '1 1 180px' }}>
          <label>Microservicio origen</label>
          <select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)}>
            {origenesDisponibles.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
      </section>

      {/* TABLA DE TIMELINE */}
      <section className="reservation-table">
        <table>
          <thead>
            <tr>
              <th>Fecha / Hora</th>
              <th>Tipo de Evento</th>
              <th>Entidad</th>
              <th>Origen</th>
              <th>Actor</th>
              <th>Resumen</th>
              <th>Kafka (Tópico / Partición / Offset)</th>
            </tr>
          </thead>
          <tbody>
            {cargando ? (
              <tr><td colSpan="7">Cargando eventos de auditoría desde Kafka...</td></tr>
            ) : eventosFiltrados.length === 0 ? (
              <tr><td colSpan="7">No existen eventos de auditoría registrados para los filtros seleccionados.</td></tr>
            ) : (
              eventosFiltrados.map((ev) => (
                <tr key={ev.id || ev.eventId}>
                  <td>{formatearFecha(ev.occurredAt)}</td>
                  <td><span className="status created">{ev.eventType}</span></td>
                  <td>{ev.entityType} #{ev.entityId}</td>
                  <td>{ev.sourceService}</td>
                  <td>{ev.actor}</td>
                  <td>{ev.summary}</td>
                  <td style={{ fontSize: '0.85em', color: '#555' }}>
                    {ev.kafkaTopic} [P{ev.kafkaPartition} / #{ev.kafkaOffset}]
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Audit;
