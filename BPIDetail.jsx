import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getAtestado, updateAtestado, updateInterviniente, removeInterviniente, deleteAtestado } from "../api/bpi";

export default function BPIDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const res = await getAtestado(id);
      setData(res);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }

  function updateField(field, value) {
    setData(prev => ({ ...prev, [field]: value }));
  }

  function updatePersonaField(personaId, field, value) {
    setData(prev => ({
      ...prev,
      intervinientes: prev.intervinientes.map(p =>
        p.id === personaId ? { ...p, [field]: value } : p
      )
    }));
  }

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      // Guardar datos principales
      await updateAtestado(id, {
        tipo_documento: data.tipo_documento,
        numero_documento: data.numero_documento,
        unidad: data.unidad,
        fecha: data.fecha,
        hora: data.hora,
        lugar: data.lugar,
        resumen: data.resumen,
        observaciones: data.observaciones
      });

      // Guardar cada interviniente
      for (const iv of data.intervinientes || []) {
        await updateInterviniente(iv.id, {
          nombre_en_momento: iv.nombre_en_momento,
          apellidos_en_momento: iv.apellidos_en_momento,
          documento_en_momento: iv.documento_en_momento,
          rol: iv.rol,
          banda: iv.banda,
          adscripcion: iv.adscripcion,
          domicilio: iv.domicilio,
          obs_interviniente: iv.obs_interviniente,
          param_1: iv.param_1,
          param_2: iv.param_2,
          param_3: iv.param_3,
          param_4: iv.param_4,
          param_5: iv.param_5,
          param_6: iv.param_6,
          param_7: iv.param_7,
          param_8: iv.param_8,
          param_9: iv.param_9,
          param_10: iv.param_10,
          param_11: iv.param_11,
          param_12: iv.param_12,
          param_13: iv.param_13,
          param_14: iv.param_14
        });
      }

      setMessage("✅ Guardado correctamente");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error al guardar:", err);
      setMessage("❌ Error al guardar");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePersona(personaId) {
    if (!confirm("¿Eliminar esta persona del atestado?")) return;
    try {
      await removeInterviniente(personaId);
      setData(prev => ({
        ...prev,
        intervinientes: prev.intervinientes.filter(p => p.id !== personaId)
      }));
      setMessage("✅ Persona eliminada");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error:", err);
      setMessage("❌ Error al eliminar");
    }
  }

  async function handleDeleteAtestado() {
    if (!confirm("⚠️ ¿ELIMINAR TODO EL ATESTADO? Esta acción no se puede deshacer.")) return;
    if (!confirm("¿Estás TOTALMENTE seguro? Se eliminará el atestado y todas las personas asociadas.")) return;
    
    try {
      await deleteAtestado(id);
      setMessage("✅ Atestado eliminado");
      setTimeout(() => {
        navigate("/gestion-datos"); // Volver a gestión de datos
      }, 1500);
    } catch (err) {
      console.error("Error:", err);
      setMessage("❌ Error al eliminar atestado");
    }
  }

  if (loading) {
    return (
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px" }}>
        <div style={{ background: "white", borderRadius: "12px", boxShadow: "0 2px 8px rgba(0,0,0,0.1)", padding: "48px", textAlign: "center" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>⏳</div>
          <p style={{ fontSize: "20px", color: "#6B7280" }}>Cargando atestado #{id}...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "24px" }}>
        <div style={{ background: "#F3F4F6", border: "2px solid #D1D5DB", borderRadius: "12px", padding: "32px" }}>
          <h2 style={{ fontSize: "24px", fontWeight: "bold", color: "#374151", marginBottom: "16px" }}>⚠️ Sin datos</h2>
          <p style={{ fontSize: "18px", color: "#6B7280" }}>No se encontró el atestado</p>
        </div>
      </div>
    );
  }

  const intervinientes = data.intervinientes || [];
  const styles = getStyles();

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <h1 style={styles.title}>📄 Atestado BPI #{id}</h1>
            <p style={styles.subtitle}>{data.tipo_documento} #{data.numero_documento}</p>
          </div>
          <button onClick={() => navigate("/bpi")} style={styles.backButton}>
            ← Volver al listado
          </button>
        </div>
      </div>

      {/* Mensaje de guardado */}
      {message && (
        <div style={{ ...styles.card, background: message.includes("✅") ? "#D1FAE5" : "#FEE2E2", border: message.includes("✅") ? "2px solid #10B981" : "2px solid #EF4444", padding: "16px", textAlign: "center", fontSize: "16px", fontWeight: "600" }}>
          {message}
        </div>
      )}

      {/* Datos del Atestado */}
      <div style={styles.card}>
        <h2 style={styles.sectionTitle}>📋 Datos del Atestado</h2>
        
        <div style={styles.grid}>
          <InputField label="Tipo de Documento" value={data.tipo_documento} onChange={(v) => updateField("tipo_documento", v)} />
          <InputField label="Nº Documento" value={data.numero_documento} onChange={(v) => updateField("numero_documento", v)} />
          <InputField label="Unidad" value={data.unidad} onChange={(v) => updateField("unidad", v)} />
          <InputField label="Lugar" value={data.lugar} onChange={(v) => updateField("lugar", v)} />
          <InputField label="Fecha" value={data.fecha} onChange={(v) => updateField("fecha", v)} type="date" />
          <InputField label="Hora" value={data.hora} onChange={(v) => updateField("hora", v)} type="time" />
        </div>

        <div style={{ marginTop: "20px" }}>
          <TextAreaField label="Resumen" value={data.resumen} onChange={(v) => updateField("resumen", v)} />
        </div>
        
        <div style={{ marginTop: "16px" }}>
          <TextAreaField label="Observaciones" value={data.observaciones} onChange={(v) => updateField("observaciones", v)} />
        </div>

        <div style={{ marginTop: "16px", fontSize: "13px", color: "#9CA3AF" }}>
          Creado: {new Date(data.created_at).toLocaleString()}
        </div>
      </div>

      {/* Personas Intervinientes */}
      <div style={styles.card}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
          <h2 style={styles.sectionTitle}>👥 Personas Intervinientes</h2>
          <span style={styles.badge}>{intervinientes.length}</span>
        </div>

        {intervinientes.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={{ fontSize: "18px", color: "#9CA3AF" }}>No hay personas intervinientes</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "24px" }}>
            {intervinientes.map((persona, idx) => (
              <PersonaEditCard 
                key={persona.id} 
                persona={persona} 
                index={idx}
                onChange={(field, value) => updatePersonaField(persona.id, field, value)}
                onDelete={() => handleDeletePersona(persona.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Botones Guardar y Eliminar */}
      <div style={styles.card}>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <button onClick={handleSave} disabled={saving} style={{ ...styles.saveButton, flex: "1", minWidth: "250px" }}>
            {saving ? "⏳ Guardando..." : "💾 Guardar Todo"}
          </button>
          <button onClick={handleDeleteAtestado} style={{ ...styles.deleteAtestadoButton, minWidth: "250px" }}>
            🗑️ Eliminar Atestado
          </button>
        </div>
      </div>
    </div>
  );
}

function PersonaEditCard({ persona, index, onChange, onDelete }) {
  const styles = getStyles();
  const ROLES = ["Identificado", "Detenido", "Autor", "Victima", "Testigo", "Otro"];

  return (
    <div style={styles.personaCard}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={styles.personaNumber}>#{index + 1}</span>
          <div>
            <div style={{ fontSize: "24px", fontWeight: "bold", color: "#111827" }}>
              {persona.nombre_en_momento} {persona.apellidos_en_momento}
            </div>
            {persona.persona_id && (
              <span style={{ fontSize: "13px", color: "#6B7280" }}>🆔 ID: {persona.persona_id}</span>
            )}
          </div>
        </div>
        <button onClick={onDelete} style={styles.deleteButton}>
          🗑️ Eliminar
        </button>
      </div>

      <div style={styles.grid}>
        <InputField label="Nombre" value={persona.nombre_en_momento} onChange={(v) => onChange("nombre_en_momento", v)} />
        <InputField label="Apellidos" value={persona.apellidos_en_momento} onChange={(v) => onChange("apellidos_en_momento", v)} />
        <InputField label="Documento" value={persona.documento_en_momento} onChange={(v) => onChange("documento_en_momento", v)} />
        
        <div>
          <label style={styles.label}>Rol</label>
          <select value={persona.rol || ""} onChange={(e) => onChange("rol", e.target.value)} style={styles.select}>
            <option value="">Selecciona...</option>
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <InputField label="Banda" value={persona.banda} onChange={(v) => onChange("banda", v)} />
        <InputField label="Adscripción" value={persona.adscripcion} onChange={(v) => onChange("adscripcion", v)} />
      </div>

      <div style={{ marginTop: "16px" }}>
        <InputField label="Domicilio" value={persona.domicilio} onChange={(v) => onChange("domicilio", v)} />
      </div>

      <div style={{ marginTop: "16px" }}>
        <TextAreaField label="Observaciones" value={persona.obs_interviniente} onChange={(v) => onChange("obs_interviniente", v)} rows={2} />
      </div>

      <div style={{ marginTop: "16px" }}>
        <label style={styles.label}>Parámetros</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px" }}>
          {Array.from({ length: 14 }).map((_, i) => {
            const paramKey = `param_${i + 1}`;
            return (
              <label key={paramKey} style={styles.paramCheckbox}>
                <input 
                  type="checkbox" 
                  checked={!!persona[paramKey]} 
                  onChange={(e) => onChange(paramKey, e.target.checked)}
                  style={{ marginRight: "6px" }}
                />
                P{i + 1}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, type = "text" }) {
  const styles = getStyles();
  return (
    <div>
      <label style={styles.label}>{label}</label>
      <input 
        type={type}
        value={value || ""} 
        onChange={(e) => onChange(e.target.value)}
        style={styles.input}
      />
    </div>
  );
}

function TextAreaField({ label, value, onChange, rows = 3 }) {
  const styles = getStyles();
  return (
    <div>
      <label style={styles.label}>{label}</label>
      <textarea 
        value={value || ""} 
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        style={{ ...styles.input, minHeight: "80px", resize: "vertical" }}
      />
    </div>
  );
}

function getStyles() {
  return {
    container: { maxWidth: "1200px", margin: "0 auto", padding: "24px" },
    header: { 
      background: "#374151", 
      borderRadius: "12px", 
      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
      padding: "32px",
      marginBottom: "24px",
      color: "white"
    },
    title: { fontSize: "36px", fontWeight: "bold", margin: 0 },
    subtitle: { fontSize: "18px", opacity: 0.9, margin: "8px 0 0 0" },
    backButton: {
      padding: "10px 20px",
      background: "rgba(255,255,255,0.15)",
      border: "1px solid rgba(255,255,255,0.3)",
      borderRadius: "8px",
      color: "white",
      fontSize: "15px",
      fontWeight: "600",
      cursor: "pointer"
    },
    card: { 
      background: "white", 
      borderRadius: "12px", 
      boxShadow: "0 2px 8px rgba(0,0,0,0.08)", 
      border: "1px solid #E5E7EB",
      padding: "28px",
      marginBottom: "20px"
    },
    sectionTitle: { fontSize: "24px", fontWeight: "bold", color: "#111827", margin: 0 },
    grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px" },
    label: { display: "block", fontSize: "13px", fontWeight: "600", color: "#374151", marginBottom: "6px" },
    input: {
      width: "100%",
      padding: "10px 12px",
      border: "1px solid #D1D5DB",
      borderRadius: "6px",
      fontSize: "15px",
      boxSizing: "border-box"
    },
    select: {
      width: "100%",
      padding: "10px 12px",
      border: "1px solid #D1D5DB",
      borderRadius: "6px",
      fontSize: "15px",
      background: "white",
      boxSizing: "border-box"
    },
    badge: { 
      padding: "6px 14px", 
      background: "#E5E7EB", 
      color: "#374151", 
      borderRadius: "16px", 
      fontSize: "16px", 
      fontWeight: "bold" 
    },
    emptyState: { 
      textAlign: "center", 
      padding: "40px", 
      background: "#F9FAFB", 
      borderRadius: "10px", 
      border: "2px dashed #D1D5DB" 
    },
    personaCard: {
      background: "#F9FAFB",
      border: "2px solid #E5E7EB",
      borderRadius: "12px",
      padding: "24px"
    },
    personaNumber: { 
      fontSize: "32px", 
      fontWeight: "bold", 
      color: "#D1D5DB" 
    },
    deleteButton: {
      padding: "8px 16px",
      background: "#FEE2E2",
      border: "1px solid #EF4444",
      borderRadius: "6px",
      color: "#DC2626",
      fontSize: "14px",
      fontWeight: "600",
      cursor: "pointer"
    },
    paramCheckbox: {
      padding: "6px 12px",
      background: "#F3F4F6",
      border: "1px solid #D1D5DB",
      borderRadius: "6px",
      fontSize: "13px",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center"
    },
    saveButton: {
      width: "100%",
      padding: "16px",
      background: "#374151",
      border: "none",
      borderRadius: "8px",
      color: "white",
      fontSize: "18px",
      fontWeight: "bold",
      cursor: "pointer",
      boxShadow: "0 4px 8px rgba(0,0,0,0.15)"
    },
    deleteAtestadoButton: {
      padding: "16px",
      background: "#DC2626",
      border: "none",
      borderRadius: "8px",
      color: "white",
      fontSize: "18px",
      fontWeight: "bold",
      cursor: "pointer",
      boxShadow: "0 4px 8px rgba(220, 38, 38, 0.3)"
    }
  };
}