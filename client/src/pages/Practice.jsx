import React, { useState } from "react";

export default function Practice() {
  const [code, setCode] = useState("function solve() {\n  return 'Hello';\n}\nconsole.log(solve());");
  const [output, setOutput] = useState("");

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
          <div className="title">Problem</div>
          <div className="subtle">Write code in the editor. Click Run to see output.</div>
          <div style={{ marginTop: 12 }} className="subtle">Example: implement a function and log results using console.log.</div>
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
