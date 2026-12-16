import { useMemo, useState } from "react";
import axios from "axios";
import {
  Bell, CalendarDays, ChevronRight, Clock3, CloudUpload, FileSpreadsheet,
  GraduationCap, LayoutDashboard, MapPin, ShieldCheck, Sparkles, Users,
  AlertTriangle, CheckCircle2, LoaderCircle, ArrowUpRight, Search, ArrowLeft
} from "lucide-react";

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
  const [uploadProgress, setUploadProgress] = useState(0);
  const [facultySearch, setFacultySearch] = useState("");
  const entries = useMemo(() => analysis?.sheets?.flatMap((sheet) => sheet.entries) || [], [analysis]);
  const faculty = useMemo(() => {
    const names = new Set(entries.flatMap((entry) => entry.facultyCandidates || []));
    return [...names].sort();
  }, [entries]);

  async function analyzeWorkbook() {
    if (!file) return;
    setLoading(true); setError(""); setAnalysis(null); setUploadProgress(0);
    const body = new FormData(); body.append("file", file);
    try {
      const { data } = await axios.post("/api/timetable/analyze", body, { onUploadProgress: (event) => { if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100)); } });
      setUploadProgress(100);
      setAnalysis(data); setActive("Timetable analysis");
    } catch (err) {
      setError(err.response?.data?.message || "Analysis failed. Confirm that the backend is running on port 5001.");
    } finally { setLoading(false); }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><GraduationCap size={23}/></div><div><strong>FacultyFlow<span> AI</span></strong><small>ACADEMIC INTELLIGENCE</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({label,icon:Icon}) => <button key={label} className={active===label?"nav-item active":"nav-item"} onClick={()=>setActive(label)}><Icon size={18}/><span>{label}</span>{active===label&&<ChevronRight size={15} className="nav-chevron"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={17}/><div><b>Department workspace</b><small>Timetable data stays controlled</small></div></div><div className="profile"><div className="avatar">A</div><div><b>Administrator</b><small>Department coordinator</small></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs">Workspace <ChevronRight size={14}/><b>{active}</b></div><div className="top-actions"><div className="status"><i/> System ready</div><button className="icon-button" aria-label="Notifications" onClick={()=>setActive("Notifications")}><Bell size={18}/></button><div className="avatar">A</div></div></header>
      <div className="content page-enter">
        {active==="Overview" && <Overview file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyzeWorkbook} error={error} analysis={analysis} setActive={setActive}/>}
        {active==="Timetable analysis" && <AnalysisPage analysis={analysis} entries={entries} file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyzeWorkbook} error={error}/>}
        {active==="Faculty schedules" && <FacultyPage faculty={faculty} entries={entries} search={facultySearch} setSearch={setFacultySearch} hasAnalysis={!!analysis}/>}
        {active==="Notifications" && <NotificationsPage entries={entries} hasAnalysis={!!analysis}/>}
        <footer>FacultyFlow AI <span>•</span> Department timetable automation <span>•</span> Asia/Kolkata</footer>
      </div>
    </main>
  </div>;
}

function PageHeading({eyebrow,title,desc}) { return <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/>{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div><div className="date-chip"><CalendarDays size={17}/> Academic year 2026–27</div></section>; }
function UploadCard({file,setFile,loading,uploadProgress,analyze,error}) {
  const [dragging,setDragging] = useState(false);
  const acceptFile = (candidate) => {
    if (candidate && candidate.name.toLowerCase().endsWith(".xlsx")) setFile(candidate);
  };
  return <>
    <section className="hero-card">
      <div className="hero-copy">
        <div className="hero-kicker">EXCEL → INTELLIGENCE → ACTION</div>
        <h2>One timetable.<br/>Every faculty informed.</h2>
        <p>Upload the department workbook. FacultyFlow analyzes class slots, subjects and venues, then prepares personalized schedules.</p>
        <div className={dragging?"drop-zone dragging":"drop-zone"} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);acceptFile(e.dataTransfer.files?.[0]);}}>
          <label className="upload-button"><CloudUpload size={17}/> Choose timetable Excel<input type="file" accept=".xlsx" onChange={e=>acceptFile(e.target.files?.[0])}/></label>
          <span>or drag and drop your .xlsx file here</span>
        </div>
        {file&&<div className="selected-file"><FileSpreadsheet size={15}/>{file.name}<button className="remove-file" onClick={()=>setFile(null)} disabled={loading}>Remove</button></div>}
        {loading&&<div className="upload-progress"><div className="progress-copy"><span>{uploadProgress<100?"Uploading workbook":"Analyzing timetable structure"}</span><b>{uploadProgress<100?uploadProgress+"%":"Please wait"}</b></div><div className="progress-track"><i style={{width:uploadProgress+"%"}}/></div><div className="processing-steps"><span className="step-live">Reading sheets</span><span>Extracting periods</span><span>Checking faculty</span></div></div>}
      </div>
      <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="calendar-art"><div className="calendar-top"><span/><span/><span/></div><div className="calendar-grid">{Array.from({length:12},(_,i)=><i key={i} className={[2,4,7,9].includes(i)?"filled":""}/>)}</div><div className="calendar-check"><CheckCircle2 size={23}/></div></div></div>
    </section>
    {file&&<div className="analyze-row"><div><b>{file.name}</b><small>Ready for workbook analysis</small></div><button className="primary-button" onClick={analyze} disabled={loading}>{loading?<LoaderCircle className="spin" size={17}/>:<Sparkles size={17}/>} {loading?"Analyzing workbook...":"Analyze timetable"}</button></div>}
    {error&&<div className="error-banner"><AlertTriangle size={18}/>{error}</div>}
  </>;
}
function Overview({file,setFile,loading,analyze,error,analysis,setActive}) {
 return <><PageHeading eyebrow="TIMETABLE INTELLIGENCE" title="Good morning, Admin" desc="Upload a timetable and turn it into clear faculty schedules and class reminders."/><UploadCard {...{file,setFile,loading,analyze,error}}/><div className="metrics"><Metric icon={FileSpreadsheet} label="Worksheets detected" value={analysis?.summary.sheets??"—"} tone="blue"/><Metric icon={CalendarDays} label="Class entries extracted" value={analysis?.summary.classEntries??"—"} tone="green"/><Metric icon={Users} label="Sections identified" value={analysis?.summary.sections??"—"} tone="purple"/><Metric icon={AlertTriangle} label="Faculty identified" value={analysis?.summary.facultyIdentified??"—"} tone="amber"/></div><section className="empty-grid"><div className="panel"><div className="panel-heading"><div><h3>How analysis works</h3><p>Four steps from workbook to faculty reminders</p></div><Sparkles size={19}/></div><Step n="01" title="Read worksheets" desc="Detect each class and its timetable grid."/><Step n="02" title="Extract class slots" desc="Identify day, subject, period and venue."/><Step n="03" title="Verify faculty mapping" desc="Review ambiguous or missing assignments."/><Step n="04" title="Activate reminders" desc="Prepare personalized class alerts after approval."/></div><div className="panel"><div className="panel-heading"><div><h3>Quick access</h3><p>Open an available workspace module</p></div></div><button className="quick-link" onClick={()=>setActive("Timetable analysis")}><CalendarDays/> Timetable analysis <ChevronRight/></button><button className="quick-link" onClick={()=>setActive("Faculty schedules")}><Users/> Faculty schedules <ChevronRight/></button><button className="quick-link" onClick={()=>setActive("Notifications")}><Bell/> Notifications <ChevronRight/></button></div></section></>;
}
function AnalysisPage({analysis,entries,file,setFile,loading,analyze,error}) {
 return <><PageHeading eyebrow="WORKBOOK INSPECTION" title="Timetable analysis" desc="Upload and inspect every class sheet, period, subject, faculty mapping and venue."/><UploadCard {...{file,setFile,loading,analyze,error}}/>{analysis?<><div className="metrics"><Metric icon={FileSpreadsheet} label="Worksheets detected" value={analysis.summary.sheets} tone="blue"/><Metric icon={CalendarDays} label="Class entries extracted" value={analysis.summary.classEntries} tone="green"/><Metric icon={Users} label="Faculty identified" value={analysis.summary.facultyIdentified??0} tone="purple"/><Metric icon={AlertTriangle} label="Items to verify" value={analysis.summary.warnings} tone="amber"/></div><AnalysisView analysis={analysis} entries={entries}/></>:<div className="panel empty-state"><FileSpreadsheet size={32}/><h3>No timetable analyzed yet</h3><p>Choose the .xlsx workbook above and select Analyze timetable.</p></div>}</>;
}
function FacultyPage({faculty,entries,search,setSearch,hasAnalysis}) {
 const filtered=faculty.filter(name=>name.toLowerCase().includes(search.toLowerCase()));
 const [selected,setSelected]=useState("");
 const selectedEntries=entries.filter(e=>(e.facultyCandidates||[]).includes(selected));
 return <><PageHeading eyebrow="FACULTY WORKSPACE" title="Faculty schedules" desc="View individual faculty teaching schedules extracted from the uploaded workbook."/>
 {!hasAnalysis?<div className="panel empty-state"><Users size={32}/><h3>Upload a timetable first</h3><p>Faculty schedules will appear after workbook analysis.</p></div>:<><div className="panel faculty-panel"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search faculty name..."/></div><div className="faculty-chips">{filtered.map(name=><button key={name} className={selected===name?"faculty-chip selected":"faculty-chip"} onClick={()=>setSelected(name)}>{name}</button>)}</div>{!filtered.length&&<p className="muted">No faculty matched your search.</p>}</div>{selected&&<div className="panel table-panel"><div className="panel-heading"><div><h3>{selected}</h3><p>Class entries assigned to this faculty candidate. Admin confirmation is still required.</p></div><span className="count-pill">{selectedEntries.length} classes</span></div><EntryTable entries={selectedEntries}/></div>}</>}</>;
}
function NotificationsPage({entries,hasAnalysis}) {
 const [lead,setLead]=useState("15");
 const reminders=entries.slice(0,6);
 return <><PageHeading eyebrow="REMINDER CENTER" title="Notifications" desc="Configure reminder lead times and preview alerts derived from the analyzed timetable."/>
 <div className="panel reminder-settings"><div><h3>Class reminder timing</h3><p>Choose how early the system should notify faculty.</p></div><select value={lead} onChange={e=>setLead(e.target.value)}><option value="5">5 minutes before</option><option value="10">10 minutes before</option><option value="15">15 minutes before</option><option value="30">30 minutes before</option></select></div>
 {!hasAnalysis?<div className="panel empty-state"><Bell size={32}/><h3>No timetable reminders yet</h3><p>Analyze a timetable to preview faculty class reminders.</p></div>:<div className="panel"><div className="panel-heading"><div><h3>Reminder preview</h3><p>Preview only — push delivery will be enabled after faculty accounts and devices are registered.</p></div><span className="count-pill">{reminders.length} previews</span></div>{reminders.map((entry,i)=><div className="preview-alert" key={i}><div className="alert-symbol"><Bell size={18}/></div><div><small>{entry.day} · {entry.time} · {lead} MIN BEFORE</small><b>{entry.subject} — {entry.section}</b><span>{entry.venue||"Venue needs verification"} · {(entry.facultyCandidates||[]).join(", ")||"Faculty mapping needed"}</span></div></div>)}</div>}</>;
}
function Metric({icon:Icon,label,value,tone}) { return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19}/></div><div><strong>{value}</strong><span>{label}</span></div><ArrowUpRight size={16} className="metric-arrow"/></div>; }
function Step({n,title,desc}) { return <div className="step-row"><div className="step-number">{n}</div><div><b>{title}</b><small>{desc}</small></div><CheckCircle2 size={17}/></div>; }
function AnalysisView({analysis,entries}) {
 return <section className="analysis-section"><div className="section-title"><div><h2>Workbook analysis results</h2><p>Extracted timetable data. Verify warnings before activating reminders.</p></div><span className="success-pill"><CheckCircle2 size={14}/> Analysis complete</span></div><div className="sheet-grid">{analysis.sections.map((s)=><div className="sheet-card" key={s.name}><FileSpreadsheet size={18}/><div><b>{s.name}</b><small>{s.entries} class entries · {s.venue||"Venue needs verification"}</small></div></div>)}</div><div className="panel table-panel"><div className="panel-heading"><div><h3>Extracted class entries</h3><p>First 100 entries</p></div><span className="count-pill">{entries.length} entries</span></div><EntryTable entries={entries.slice(0,100)}/></div><div className="warning-panel"><AlertTriangle size={18}/><div><b>Verification required</b>{analysis.warnings.length?analysis.warnings.map((w,i)=><p key={i}>{w.sheet}{w.day?` · ${w.day} · Period ${w.period}`:""}: {w.message}</p>):<p>Review faculty mappings and unusual timings before activating reminders.</p>}</div></div><p className="analysis-note">{analysis.note}</p></section>;
}
function EntryTable({entries}) { return <div className="table-wrap"><table><thead><tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>SECTION</th><th>VENUE</th><th>FACULTY</th></tr></thead><tbody>{entries.map((e,i)=><tr key={i}><td>{e.day}</td><td>{e.time}</td><td><b>{e.subject}</b></td><td>{e.section}</td><td>{e.venue||"Verify"}</td><td>{e.facultyCandidates?.join(", ")||"Needs mapping"}</td></tr>)}</tbody></table>{!entries.length&&<p className="muted">No class entries were extracted.</p>}</div>; }
