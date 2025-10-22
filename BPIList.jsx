import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { listAtestados } from "../api/bpi";

export default function BPIList() {
  const [atestados, setAtestados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const nav = useNavigate();

  useEffect(() => {
    cargarAtestados();
  }, []);

  const cargarAtestados = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("Cargando atestados...");
      const data = await listAtestados({ limit: 100 });
      console.log("Atestados cargados:", data);
      setAtestados(data);
    } catch (err) {
      console.error("Error cargando atestados:", err);
      setError(err.message || "Error desconocido");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: 24 }}>Cargando atestados...</div>;
  if (error) return <div style={{ padding: 24, color: 'red' }}>Error: {error}</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 24 }}>
      <h1>Atestados BPI ({atestados.length})</h1>
      
      <button onClick={() => nav('/gestion-datos')} style={{ marginBottom: 20 }}>
        ← Volver a Gestión de Datos
      </button>

      {atestados.length === 0 ? (
        <div>No hay atestados creados</div>
      ) : (
        <div>
          {atestados.map((a) => (
            <div 
              key={a.id} 
              onClick={() => nav(`/bpi/atestados/${a.id}`)}
              style={{ 
                border: '1px solid #ccc', 
                padding: 16, 
                marginBottom: 12, 
                cursor: 'pointer',
                borderRadius: 8
              }}
            >
              <div style={{ fontWeight: 600 }}>
                {a.tipo_documento} #{a.numero_documento}
              </div>
              {a.fecha && <div>{new Date(a.fecha).toLocaleDateString()}</div>}
              {a.unidad && <div>{a.unidad}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}