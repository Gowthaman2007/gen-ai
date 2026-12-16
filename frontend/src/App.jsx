import { useMemo, useState } from "react";
import axios from "axios";
import {
  Bell, CalendarDays, ChevronRight, Clock3, CloudUpload, FileSpreadsheet,
  GraduationCap, LayoutDashboard, MapPin, Search, ShieldCheck, Sparkles,
  Users, AlertTriangle, CheckCircle2, LoaderCircle, ArrowUpRight
} from "lucide-react";

const API = "/api";
const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Timetable analysis", icon: CalendarDays },
  { label: "Faculty schedules", icon: Users },
  { label: "Notifications", icon: Bell }
];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const entries = useMemo(() => analysis?.sheets?.flatMap((sheet) => sheet.entries) || [], [analysis]);

  async function analyzeWorkbook() {
    if (!file) return;
    setLoading(true);
    setError("");
    setAnalysis(null);
    const body = new FormData();
    body.append("file", file);
    try {
      const { data } = await axios.post(`${API}/timetable/analyze`, body);
      setAnalysis(data);
      setActive("Timetable analysis");
    } catch (err) {
      setError(err.response?.data?.message || "Could not analyze this workbook. Check that the API server is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={23}/></div>
          <div><strong>FacultyFlow<span> AI</span></strong><small>ACADEMIC INTELLIGENCE</small></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(({ label, icon: Icon }) => (
            <button key={label} className={active === label ? "nav-item active" : "nav-item"} onClick={() => setActive(label)}>
              <Icon size={18}/><span>{label}</span>{active === label && <ChevronRight size={15} className="nav-chevron"/>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-card"><ShieldCheck size={17}/><div><b>Department workspace</b><small>Timetable data stays controlled</small></div></div>
          <div className="profile"><div className="avatar">A</div><div><b>Administrator</b><small>Department coordinator</small></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">Workspace <ChevronRight size={14}/> <b>{active}</b></div>
          <div className="top-actions"><div className="status"><i/> System ready</div><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button><div className="avatar">A</div></div>
        </header>

        <div className="content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={14}/> TIMETABLE INTELLIGENCE</div><h1>Good morning, Admin</h1><p>Turn your department timetable into clear faculty schedules and timely class reminders.</p></div>
            <div className="date-chip"><CalendarDays size={17}/> Academic year 2026–27</div>
          </section>

          <section className="hero-card">
            <div className="hero-copy"><div className="hero-kicker">EXCEL → INTELLIGENCE → ACTION</div><h2>One timetable.<br/>Every faculty informed.</h2><p>Upload the department workbook. FacultyFlow analyzes class slots, subjects and venues, then prepares personalized schedules.</p><label className="upload-button"><CloudUpload size={17}/> Choose timetable Excel<input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files?.[0] || null)}/></label>{file && <div className="selected-file"><FileSpreadsheet size={15}/>{file.name}</div>}</div>
            <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="calendar-art"><div className="calendar-top"><span/><span/><span/></div><div className="calendar-grid">{Array.from({length: 12}, (_, i) => <i key={i} className={ [2,4,7,9].includes(i) ? "filled" : ""}/>)}</div><div className="calendar-check"><CheckCircle2 size={23}/></div></div><div className="floating-note"><Bell size={15}/><span><b>Next class reminder</b><small>Ready after verification</small></span></div></div>
          </section>

          {file && <div className="analyze-row"><div><b>{file.name}</b><small>Ready for workbook analysis</small></div><button className="primary-button" onClick={analyzeWorkbook} disabled={loading}>{loading ? <LoaderCircle className="spin" size={17}/> : <Sparkles size={17}/>} {loading ? "Analyzing workbook..." : "Analyze timetable"}</button></div>}
          {error && <div className="error-banner"><AlertTriangle size={18}/>{error}</div>}

          <section className="metrics">
            <Metric icon={FileSpreadsheet} label="Worksheets detected" value={analysis ? analysis.summary.sheets : "—"} tone="blue"/>
            <Metric icon={CalendarDays} label="Class entries extracted" value={analysis ? analysis.summary.classEntries : "—"} tone="green"/>
            <Metric icon={Users} label="Sections identified" value={analysis ? analysis.summary.sections : "—"} tone="purple"/>
            <Metric icon={AlertTriangle} label="Faculty identified" value={analysis ? analysis.summary.facultyIdentified : "—"} tone="amber"/>
          </section>

          {analysis ? <AnalysisView analysis={analysis} entries={entries}/> : <section className="empty-grid">
            <div className="panel quick-panel"><div className="panel-heading"><div><h3>How analysis works</h3><p>Four steps from workbook to faculty reminders</p></div><Sparkles size={19}/></div><Step n="01" title="Read worksheets" desc="Detect each class and its timetable grid."/><Step n="02" title="Extract class slots" desc="Identify day, subject, period and venue."/><Step n="03" title="Verify faculty mapping" desc="Review ambiguous or missing assignments."/><Step n="04" title="Activate reminders" desc="Prepare personalized class alerts after approval."/></div>
            <div className="panel insight-panel"><div className="panel-heading"><div><h3>Automation preview</h3><p>What faculty will receive</p></div><Bell size={19}/></div><div className="preview-alert"><div className="alert-symbol"><Clock3 size={19}/></div><div><small>UPCOMING CLASS</small><b>Your next class is approaching</b><span>Subject · Section · Time</span></div></div><div className="preview-alert"><div className="alert-symbol green"><MapPin size={19}/></div><div><small>WHERE TO GO</small><b>Proceed to your assigned venue</b><span>Room or laboratory location</span></div></div><div className="preview-alert"><div className="alert-symbol purple"><CalendarDays size={19}/></div><div><small>DAILY BRIEFING</small><b>Your schedule for today</b><span>Classes, breaks and free periods</span></div></div></div>
          </section>}

          <footer>FacultyFlow AI <span>•</span> Department timetable automation <span>•</span> Asia/Kolkata</footer>
        </div>
      </main>
    </div>
  );
}

function Metric({ icon: Icon, label, value, tone }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19}/></div><div><strong>{value}</strong><span>{label}</span></div><ArrowUpRight size={16} className="metric-arrow"/></div>;
}
function Step({ n, title, desc }) {
  return <div className="step-row"><div className="step-number">{n}</div><div><b>{title}</b><small>{desc}</small></div><CheckCircle2 size={17}/></div>;
}
function AnalysisView({ analysis, entries }) {
  return <section className="analysis-section">
    <div className="section-title"><div><h2>Workbook analysis results</h2><p>Extracted timetable data, faculty candidates and venues. Verify source anomalies before activating reminders.</p></div><span className="success-pill"><CheckCircle2 size={14}/> Analysis complete</span></div>
    <div className="sheet-grid">{analysis.sections.map((section) => <div className="sheet-card" key={section.name}><FileSpreadsheet size={18}/><div><b>{section.name}</b><small>{section.entries} class entries · {section.venue || "Venue needs verification"}</small></div></div>)}</div>
    <div className="panel table-panel"><div className="panel-heading"><div><h3>Extracted class entries</h3><p>First 80 entries from the workbook</p></div><span className="count-pill">{entries.length} entries</span></div><div className="table-wrap"><table><thead><tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>SECTION</th><th>VENUE</th><th>FACULTY</th></tr></thead><tbody>{entries.slice(0,80).map((entry, i) => <tr key={i}><td>{entry.day}</td><td>{entry.time}</td><td><b>{entry.subject}</b></td><td>{entry.section}</td><td>{entry.venue || "Verify"}</td><td>{entry.facultyCandidates?.length ? entry.facultyCandidates.join(", ") : <span className="verify-pill">Needs mapping</span>}</td></tr>)}</tbody></table></div></div>
    <div className="warning-panel"><AlertTriangle size={18}/><div><b>Verification required</b>{analysis.warnings.length ? analysis.warnings.map((warning, i) => <p key={i}>{warning.sheet}{warning.day ? ` · ${warning.day} · Period ${warning.period}` : ""}: {warning.message}</p>) : <p>Review faculty assignments and any unusual period timings before publishing.</p> }</div></div>
    <p className="analysis-note">{analysis.note}</p>
  </section>;
}
