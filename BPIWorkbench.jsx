// frontend_react_partes/src/components/bpi/BPIWorkbench.jsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../api/axios';
import { usePersonas } from '../../hooks/usePersonas';

const TIPOS = [
  { value: 'Atestado', label: 'Atestado' },
  { value: 'NotaInformativa', label: 'Nota informativa' },
  { value: 'MinutaIdentificacion', label: 'Minuta identificación' },
  { value: 'Otro', label: 'Otro' },
];
const ROLES = ['Identificado', 'Detenido', 'Autor', 'Victima', 'Testigo', 'Otro'];

export default function BPIWorkbench() {
  const nav = useNavigate();
  // --- Cabecera ---
  const [tipo, setTipo] = useState(TIPOS[0].value);
  const [numero, setNumero] = useState('');
  const [unidad, setUnidad] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [lugar, setLugar] = useState('');
  const [resumen, setResumen] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  // --- Buscador de personas ---
  const { searchTerm, setSearchTerm, searchResults, isLoading } = usePersonas();
  const [seleccion, setSeleccion] = useState({});
  const [loadingPersonId, setLoadingPersonId] = useState(null);

  const addPersona = async (p) => {
    if (!p?.id) return;
    
    // Si ya está seleccionada, no hacer nada
    if (seleccion[p.id]) return;
    
    setLoadingPersonId(p.id);
    
    try {
      // Obtener los datos completos de la persona
      const { data: personaCompleta } = await axios.get(`/personas/${p.id}/full_details`);
      
      const baseChecks = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`param_${i + 1}`, false]));
      
      setSeleccion(prev => ({
        ...prev,
        [p.id]: {
          rol: 'Identificado',
          obs_interviniente: '',
          ...baseChecks,
          // Campos de la persona completa
          nombre: personaCompleta.nombre_completo || '',
          documento: personaCompleta.documento_identidad || '',
          apodo: personaCompleta.apodo || '',
          fecha_nacimiento: personaCompleta.fecha_nacimiento || null,
          organizacion: personaCompleta.organizacion || '',
          militancia: personaCompleta.militancia || '',
          telefono: personaCompleta.telefono || '',
          domicilio: personaCompleta.domicilio || '',
          nacionalidad: personaCompleta.nacionalidad || '',
          id: p.id,
        },
      }));
    } catch (e) {
      console.error('No se pudo cargar la persona completa', e);
    } finally {
      setLoadingPersonId(null);
    }
  };

  const personasElegidas = useMemo(() => Object.values(seleccion), [seleccion]);

  const removePersona = (id) => {
    setSeleccion(prev => {
      const cp = { ...prev };
      delete cp[id];
      return cp;
    });
  };

  const setCampoPersona = (id, patch) => {
    setSeleccion(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  };

  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);

  async function subirArchivosAtestado(atestadoId, archivos, tipo_archivo = 'documento') {
    if (!archivos?.length) return;
    const fd = new FormData();
    archivos.forEach(f => fd.append('files', f));
    fd.append('tipo_archivo', tipo_archivo);
    await axios.post(`/bpi/atestados/${atestadoId}/archivos`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  }

  const crearYGuardar = async () => {
    setStatusMsg('');
    if (!numero.trim()) {
      setStatusMsg('El nº de documento es obligatorio.');
      return;
    }
    if (personasElegidas.length === 0) {
      setStatusMsg('Añade al menos una persona interviniente.');
      return;
    }
    setSaving(true);
    try {
      const { data: atestado } = await axios.post(`/bpi/atestados`, {
        tipo_documento: tipo,
        numero_documento: numero.trim(),
        unidad: unidad || null,
        fecha: fecha || null,
        hora: hora || null,
        lugar: lugar || null,
        resumen: resumen || null,
        observaciones: observaciones || null,
      });

      for (const it of personasElegidas) {
        await axios.post(`/bpi/atestados/${atestado.id}/intervinientes`, {
          persona_id: it.id,
          rol: it.rol,
          obs_interviniente: it.obs_interviniente || null,
          documento_en_momento: it.documento || null,
          nombre_en_momento: it.nombre || null,
          ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`param_${i + 1}`, Boolean(it[`param_${i + 1}`])]))
        });
      }
      // Subir archivos seleccionados en el formulario (si hay)
      if (files.length) {
        setUploading(true);
        try {
          await subirArchivosAtestado(atestado.id, files, 'documento');
          setFiles([]);
        } finally {
          setUploading(false);
        }
      }

      setStatusMsg(`Atestado BPI #${atestado.numero_documento} creado con ${personasElegidas.length} interviniente(s).`);
      setNumero('');
      setUnidad(''); setFecha(''); setHora(''); setLugar('');
      setResumen(''); setObservaciones('');
      setSeleccion({});
    } catch (e) {
      console.error(e);
      setStatusMsg(e?.response?.data?.detail || 'No se pudo guardar el atestado.');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
          Gestión de Atestados BPI
        </h1>
        <p style={{ fontSize: 15, color: '#6b7280', margin: 0 }}>
          Crea un nuevo atestado y añade intervinientes desde la base de datos de personas
        </p>
        <div style={{ textAlign: 'right', marginTop: 12 }}>
          <button
            onClick={() => nav('/bpi')}
            style={{
              padding: '8px 14px',
              background: '#111827',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Ver atestados creados
          </button>
        </div>

      </div>

      {/* Cabecera del Atestado */}
      <div style={{ 
        background: 'white', 
        border: '1px solid #e5e7eb', 
        borderRadius: 12, 
        padding: 24,
        marginBottom: 24,
        boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginTop: 0, marginBottom: 20 }}>
          Datos del Documento
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Tipo de documento *
            </label>
            <select 
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14,
                background: 'white'
              }}
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
            >
              {TIPOS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Nº de documento *
            </label>
            <input 
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14
              }}
              value={numero} 
              onChange={(e) => setNumero(e.target.value)} 
              placeholder="ej. 2025-0001" 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Unidad
            </label>
            <input 
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14
              }}
              value={unidad} 
              onChange={(e) => setUnidad(e.target.value)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Fecha
            </label>
            <input 
              type="date"
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14
              }}
              value={fecha} 
              onChange={(e) => setFecha(e.target.value)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Hora
            </label>
            <input 
              type="time"
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14
              }}
              value={hora} 
              onChange={(e) => setHora(e.target.value)} 
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
              Lugar
            </label>
            <input 
              style={{ 
                width: '100%', 
                padding: '10px 12px', 
                border: '1px solid #d1d5db', 
                borderRadius: 8,
                fontSize: 14
              }}
              value={lugar} 
              onChange={(e) => setLugar(e.target.value)} 
            />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
            Resumen
          </label>
          <textarea 
            rows={4}
            style={{ 
              width: '100%', 
              padding: '10px 12px', 
              border: '1px solid #d1d5db', 
              borderRadius: 8,
              fontSize: 14,
              fontFamily: 'inherit',
              resize: 'vertical'
            }}
            value={resumen} 
            onChange={(e) => setResumen(e.target.value)} 
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
            Observaciones
          </label>
          <textarea 
            rows={4}
            style={{ 
              width: '100%', 
              padding: '10px 12px', 
              border: '1px solid #d1d5db', 
              borderRadius: 8,
              fontSize: 14,
              fontFamily: 'inherit',
              resize: 'vertical'
            }}
            value={observaciones} 
            onChange={(e) => setObservaciones(e.target.value)} 
          />
        </div>
      </div>

      {/* Adjuntar archivos antes de crear */}
      <div style={{
        background: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        padding: 24,
        marginBottom: 20,
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginTop: 0, marginBottom: 16 }}>
          Adjuntar archivos (opcional)
        </h2>
        <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        <div style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>
          Se subirán automáticamente al crear el atestado y quedarán en <b>Compartidos</b>.
        </div>
        {files.length > 0 && (
          <div style={{ fontSize: 13, marginTop: 8 }}>
            {files.length} archivo(s) listos
          </div>
        )}
      </div>

      {/* Intervinientes */}
      <div style={{ 
        background: 'white', 
        border: '1px solid #e5e7eb', 
        borderRadius: 12, 
        padding: 24,
        marginBottom: 24,
        boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
      }}>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginTop: 0, marginBottom: 16 }}>
          Intervinientes
        </h2>

        {/* Buscador */}
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <input
            type="text"
            placeholder="Buscar por nombre, DNI, apodo..."
            style={{ 
              width: '100%', 
              padding: '12px 16px', 
              border: '2px solid #e5e7eb', 
              borderRadius: 10,
              fontSize: 15,
              transition: 'border-color 0.2s'
            }}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
          
          {searchTerm && searchResults.length > 0 && (
            <ul style={{ 
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: 10,
              marginTop: 6,
              padding: 6,
              maxHeight: 280,
              overflowY: 'auto',
              boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
              zIndex: 10,
              listStyle: 'none'
            }}>
              {isLoading ? (
                <li style={{ padding: 12, fontSize: 14, color: '#6b7280' }}>Buscando…</li>
              ) : (
                searchResults.map((p) => (
                  <li 
                    key={p.id} 
                    onClick={() => addPersona(p)} 
                    style={{ 
                      padding: 10, 
                      borderRadius: 8,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{p.nombre || '—'}</span>
                      <span style={{ fontSize: 12, color: '#6b7280' }}>{p.documento || '—'}</span>
                    </div>
                    <button 
                      disabled={loadingPersonId === p.id}
                      style={{ 
                        padding: '8px 10px', 
                        background: '#111827', 
                        color: 'white',
                        border: 'none',
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: loadingPersonId === p.id ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {loadingPersonId === p.id ? 'Añadiendo…' : 'Añadir'}
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>

        {/* Chips de seleccionados */}
        {personasElegidas.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
            {personasElegidas.map((it) => (
              <div 
                key={it.id} 
                style={{ 
                  background: '#f3f4f6', 
                  color: '#111827', 
                  padding: '8px 10px', 
                  borderRadius: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: 13
                }}
              >
                <span style={{ fontWeight: 600 }}>{it.nombre || '—'}</span>
                <span style={{ color: '#6b7280' }}>{it.documento || '—'}</span>
                <button 
                  onClick={() => removePersona(it.id)}
                  style={{ 
                    marginLeft: 6,
                    background: 'transparent',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                  title="Quitar"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Lista editable */}
        {personasElegidas.length === 0 ? (
          <div style={{ fontSize: 14, color: '#6b7280' }}>
            Usa el buscador de arriba para añadir intervinientes.
          </div>
        ) : (
          <div>
            {personasElegidas.map((it) => (
              <div key={it.id} style={{ 
                background: '#fff',
                borderRadius: 12,
                border: '1px solid #e5e7eb',
                padding: 16,
                marginBottom: 16,
                paddingBottom: 16,
                borderBottom: '1px solid #e5e7eb'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: '#111827', marginBottom: 8 }}>
                    {it.nombre || '—'}
                    {it.apodo && <span style={{ fontSize: 14, color: '#6b7280', fontWeight: 400 }}> "{it.apodo}"</span>}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 20px', fontSize: 13, color: '#4b5563' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 600, color: '#374151' }}>DNI:</span>
                      <span>{it.documento || '—'}</span>
                    </div>
                    {it.fecha_nacimiento && 
                      (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 600, color: '#374151' }}>F. Nacimiento:</span>
                          <span>{formatDate(it.fecha_nacimiento)}</span>
                        </div>
                      )}
                    {it.organizacion && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Organización:</span>
                        <span>{it.organizacion}</span>
                      </div>
                    )}
                    {it.militancia && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Militancia:</span>
                        <span>{it.militancia}</span>
                      </div>
                    )}
                    {it.telefono && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Tel.:</span>
                        <span>{it.telefono}</span>
                      </div>
                    )}
                    {it.domicilio && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Domicilio:</span>
                        <span>{it.domicilio}</span>
                      </div>
                    )}
                    {it.nacionalidad && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 600, color: '#374151' }}>Nacionalidad:</span>
                        <span>{it.nacionalidad}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Rol */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Rol</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {ROLES.map((r) => (
                      <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <input 
                          type="radio" 
                          name={`rol_${it.id}`}
                          checked={it.rol === r}
                          onChange={() => setCampoPersona(it.id, { rol: r })}
                          style={{ margin: 0 }}
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Observaciones */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
                    Observaciones del interviniente
                  </label>
                  <textarea 
                    rows={3}
                    style={{ 
                      width: '100%', 
                      padding: '9px 12px', 
                      border: '1px solid #d1d5db', 
                      borderRadius: 8,
                      fontSize: 14,
                      fontFamily: 'inherit',
                      resize: 'vertical'
                    }}
                    value={it.obs_interviniente || ''} 
                    onChange={(e) => setCampoPersona(it.id, { obs_interviniente: e.target.value })} 
                  />
                </div>

                {/* Checks Param_1 ... Param_14 */}
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
                    Marcas/Parámetros
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((idx) => (
                      <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <input 
                          type="checkbox" 
                          checked={Boolean(it[`param_${idx}`])}
                          onChange={(e) => setCampoPersona(it.id, { [`param_${idx}`]: e.target.checked })}
                        />
                        <span>Param_{idx}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer / Guardar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ fontSize: 13, color: statusMsg?.startsWith('Atestado') ? '#065f46' : '#b91c1c' }}>
          {statusMsg}
        </div>
        <button
          style={{ 
            padding: '10px 16px', 
            background: saving ? '#9ca3af' : '#111827', 
            color: 'white',
            border: 'none',
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            transition: 'all 0.2s'
          }}
          onClick={crearYGuardar}
          disabled={saving}
        >
          {saving || uploading ? 'Guardando…' : 'Guardar Atestado BPI'}
        </button>
      </div>
    </div>
  );
}
