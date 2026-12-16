import { useMemo, useState } from "react";
import axios from "axios";
import {
  Bell, CalendarDays, CalendarRange, ChevronRight, Clock3, CloudUpload, FileSpreadsheet,
  GraduationCap, LayoutDashboard, MapPin, ShieldCheck, Sparkles, Users,
  AlertTriangle, CheckCircle2, LoaderCircle, ArrowUpRight, Search, BookOpen, Filter
} from "lucide-react";

const nav = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Timetable analysis", icon: FileSpreadsheet },
  { label: "Weekly timetable", icon: CalendarRange },
  { label: "Faculty schedules", icon: Users },
  { label: "Notifications", icon: Bell }
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [facultySearch, setFacultySearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState("All sections");
  const entries = useMemo(() => analysis?.sheets?.flatMap((sheet) => sheet.entries) || [], [analysis]);
  const faculty = useMemo(() => [...new Set(entries.flatMap((entry) => entry.facultyCandidates || []))].sort(), [entries]);
  const sections = useMemo(() => [...new Set(entries.map((entry) => entry.section).filter(Boolean))].sort(), [entries]);

  async function analyzeWorkbook() {
    if (!file) return;
    setLoading(true); setError(""); setAnalysis(null); setUploadProgress(0);
    const body = new FormData(); body.append("file", file);
    try {
      const { data } = await axios.post("/api/timetable/analyze", body, {
        onUploadProgress: (event) => { if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100)); }
      });
      setUploadProgress(100); setAnalysis(data); setActive("Timetable analysis");
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't read this workbook. Check the API connection and try again.");
    } finally { setLoading(false); }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><GraduationCap size={23}/></div><div><strong>FacultyFlow</strong><small>DEPARTMENT TIMETABLES</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(({label,icon:Icon}) => <button key={label} className={active===label?"nav-item active":"nav-item"} onClick={()=>setActive(label)}><Icon size={18}/><span>{label}</span>{active===label&&<ChevronRight size={15} className="nav-chevron"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure-card"><ShieldCheck size={17}/><div><b>Department workspace</b><small>One place for teaching schedules</small></div></div><div className="profile"><div className="avatar">A</div><div><b>Administrator</b><small>Department coordinator</small></div></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs">Department <ChevronRight size={14}/><b>{active}</b></div><div className="top-actions"><div className="status"><i/> Workspace ready</div><button className="icon-button" aria-label="Open notifications" onClick={()=>setActive("Notifications")}><Bell size={18}/></button><div className="avatar">A</div></div></header>
      <div className="content page-enter">
        {active==="Overview" && <Overview file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyzeWorkbook} error={error} analysis={analysis} setActive={setActive}/>}
        {active==="Timetable analysis" && <AnalysisPage analysis={analysis} entries={entries} file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyzeWorkbook} error={error}/>}
        {active==="Weekly timetable" && <WeeklyPage entries={entries} sections={sections} sectionFilter={sectionFilter} setSectionFilter={setSectionFilter} hasAnalysis={!!analysis}/>}
        {active==="Faculty schedules" && <FacultyPage faculty={faculty} entries={entries} search={facultySearch} setSearch={setFacultySearch} hasAnalysis={!!analysis}/>}
        {active==="Notifications" && <NotificationsPage entries={entries} hasAnalysis={!!analysis}/>}
        <footer>FacultyFlow <span>•</span> Department scheduling workspace <span>•</span> India Standard Time</footer>
      </div>
    </main>
  </div>;
}

function PageHeading({eyebrow,title,desc}) {
  return <section className="welcome-row"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div><div className="date-chip"><CalendarDays size={17}/> Academic year 2026–27</div></section>;
}
function UploadCard({file,setFile,loading,uploadProgress,analyze,error}) {
  const [dragging,setDragging] = useState(false);
  const acceptFile = (candidate) => {
    if (!candidate) return;
    if (!candidate.name.toLowerCase().endsWith(".xlsx")) { return; }
    setFile(candidate);
  };
  return <>
    <section className="hero-card">
      <div className="hero-copy">
        <div className="hero-kicker">TIMETABLE IMPORT</div>
        <h2>Bring your department schedule together.</h2>
        <p>Upload the Excel workbook once. We’ll organise class periods, faculty assignments and teaching venues into clear weekly views.</p>
        <div className={dragging?"drop-zone dragging":"drop-zone"} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);acceptFile(e.dataTransfer.files?.[0]);}}>
          <label className="upload-button"><CloudUpload size={17}/> Select Excel workbook<input type="file" accept=".xlsx" onChange={e=>acceptFile(e.target.files?.[0])}/></label>
          <span>or drop an .xlsx file here</span>
        </div>
        {file&&<div className="selected-file"><FileSpreadsheet size={15}/>{file.name}<button className="remove-file" onClick={()=>setFile(null)} disabled={loading}>Remove</button></div>}
        {loading&&<div className="upload-progress"><div className="progress-copy"><span>{uploadProgress<100?"Uploading workbook":"Reading timetable sheets"}</span><b>{uploadProgress<100?uploadProgress+"%":"Working…"}</b></div><div className="progress-track"><i style={{width:Math.max(uploadProgress,5)+"%"}}/></div><div className="processing-steps"><span className="step-live">Read sheets</span><span>Match periods</span><span>Find faculty</span></div></div>}
      </div>
      <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="calendar-art"><div className="calendar-top"><span/><span/><span/></div><div className="calendar-grid">{Array.from({length:12},(_,i)=><i key={i} className={[2,4,7,9].includes(i)?"filled":""}/>)}</div><div className="calendar-check"><CheckCircle2 size={23}/></div></div></div>
    </section>
    {file&&<div className="analyze-row"><div><b>{file.name}</b><small>Excel workbook · Ready to inspect</small></div><button className="primary-button" onClick={analyze} disabled={loading}>{loading?<LoaderCircle className="spin" size={17}/>:<Sparkles size={17}/>} {loading?"Analysing…":"Analyse workbook"}</button></div>}
    {error&&<div className="error-banner"><AlertTriangle size={18}/>{error}</div>}
  </>;
}
function Overview({file,setFile,loading,uploadProgress,analyze,error,analysis,setActive}) {
 return <>
  <PageHeading eyebrow="DEPARTMENT OVERVIEW" title="Your timetable, at a glance" desc="Import the department workbook to organise teaching hours, faculty assignments and classroom details."/>
  <UploadCard file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyze} error={error}/>
  <div className="metrics">
    <Metric icon={FileSpreadsheet} label="Worksheets read" value={analysis?.summary.sheets??"—"} tone="blue"/>
    <Metric icon={CalendarDays} label="Class periods found" value={analysis?.summary.classEntries??"—"} tone="green"/>
    <Metric icon={Users} label="Faculty identified" value={analysis?.summary.facultyIdentified??"—"} tone="purple"/>
    <Metric icon={AlertTriangle} label="Items to review" value={analysis?.summary.warnings??"—"} tone="amber"/>
  </div>
  <section className="empty-grid">
    <div className="panel"><div className="panel-heading"><div><h3>From workbook to weekly plan</h3><p>A clear review process before reminders are enabled.</p></div><BookOpen size={19}/></div>
      <Step n="01" title="Read the workbook" desc="Identify class sheets, teaching days and period columns."/>
      <Step n="02" title="Build the timetable" desc="Arrange subjects, times and venues into a weekly grid."/>
      <Step n="03" title="Check assignments" desc="Review faculty names and any unclear source details."/>
      <Step n="04" title="Prepare reminders" desc="Use the approved timetable to prepare class alerts."/>
    </div>
    <div className="panel"><div className="panel-heading"><div><h3>Go to a workspace</h3><p>Open the view you need.</p></div><ArrowUpRight size={19}/></div>
      <button className="quick-link" onClick={()=>setActive("Timetable analysis")}><FileSpreadsheet/> Review workbook analysis <ChevronRight/></button>
      <button className="quick-link" onClick={()=>setActive("Weekly timetable")}><CalendarRange/> View department timetable <ChevronRight/></button>
      <button className="quick-link" onClick={()=>setActive("Faculty schedules")}><Users/> Browse faculty schedules <ChevronRight/></button>
      <button className="quick-link" onClick={()=>setActive("Notifications")}><Bell/> Review reminder settings <ChevronRight/></button>
    </div>
  </section>
 </>;
}
function AnalysisPage({analysis,entries,file,setFile,loading,uploadProgress,analyze,error}) {
 return <>
  <PageHeading eyebrow="WORKBOOK REVIEW" title="Timetable analysis" desc="Review every worksheet, inspect extracted teaching periods and resolve incomplete or unusual source details."/>
  <UploadCard file={file} setFile={setFile} loading={loading} uploadProgress={uploadProgress} analyze={analyze} error={error}/>
  {analysis?<><div className="metrics">
    <Metric icon={FileSpreadsheet} label="Worksheets read" value={analysis.summary.sheets} tone="blue"/>
    <Metric icon={CalendarDays} label="Class periods found" value={analysis.summary.classEntries} tone="green"/>
    <Metric icon={Users} label="Faculty identified" value={analysis.summary.facultyIdentified??0} tone="purple"/>
    <Metric icon={AlertTriangle} label="Items to review" value={analysis.summary.warnings} tone="amber"/>
  </div><AnalysisView analysis={analysis} entries={entries}/></>:<div className="panel empty-state"><FileSpreadsheet size={32}/><h3>No workbook has been analysed yet</h3><p>Select the department .xlsx file above, then choose “Analyse workbook”.</p></div>}
 </>;
}
function WeeklyPage({entries,sections,sectionFilter,setSectionFilter,hasAnalysis}) {
 const visible=entries.filter(e=>sectionFilter==="All sections"||e.section===sectionFilter);
 return <>
  <PageHeading eyebrow="DEPARTMENT SCHEDULE" title="Weekly timetable" desc="Browse the department week by day and period. Filter to one class section to make room for every subject, venue and faculty assignment."/>
  {!hasAnalysis?<div className="panel empty-state"><CalendarRange size={32}/><h3>Your weekly timetable will appear here</h3><p>Upload and analyse the department workbook to build the timetable grid.</p></div>:<>
    <div className="schedule-toolbar panel"><div><span className="toolbar-label">CLASS SECTION</span><select value={sectionFilter} onChange={e=>setSectionFilter(e.target.value)}><option>All sections</option>{sections.map(s=><option key={s}>{s}</option>)}</select></div><div className="schedule-legend"><span><i className="legend-dot theory"/> Theory / class</span><span><i className="legend-dot lab"/> Laboratory</span></div></div>
    <TimetableGrid entries={visible} mode="department"/>
  </>}
 </>;
}
function FacultyPage({faculty,entries,search,setSearch,hasAnalysis}) {
 const [selected,setSelected]=useState("");
 const filtered=faculty.filter(name=>name.toLowerCase().includes(search.toLowerCase()));
 const currentFaculty=filtered.includes(selected)?selected:(filtered[0]||"");
 const selectedEntries=entries.filter(e=>(e.facultyCandidates||[]).includes(currentFaculty));
 return <>
  <PageHeading eyebrow="FACULTY WORKSPACE" title="Faculty schedules" desc="Find a colleague and view their teaching week in a period-by-period grid, including class sections and venues."/>
  {!hasAnalysis?<div className="panel empty-state"><Users size={32}/><h3>No faculty schedules yet</h3><p>Analyse a department workbook first. Faculty members will be listed here.</p></div>:<>
    <div className="faculty-layout">
      <div className="panel faculty-panel"><div className="faculty-panel-heading"><div><h3>Faculty directory</h3><p>{faculty.length} faculty names found in the workbook</p></div></div>
        <div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by faculty name"/></div>
        <div className="faculty-chips">{filtered.map(name=><button key={name} className={currentFaculty===name?"faculty-chip selected":"faculty-chip"} onClick={()=>setSelected(name)}>{name}</button>)}</div>
        {!filtered.length&&<p className="muted">No faculty names match this search.</p>}
      </div>
      <div className="faculty-summary panel"><span className="toolbar-label">SELECTED FACULTY</span><h2>{currentFaculty||"No faculty identified"}</h2><p>{selectedEntries.length} assigned class periods in the imported workbook.</p><div className="faculty-summary-stat"><CalendarDays/><div><b>{new Set(selectedEntries.map(e=>e.day)).size}</b><span>Teaching days</span></div></div><div className="faculty-summary-stat"><MapPin/><div><b>{new Set(selectedEntries.map(e=>e.venue).filter(Boolean)).size}</b><span>Venues used</span></div></div></div>
    </div>
    {currentFaculty?<><div className="section-title schedule-title"><div><h2>Weekly teaching timetable</h2><p>Each timetable cell shows the subject, class section and teaching venue. Select a faculty member to see only their assigned periods.</p></div><span className="count-pill">{selectedEntries.length} periods</span></div><TimetableGrid entries={selectedEntries} mode="faculty"/></>:<div className="panel empty-state"><Users/><h3>No faculty names found</h3><p>Check the Faculty Incharge mapping in the workbook.</p></div>}
  </>}
 </>;
}
function TimetableGrid({entries,mode}) {
 const periods=useMemo(()=>[...new Map(entries.map(e=>[String(e.period),{period:e.period,startMinute:e.startMinute,endMinute:e.endMinute,time:e.time}])).values()].sort((a,b)=>(a.startMinute??a.period)-(b.startMinute??b.period)),[entries]);
 const cellEntries=(day,period)=>entries.filter(e=>e.day?.toLowerCase()===day.toLowerCase()&&String(e.period)===String(period));
 if(!periods.length) return <div className="panel empty-state"><CalendarRange/><h3>No class periods to display</h3><p>There are no extracted teaching periods for this selection.</p></div>;
 return <div className="timetable-shell panel"><div className="timetable-heading"><div><h3>{mode==="faculty"?"Faculty week":"Department week"}</h3><p>{mode==="faculty"?"Your teaching commitments, arranged by day and period.":"Department classes arranged by section, day and period."}</p></div><span className="count-pill">{periods.length} periods · {DAYS.length} days</span></div>
   <div className="timetable-scroll"><table className="timetable-grid"><thead><tr><th className="period-head">PERIOD / TIME</th>{DAYS.map(day=><th key={day}>{day}</th>)}</tr></thead><tbody>{periods.map(period=><tr key={period.period}><th className="period-cell"><b>Period {period.period}</b><span>{period.time||"Time not available"}</span></th>{DAYS.map(day=>{const matches=cellEntries(day,period.period);return <td key={day}>{matches.length?matches.map((entry,i)=><div key={i} className={/lab/i.test(entry.subject)?"timetable-event lab-event":"timetable-event"}><b>{entry.subject}</b><span>{entry.section}</span><small><MapPin size={11}/>{entry.venue||"Venue to confirm"}</small>{mode==="department"&&entry.facultyCandidates?.length>0&&<small><Users size={11}/>{entry.facultyCandidates.join(", ")}</small>}</div>):<div className="empty-slot">—</div>}</td>;})}</tr>)}</tbody></table></div>
   <div className="timetable-footnote"><span><i className="legend-dot theory"/> Scheduled class</span><span><i className="legend-dot lab"/> Laboratory</span><span>Empty cells mean no class was found for that day and period in the uploaded workbook.</span></div>
 </div>;
}
function NotificationsPage({entries,hasAnalysis}) {
 const [lead,setLead]=useState("15");
 const reminders=entries.slice(0,6);
 return <>
  <PageHeading eyebrow="REMINDER CENTRE" title="Class reminders" desc="Set the preferred reminder lead time and review the class details that will appear in faculty alerts."/>
  <div className="panel reminder-settings"><div><h3>Reminder lead time</h3><p>How long before a class should a faculty member be notified?</p></div><select value={lead} onChange={e=>setLead(e.target.value)}><option value="5">5 minutes before class</option><option value="10">10 minutes before class</option><option value="15">15 minutes before class</option><option value="30">30 minutes before class</option></select></div>
  {!hasAnalysis?<div className="panel empty-state"><Bell size={32}/><h3>No reminders to preview</h3><p>Analyse the department timetable first. Reminder previews will use the extracted class schedule.</p></div>:<div className="panel"><div className="panel-heading"><div><h3>Upcoming reminder examples</h3><p>Preview only. Live delivery will be enabled after faculty accounts and notification permissions are configured.</p></div><span className="count-pill">{reminders.length} examples</span></div>{reminders.map((entry,i)=><div className="preview-alert" key={i}><div className="alert-symbol"><Bell size={18}/></div><div><small>{entry.day} · {entry.time} · {lead} MIN BEFORE</small><b>{entry.subject} — {entry.section}</b><span>{entry.venue||"Venue to confirm"} · {(entry.facultyCandidates||[]).join(", ")||"Faculty assignment to review"}</span></div></div>)}</div>}
 </>;
}
function AnalysisView({analysis,entries}) {
 return <section className="analysis-section"><div className="section-title"><div><h2>Workbook results</h2><p>Review the extracted timetable before using it for faculty schedules and reminders.</p></div><span className="success-pill"><CheckCircle2 size={14}/> Workbook read</span></div>
  <div className="sheet-grid">{analysis.sections.map(s=><div className="sheet-card" key={s.name}><FileSpreadsheet size={18}/><div><b>{s.name}</b><small>{s.entries} class periods · {s.venue||"Venue needs review"}</small></div></div>)}</div>
  <div className="panel table-panel"><div className="panel-heading"><div><h3>Extracted class periods</h3><p>Showing up to 100 rows from the workbook.</p></div><span className="count-pill">{entries.length} periods</span></div><EntryTable entries={entries.slice(0,100)}/></div>
  <div className="warning-panel"><AlertTriangle size={18}/><div><b>Items to review</b>{analysis.warnings.length?analysis.warnings.map((w,i)=><p key={i}>{w.sheet}{w.day?` · ${w.day} · Period ${w.period}`:""}: {w.message}</p>):<p>No workbook warnings were returned. Confirm faculty and venue assignments before enabling reminders.</p>}</div></div>
  <p className="analysis-note">{analysis.note}</p>
 </section>;
}
function EntryTable({entries}) { return <div className="table-wrap"><table><thead><tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>SECTION</th><th>VENUE</th><th>FACULTY</th></tr></thead><tbody>{entries.map((e,i)=><tr key={i}><td>{e.day}</td><td>{e.time}</td><td><b>{e.subject}</b></td><td>{e.section}</td><td>{e.venue||"Review venue"}</td><td>{e.facultyCandidates?.join(", ")||"Assignment to review"}</td></tr>)}</tbody></table>{!entries.length&&<p className="muted">No class periods were extracted from this workbook.</p>}</div>; }
function Metric({icon:Icon,label,value,tone}) { return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={19}/></div><div><strong>{value}</strong><span>{label}</span></div><ArrowUpRight size={16} className="metric-arrow"/></div>; }
function Step({n,title,desc}) { return <div className="step-row"><div className="step-number">{n}</div><div><b>{title}</b><small>{desc}</small></div><CheckCircle2 size={17}/></div>; }
