import { useState, useEffect } from 'react';
import { fetchWithToken } from "../api";

function Reports() {
  const [kpis, setKpis] = useState(null);
  const [topUnits, setTopUnits] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarReportes = async () => {
    try {
      setCargando(true);
      setError('');
      const [kpiData, unitsData] = await Promise.all([
        fetchWithToken("/api/report/kpis"),
        fetchWithToken("/api/report/top-units")
      ]);
      setKpis(kpiData || null);
      setTopUnits(Array.isArray(unitsData) ? unitsData : []);
    } catch (err) {
      console.error("Error al cargar métricas de reportería:", err);
      setError("No se pudieron obtener las métricas en tiempo real desde ms-andesstay-report.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarReportes();
  }, []);

  const entradasPorHora = kpis && kpis.reservasPorHora
    ? Object.entries(kpis.reservasPorHora)
    : [];

  return (
    <main className="dashboard">
      <section className="page-header">
        <div>
          <h2>Reportería y Analítica en Tiempo Real</h2>
          <p>Panel de KPIs alimentado por streaming desde Apache Kafka (<code>cg-report-analytics</code>)</p>
        </div>
        <button onClick={cargarReportes} disabled={cargando}>
          {cargando ? 'Actualizando...' : 'Actualizar KPIs'}
        </button>
      </section>

      {error && (
        <section className="reservation-form">
          <p style={{ color: '#721c24', backgroundColor: '#f8d7da', padding: '12px', borderRadius: '6px', margin: 0 }}>
            {error}
          </p>
        </section>
      )}

      {cargando ? (
        <section className="dashboard-section">
          <p>Calculando KPIs en tiempo real...</p>
        </section>
      ) : kpis && (
        <>
          {/* TARJETAS KPI PRINCIPALES */}
          <section className="kpis">
            <article className="kpi-card">
              <h3>Eventos Kafka procesados</h3>
              <strong>{kpis.totalEventosProcesados}</strong>
            </article>
            <article className="kpi-card">
              <h3>Reservas únicas</h3>
              <strong>{kpis.totalReservasUnicas}</strong>
            </article>
            <article className="kpi-card">
              <h3>Ocupación activa (En estadía)</h3>
              <strong>{kpis.ocupacionActiva}</strong>
            </article>
            <article className="kpi-card">
              <h3>Check-in pendientes</h3>
              <strong>{kpis.checkinPendientes}</strong>
            </article>
            <article className="kpi-card">
              <h3>Check-outs completados</h3>
              <strong>{kpis.checkoutsCompletados}</strong>
            </article>
            <article className="kpi-card">
              <h3>Tiempo de ciclo promedio</h3>
              <strong>{kpis.tiempoCicloPromedioMinutos} min</strong>
            </article>
          </section>

          {/* UNIDADES MÁS DEMANDADAS */}
          <section className="dashboard-section">
            <h2>Unidades más demandadas</h2>
            <div className="reservation-table">
              <table>
                <thead>
                  <tr>
                    <th>Alojamiento</th>
                    <th>Reservas únicas</th>
                    <th>Eventos registrados</th>
                    <th>Huéspedes acumulados</th>
                  </tr>
                </thead>
                <tbody>
                  {topUnits.length === 0 ? (
                    <tr><td colSpan="4">Aún no hay eventos de alojamientos procesados desde Kafka.</td></tr>
                  ) : (
                    topUnits.map((unit) => (
                      <tr key={unit.nombreHabitacion}>
                        <td><strong>{unit.nombreHabitacion}</strong></td>
                        <td>{unit.reservasUnicas}</td>
                        <td>{unit.totalEventos}</td>
                        <td>{unit.huespedesAcumulados}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* ACTIVIDAD POR HORA */}
          <section className="dashboard-section">
            <h2>Eventos de reservas por hora (UTC)</h2>
            <div className="reservation-table">
              <table>
                <thead>
                  <tr>
                    <th>Franja Horaria</th>
                    <th>Cantidad de Eventos</th>
                  </tr>
                </thead>
                <tbody>
                  {entradasPorHora.length === 0 ? (
                    <tr><td colSpan="2">Sin actividad horaria registrada todavía.</td></tr>
                  ) : (
                    entradasPorHora.map(([hora, total]) => (
                      <tr key={hora}>
                        <td>{hora}</td>
                        <td><strong>{total}</strong></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default Reports;
