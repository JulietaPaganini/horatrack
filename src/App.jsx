import { useState } from "react";

const MONTHS = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DAYS_SHORT = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];

const generateId = () => Math.random().toString(36).substr(2, 9);

// ─── Utility ────
function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}
function fmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function parseDate(s) {
  const [y,m,d] = s.split("-").map(Number);
  return new Date(y, m-1, d);
}

// ─── Excel Export ────
function exportToExcel(tasks, month, year) {
  const monthTasks = tasks.filter(t => {
    const d = parseDate(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  }).sort((a, b) => a.date.localeCompare(b.date));

  if (monthTasks.length === 0) {
    alert("No hay tareas para exportar en este mes.");
    return;
  }

  const header = ["Estado", "Fecha", "Tarea", "Proyecto", "Horas", "Notas"];
  const rows = monthTasks.map(t => [
    t.completed ? "Completada" : "Pendiente",
    t.date.split("-").reverse().join("/"),
    t.title,
    t.project,
    t.hours,
    t.notes || ""
  ]);

  // Summary by project
  const byProject = {};
  monthTasks.forEach(t => {
    if (!byProject[t.project]) byProject[t.project] = { total: 0, done: 0 };
    byProject[t.project].total += t.hours;
    if (t.completed) byProject[t.project].done += t.hours;
  });

  const totalH = monthTasks.reduce((s, t) => s + t.hours, 0);
  const doneH = monthTasks.filter(t => t.completed).reduce((s, t) => s + t.hours, 0);

  // Build CSV with BOM for Excel compatibility
  let csv = "\uFEFF"; // BOM for UTF-8 in Excel
  csv += `Reporte de Horas - Mauro - ${MONTHS[month]} ${year}\n\n`;

  // Summary
  csv += "RESUMEN\n";
  csv += `Total horas,${totalH}\n`;
  csv += `Horas completadas,${doneH}\n`;
  csv += `Horas pendientes,${totalH - doneH}\n`;
  csv += `Avance,${totalH ? Math.round(doneH / totalH * 100) : 0}%\n\n`;

  // By project
  csv += "HORAS POR PROYECTO\n";
  csv += "Proyecto,Completadas,Total,Tareas\n";
  Object.entries(byProject).sort((a, b) => b[1].total - a[1].total).forEach(([proj, data]) => {
    const taskCount = monthTasks.filter(t => t.project === proj).length;
    csv += `"${proj}",${data.done},${data.total},${taskCount}\n`;
  });
  csv += "\n";

  // Detail
  csv += "DETALLE DE TAREAS\n";
  csv += header.join(",") + "\n";
  rows.forEach(row => {
    csv += row.map(cell => typeof cell === "string" ? `"${cell.replace(/"/g, '""')}"` : cell).join(",") + "\n";
  });

  // Download
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HoraTrack_Mauro_${MONTHS[month]}_${year}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ─── Styles ────
const palette = {
  bg: "#0f1117",
  surface: "#1a1d27",
  surfaceHover: "#222633",
  border: "#2a2e3d",
  borderLight: "#363b4e",
  accent: "#6c5ce7",
  accentLight: "#a29bfe",
  accentDim: "rgba(108,92,231,0.15)",
  green: "#00b894",
  greenDim: "rgba(0,184,148,0.15)",
  orange: "#fdcb6e",
  orangeDim: "rgba(253,203,110,0.15)",
  red: "#e17055",
  redDim: "rgba(225,112,85,0.15)",
  text: "#e8e8ef",
  textMuted: "#8b8fa3",
  textDim: "#5a5e72",
};

// ─── Components ────

function Badge({ color, bg, children }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 10px", borderRadius: 20,
      fontSize: 11, fontWeight: 600, letterSpacing: 0.3,
      background: bg, color, whiteSpace: "nowrap"
    }}>{children}</span>
  );
}

function Button({ children, onClick, variant = "primary", size = "md", style = {}, disabled }) {
  const base = {
    border: "none", borderRadius: 8, cursor: disabled ? "default" : "pointer",
    fontWeight: 600, fontFamily: "inherit", transition: "all .15s",
    opacity: disabled ? 0.4 : 1,
    ...(size === "sm" ? { padding: "6px 14px", fontSize: 12 } : { padding: "10px 20px", fontSize: 13 }),
  };
  const variants = {
    primary: { background: palette.accent, color: "#fff" },
    ghost: { background: "transparent", color: palette.textMuted, border: `1px solid ${palette.border}` },
    danger: { background: palette.redDim, color: palette.red },
    success: { background: palette.greenDim, color: palette.green },
  };
  return <button disabled={disabled} onClick={onClick} style={{ ...base, ...variants[variant], ...style }}>{children}</button>;
}

function Input({ label, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {label && <label style={{ fontSize: 11, color: palette.textMuted, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</label>}
      <input {...props} style={{
        background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 8,
        padding: "10px 14px", color: palette.text, fontSize: 13, fontFamily: "inherit",
        outline: "none", transition: "border .15s", ...props.style
      }} />
    </div>
  );
}

function Select({ label, options, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {label && <label style={{ fontSize: 11, color: palette.textMuted, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</label>}
      <select {...props} style={{
        background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 8,
        padding: "10px 14px", color: palette.text, fontSize: 13, fontFamily: "inherit",
        outline: "none", ...props.style
      }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

// ─── Modal ────
function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}
      onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.6)", backdropFilter: "blur(4px)" }} />
      <div onClick={e => e.stopPropagation()} style={{
        position: "relative", background: palette.surface, border: `1px solid ${palette.border}`,
        borderRadius: 16, padding: 28, width: "90%", maxWidth: 480, maxHeight: "85vh", overflowY: "auto",
        boxShadow: "0 20px 60px rgba(0,0,0,.5)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, color: palette.text }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: palette.textMuted, cursor: "pointer", fontSize: 20 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Project Manager ────
function ProjectManager({ projects, onAdd, onRename, onDelete, tasks }) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  const startEdit = (name) => {
    setEditingId(name);
    setEditName(name);
  };

  const confirmEdit = () => {
    if (editName.trim() && editName.trim() !== editingId) {
      onRename(editingId, editName.trim());
    }
    setEditingId(null);
    setEditName("");
  };

  const getTaskCount = (proj) => tasks.filter(t => t.project === proj).length;

  return (
    <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 20 }}>
      <h4 style={{ margin: "0 0 16px", fontSize: 14, color: palette.text, fontWeight: 700 }}>Gestión de Proyectos</h4>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && newName.trim()) { onAdd(newName.trim()); setNewName(""); } }}
          placeholder="Nombre del nuevo proyecto..."
          style={{
            flex: 1, background: palette.bg, border: `1px solid ${palette.border}`, borderRadius: 8,
            padding: "10px 14px", color: palette.text, fontSize: 13, fontFamily: "inherit", outline: "none",
          }}
        />
        <Button size="sm" disabled={!newName.trim()} onClick={() => { onAdd(newName.trim()); setNewName(""); }}>+ Agregar</Button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {projects.map(proj => {
          const count = getTaskCount(proj);
          const isEditing = editingId === proj;

          return (
            <div key={proj} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
              borderRadius: 8, background: isEditing ? palette.accentDim : "transparent",
              transition: "background .15s",
            }}>
              {isEditing ? (
                <input
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") confirmEdit(); if (e.key === "Escape") setEditingId(null); }}
                  onBlur={confirmEdit}
                  autoFocus
                  style={{
                    flex: 1, background: palette.bg, border: `1px solid ${palette.accent}`, borderRadius: 6,
                    padding: "6px 10px", color: palette.text, fontSize: 13, fontFamily: "inherit", outline: "none",
                  }}
                />
              ) : (
                <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: palette.accent, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, color: palette.text, fontWeight: 500 }}>{proj}</span>
                  <span style={{ fontSize: 11, color: palette.textDim }}>({count} {count === 1 ? "tarea" : "tareas"})</span>
                </div>
              )}

              {!isEditing && (
                <div style={{ display: "flex", gap: 4 }}>
                  <button onClick={() => startEdit(proj)} style={{
                    background: "none", border: "none", color: palette.textMuted, cursor: "pointer",
                    fontSize: 13, padding: "4px 8px", borderRadius: 4,
                  }} title="Renombrar">✎</button>
                  <button onClick={() => {
                    if (count > 0) {
                      if (window.confirm(`"${proj}" tiene ${count} tarea(s) asignada(s). ¿Eliminar de todos modos? Las tareas quedarán sin proyecto.`)) {
                        onDelete(proj);
                      }
                    } else {
                      onDelete(proj);
                    }
                  }} style={{
                    background: "none", border: "none", color: palette.red, cursor: "pointer",
                    fontSize: 13, padding: "4px 8px", borderRadius: 4, opacity: 0.5,
                  }} title="Eliminar">✕</button>
                </div>
              )}
            </div>
          );
        })}
        {projects.length === 0 && (
          <div style={{ color: palette.textDim, fontSize: 13, textAlign: "center", padding: 20 }}>
            No hay proyectos. Agregá uno arriba.
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Task Form ────
function TaskForm({ onSave, onClose, initial, projects }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [project, setProject] = useState(initial?.project || projects[0] || "");
  const [date, setDate] = useState(initial?.date || fmt(new Date()));
  const [hours, setHours] = useState(initial?.hours || 2);
  const [notes, setNotes] = useState(initial?.notes || "");

  if (projects.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "20px 0" }}>
        <div style={{ fontSize: 13, color: palette.textMuted, marginBottom: 12 }}>Primero necesitás crear al menos un proyecto.</div>
        <div style={{ fontSize: 12, color: palette.textDim }}>Andá a la pestaña "Proyectos" para agregar uno.</div>
        <div style={{ marginTop: 16 }}>
          <Button variant="ghost" onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Input label="Tarea" value={title} onChange={e => setTitle(e.target.value)} placeholder="Nombre de la tarea..." />
      <Select label="Proyecto" options={projects} value={project} onChange={e => setProject(e.target.value)} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Input label="Fecha" type="date" value={date} onChange={e => setDate(e.target.value)} />
        <Input label="Horas estimadas" type="number" min={0.5} step={0.5} value={hours} onChange={e => setHours(parseFloat(e.target.value) || 0)} />
      </div>
      <Input label="Notas (opcional)" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Detalles adicionales..." />
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button disabled={!title.trim() || !project} onClick={() => {
          onSave({ id: initial?.id || generateId(), title, project, date, hours, completed: initial?.completed || false, notes });
          onClose();
        }}>{initial ? "Guardar cambios" : "Programar tarea"}</Button>
      </div>
    </div>
  );
}

// ─── Calendar View ────
function CalendarView({ tasks, year, month, onSelectDate, selectedDate }) {
  const days = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayStr = fmt(new Date());
  const cells = [];

  for (let i = 0; i < firstDay; i++) cells.push(<div key={`e${i}`} />);
  for (let d = 1; d <= days; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const dayTasks = tasks.filter(t => t.date === dateStr);
    const isToday = dateStr === todayStr;
    const isSelected = dateStr === selectedDate;
    const allDone = dayTasks.length > 0 && dayTasks.every(t => t.completed);
    const someDone = dayTasks.some(t => t.completed);

    cells.push(
      <div key={d} onClick={() => onSelectDate(dateStr)} style={{
        borderRadius: 10, padding: 6, minHeight: 80, cursor: "pointer",
        background: isSelected ? palette.accentDim : "transparent",
        border: `1px solid ${isToday ? palette.accent : isSelected ? palette.accentLight+"33" : palette.border}`,
        transition: "all .15s",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{
            fontSize: 13, fontWeight: isToday ? 700 : 500,
            color: isToday ? palette.accent : palette.text,
            background: isToday ? palette.accentDim : "none",
            borderRadius: 6, padding: isToday ? "1px 7px" : 0,
          }}>{d}</span>
          {dayTasks.length > 0 && (
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: allDone ? palette.green : someDone ? palette.orange : palette.textDim }} />
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {dayTasks.slice(0, 3).map(t => (
            <div key={t.id} style={{
              fontSize: 10, padding: "2px 5px", borderRadius: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              background: t.completed ? palette.greenDim : palette.accentDim,
              color: t.completed ? palette.green : palette.accentLight,
              textDecoration: t.completed ? "line-through" : "none",
              opacity: t.completed ? 0.7 : 1,
            }}>{t.title}</div>
          ))}
          {dayTasks.length > 3 && <span style={{ fontSize: 9, color: palette.textMuted }}>+{dayTasks.length - 3} más</span>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2, marginBottom: 4 }}>
        {DAYS_SHORT.map(d => <div key={d} style={{ textAlign: "center", fontSize: 10, color: palette.textDim, fontWeight: 700, padding: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>{d}</div>)}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>{cells}</div>
    </div>
  );
}

// ─── Day Detail ────
function DayDetail({ date, tasks, onToggle, onEdit, onDelete }) {
  const d = parseDate(date);
  const dayName = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"][d.getDay()];
  const totalH = tasks.reduce((s, t) => s + t.hours, 0);
  const doneH = tasks.filter(t => t.completed).reduce((s, t) => s + t.hours, 0);

  return (
    <div style={{ background: palette.surface, borderRadius: 12, border: `1px solid ${palette.border}`, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: palette.text }}>{dayName} {d.getDate()}</div>
          <div style={{ fontSize: 12, color: palette.textMuted }}>{doneH}h completadas de {totalH}h programadas</div>
        </div>
      </div>
      {tasks.length === 0 && <div style={{ color: palette.textDim, fontSize: 13, padding: "20px 0", textAlign: "center" }}>Sin tareas programadas</div>}
      {tasks.map(t => (
        <div key={t.id} style={{
          display: "flex", alignItems: "center", gap: 12, padding: "12px 0",
          borderBottom: `1px solid ${palette.border}`,
        }}>
          <div onClick={() => onToggle(t.id)} style={{
            width: 22, height: 22, borderRadius: 6, flexShrink: 0, cursor: "pointer",
            border: `2px solid ${t.completed ? palette.green : palette.borderLight}`,
            background: t.completed ? palette.green : "transparent",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all .15s",
          }}>
            {t.completed && <span style={{ color: "#fff", fontSize: 13, fontWeight: 700 }}>✓</span>}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: palette.text, textDecoration: t.completed ? "line-through" : "none", opacity: t.completed ? 0.6 : 1 }}>{t.title}</div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
              <Badge color={palette.accentLight} bg={palette.accentDim}>{t.project}</Badge>
              <span style={{ fontSize: 11, color: palette.textMuted }}>{t.hours}h</span>
            </div>
            {t.notes && <div style={{ fontSize: 11, color: palette.textDim, marginTop: 4 }}>{t.notes}</div>}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => onEdit(t)} style={{ background: "none", border: "none", color: palette.textMuted, cursor: "pointer", fontSize: 14 }} title="Editar">✎</button>
            <button onClick={() => onDelete(t.id)} style={{ background: "none", border: "none", color: palette.red, cursor: "pointer", fontSize: 14, opacity: 0.5 }} title="Eliminar">✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Auditor Report ────
function AuditorReport({ tasks, year, month, onExport }) {
  const monthTasks = tasks.filter(t => {
    const d = parseDate(t.date);
    return d.getFullYear() === year && d.getMonth() === month;
  });
  const completed = monthTasks.filter(t => t.completed);
  const totalH = monthTasks.reduce((s, t) => s + t.hours, 0);
  const doneH = completed.reduce((s, t) => s + t.hours, 0);

  const byProject = {};
  monthTasks.forEach(t => {
    if (!byProject[t.project]) byProject[t.project] = { total: 0, done: 0, tasks: 0 };
    byProject[t.project].total += t.hours;
    if (t.completed) byProject[t.project].done += t.hours;
    byProject[t.project].tasks++;
  });

  const maxH = Math.max(...Object.values(byProject).map(v => v.total), 1);

  if (monthTasks.length === 0) {
    return (
      <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 40, textAlign: "center" }}>
        <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
        <div style={{ fontSize: 15, color: palette.text, fontWeight: 600, marginBottom: 6 }}>Sin datos para este mes</div>
        <div style={{ fontSize: 13, color: palette.textMuted }}>Mauro todavía no registró tareas en {MONTHS[month]} {year}.</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
        {[
          { label: "Total horas", value: `${totalH}h`, color: palette.accent },
          { label: "Completadas", value: `${doneH}h`, color: palette.green },
          { label: "Pendientes", value: `${totalH - doneH}h`, color: palette.orange },
          { label: "% Avance", value: totalH ? `${Math.round(doneH/totalH*100)}%` : "0%", color: doneH/totalH >= 0.7 ? palette.green : palette.orange },
        ].map(c => (
          <div key={c.label} style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: c.color, fontFamily: "'DM Sans', sans-serif" }}>{c.value}</div>
            <div style={{ fontSize: 11, color: palette.textMuted, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* By project breakdown */}
      <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 20 }}>
        <h4 style={{ margin: "0 0 16px", fontSize: 14, color: palette.text, fontWeight: 700 }}>Horas por Proyecto — Mauro</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {Object.entries(byProject).sort((a, b) => b[1].total - a[1].total).map(([proj, data]) => (
            <div key={proj}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: palette.text, fontWeight: 600 }}>{proj}</span>
                <span style={{ fontSize: 12, color: palette.textMuted }}>{data.done}h / {data.total}h  ·  {data.tasks} tareas</span>
              </div>
              <div style={{ height: 8, background: palette.bg, borderRadius: 4, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 4, transition: "width .4s",
                  width: `${(data.total / maxH) * 100}%`,
                  background: `linear-gradient(90deg, ${palette.green} ${(data.done/data.total)*100}%, ${palette.accentDim} ${(data.done/data.total)*100}%)`,
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Task list */}
      <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h4 style={{ margin: 0, fontSize: 14, color: palette.text, fontWeight: 700 }}>Detalle de Tareas</h4>
          <Button size="sm" variant="success" onClick={onExport}>📥 Exportar Excel</Button>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${palette.border}` }}>
                {["Estado","Fecha","Tarea","Proyecto","Horas","Notas"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 10px", color: palette.textMuted, fontWeight: 700, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthTasks.sort((a, b) => a.date.localeCompare(b.date)).map(t => (
                <tr key={t.id} style={{ borderBottom: `1px solid ${palette.border}` }}>
                  <td style={{ padding: "10px" }}>
                    {t.completed
                      ? <Badge color={palette.green} bg={palette.greenDim}>✓ Hecho</Badge>
                      : <Badge color={palette.orange} bg={palette.orangeDim}>Pendiente</Badge>
                    }
                  </td>
                  <td style={{ padding: "10px", color: palette.textMuted, whiteSpace: "nowrap" }}>{t.date.split("-").reverse().join("/")}</td>
                  <td style={{ padding: "10px", color: palette.text, fontWeight: 600 }}>{t.title}</td>
                  <td style={{ padding: "10px" }}><Badge color={palette.accentLight} bg={palette.accentDim}>{t.project}</Badge></td>
                  <td style={{ padding: "10px", color: palette.text, fontWeight: 700 }}>{t.hours}h</td>
                  <td style={{ padding: "10px", color: palette.textDim, maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Main App ────
export default function TimeTracker() {
  const [role, setRole] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(2);
  const [selectedDate, setSelectedDate] = useState(fmt(new Date()));
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [employeeTab, setEmployeeTab] = useState("calendar");

  const selectedTasks = tasks.filter(t => t.date === selectedDate);

  const toggleTask = (id) => setTasks(ts => ts.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  const deleteTask = (id) => setTasks(ts => ts.filter(t => t.id !== id));
  const saveTask = (task) => {
    setTasks(ts => {
      const idx = ts.findIndex(t => t.id === task.id);
      if (idx >= 0) { const c = [...ts]; c[idx] = task; return c; }
      return [...ts, task];
    });
  };

  const addProject = (name) => {
    if (!projects.includes(name)) setProjects(p => [...p, name]);
  };
  const renameProject = (oldName, newName) => {
    if (!projects.includes(newName)) {
      setProjects(p => p.map(pr => pr === oldName ? newName : pr));
      setTasks(ts => ts.map(t => t.project === oldName ? { ...t, project: newName } : t));
    }
  };
  const deleteProject = (name) => {
    setProjects(p => p.filter(pr => pr !== name));
    setTasks(ts => ts.map(t => t.project === name ? { ...t, project: "(Sin proyecto)" } : t));
  };

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  // ─── Role Selector ────
  if (!role) {
    return (
      <div style={{
        minHeight: "100vh", background: palette.bg, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Sans', -apple-system, sans-serif", color: palette.text,
      }}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <div style={{ textAlign: "center", maxWidth: 400 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>⏱</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 6px", letterSpacing: -0.5 }}>HoraTrack</h1>
          <p style={{ color: palette.textMuted, fontSize: 14, margin: "0 0 32px" }}>Registro y auditoría de horas trabajadas</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <button onClick={() => setRole("employee")} style={{
              padding: "18px 24px", borderRadius: 14, border: `1px solid ${palette.border}`,
              background: palette.surface, color: palette.text, cursor: "pointer", textAlign: "left",
              fontFamily: "inherit", transition: "all .15s",
            }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>👤</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>Mauro</div>
              <div style={{ fontSize: 12, color: palette.textMuted }}>Programar tareas, registrar horas y gestionar proyectos</div>
            </button>
            <button onClick={() => setRole("auditor")} style={{
              padding: "18px 24px", borderRadius: 14, border: `1px solid ${palette.border}`,
              background: palette.surface, color: palette.text, cursor: "pointer", textAlign: "left",
              fontFamily: "inherit", transition: "all .15s",
            }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>📋</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>Julieta</div>
              <div style={{ fontSize: 12, color: palette.textMuted }}>Ver reporte de horas y exportar a Excel</div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: palette.bg, fontFamily: "'DM Sans', -apple-system, sans-serif", color: palette.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* Header */}
      <header style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "14px 24px", borderBottom: `1px solid ${palette.border}`,
        background: palette.surface, position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 22 }}>⏱</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: -0.3 }}>HoraTrack</span>
            <Badge color={role === "employee" ? palette.accentLight : palette.green} bg={role === "employee" ? palette.accentDim : palette.greenDim}>
              {role === "employee" ? "👤 Mauro" : "📋 Julieta"}
            </Badge>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {role === "employee" && (
            <>
              <div style={{ display: "flex", gap: 4, background: palette.bg, borderRadius: 8, padding: 3 }}>
                <button onClick={() => setEmployeeTab("calendar")} style={{
                  padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
                  fontFamily: "inherit", transition: "all .15s",
                  background: employeeTab === "calendar" ? palette.accent : "transparent",
                  color: employeeTab === "calendar" ? "#fff" : palette.textMuted,
                }}>Calendario</button>
                <button onClick={() => setEmployeeTab("projects")} style={{
                  padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
                  fontFamily: "inherit", transition: "all .15s",
                  background: employeeTab === "projects" ? palette.accent : "transparent",
                  color: employeeTab === "projects" ? "#fff" : palette.textMuted,
                }}>Proyectos</button>
              </div>
              {employeeTab === "calendar" && (
                <Button size="sm" onClick={() => { setEditTask(null); setShowAddModal(true); }}>+ Nueva tarea</Button>
              )}
            </>
          )}
          {role === "auditor" && (
            <Button size="sm" variant="success" onClick={() => exportToExcel(tasks, month, year)}>📥 Exportar Excel</Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => { setRole(null); setEmployeeTab("calendar"); }}>Cambiar</Button>
        </div>
      </header>

      <main style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>
        {/* Month nav */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <button onClick={prevMonth} style={{ background: "none", border: "none", color: palette.textMuted, cursor: "pointer", fontSize: 20, padding: 8 }}>‹</button>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: -0.3 }}>{MONTHS[month]} {year}</h2>
          <button onClick={nextMonth} style={{ background: "none", border: "none", color: palette.textMuted, cursor: "pointer", fontSize: 20, padding: 8 }}>›</button>
        </div>

        {role === "employee" ? (
          employeeTab === "calendar" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <CalendarView tasks={tasks} year={year} month={month} onSelectDate={setSelectedDate} selectedDate={selectedDate} />
              <DayDetail date={selectedDate} tasks={selectedTasks} onToggle={toggleTask} onEdit={(t) => { setEditTask(t); setShowAddModal(true); }} onDelete={deleteTask} />
            </div>
          ) : (
            <ProjectManager projects={projects} tasks={tasks} onAdd={addProject} onRename={renameProject} onDelete={deleteProject} />
          )
        ) : (
          <AuditorReport tasks={tasks} year={year} month={month} onExport={() => exportToExcel(tasks, month, year)} />
        )}
      </main>

      {/* Add/Edit Modal */}
      <Modal open={showAddModal} onClose={() => { setShowAddModal(false); setEditTask(null); }} title={editTask ? "Editar tarea" : "Programar nueva tarea"}>
        <TaskForm initial={editTask} projects={projects} onSave={saveTask} onClose={() => { setShowAddModal(false); setEditTask(null); }} />
      </Modal>
    </div>
  );
}
