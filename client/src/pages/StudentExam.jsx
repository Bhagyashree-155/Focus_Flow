import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../services/api";
import WebcamMonitor from "../monitoring/WebcamMonitor";

export default function StudentExam() {
  const { sessionId } = useParams();
  const [seconds, setSeconds] = useState(25 * 60);
  const [started, setStarted] = useState(false);
  const timerRef = useRef(null);
  const userId = localStorage.getItem('userId');
  const [code, setCode] = useState("function add(a,b){\n  return a+b;\n}\nconsole.log(add(2,3));");
  const [output, setOutput] = useState("");

  useEffect(() => {
    const handler = () => {
      if (document.hidden) {
        API.post("/monitor/event", { userId, sessionId, type: "TAB_SWITCH", meta: {} }).catch(()=>{});
        alert('Tab switch detected and logged.');
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [sessionId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.key === 'v') {
        API.post('/monitor/event', { userId, sessionId, type: 'PASTE', meta: {} }).catch(()=>{});
      }
      if (e.ctrlKey && e.key === 'c') {
        API.post('/monitor/event', { userId, sessionId, type: 'COPY', meta: {} }).catch(()=>{});
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [sessionId]);

  useEffect(() => {
    if (!started) return;
    timerRef.current = setInterval(() => setSeconds(s => s - 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [started]);

  useEffect(() => {
    if (seconds <= 0) {
      API.post(`/session/${sessionId}/finish`).catch(()=>{});
      clearInterval(timerRef.current);
      alert('Session finished');
    }
  }, [seconds, sessionId]);

  function run() {
    const logs = [];
    const originalLog = console.log;
    console.log = function(...args) { logs.push(args.join(" ")); };
    try {
      new Function(code)();
      setOutput(logs.join("\n"));
    } catch (e) {
      setOutput(String(e));
    } finally {
      console.log = originalLog;
    }
  }

  return (
    <div className="page">
      <div className="split">
        <div className="pane">
          <div className="title">Exam Session: {sessionId}</div>
          <div className="timer">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</div>
          <div className="actions" style={{ marginBottom: 16 }}>
            <button className="button button-primary" onClick={() => setStarted(true)}>Start 25-min Pomodoro</button>
            <button className="button" onClick={() => { setStarted(false); clearInterval(timerRef.current); API.post(`/session/${sessionId}/finish`).catch(()=>{}); }}>Stop</button>
          </div>
          <div style={{ marginBottom: 12 }} className="subtle">Webcam verification and monitoring</div>
          <WebcamMonitor sessionId={sessionId} userId={userId} enroll={false} />
          <div className="subtle" style={{ marginTop: 12 }}>Monitoring includes tab switches, copy/paste, face presence, gaze and multiple faces. Alerts stream to Teacher dashboard.</div>
        </div>
        <div className="pane">
          <div className="title">Editor</div>
          <textarea className="editor" value={code} onChange={(e)=>setCode(e.target.value)} />
          <div className="actions" style={{ marginTop: 12 }}>
            <button className="button button-primary" onClick={run}>Run</button>
          </div>
          <div className="title" style={{ marginTop: 16 }}>Output</div>
          <pre className="editor" style={{ minHeight: 160 }}>{output}</pre>
        </div>
      </div>
    </div>
  );
}
