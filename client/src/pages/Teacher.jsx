// client/src/pages/Teacher.jsx
import React, { useEffect, useState } from "react";
import io from "socket.io-client";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";

export default function Teacher() {
  const [alerts, setAlerts] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-teacher"); // join the teacher-room on server
    });

    socket.on("student-alert", (payload) => {
      // normalize payload and prepend to list
      const normalized = {
        ts: payload.ts ? new Date(payload.ts) : new Date(),
        type: payload.type || "UNKNOWN",
        sessionId: payload.sessionId || payload.session || "unknown",
        userId: payload.userId || "unknown",
        userName: payload.userName || payload.name || "",
        meta: payload.meta || {},
      };
      setAlerts((prev) => [normalized, ...prev].slice(0, 200)); // keep max 200 alerts
    });

    socket.on("disconnect", () => setSocketConnected(false));

    return () => socket.disconnect();
  }, []);

  function prettyType(t) {
    // map types to friendly text
    const map = {
      TAB_SWITCH: "Tab switch (left exam tab)",
      PASTE: "Paste (Ctrl+V) detected",
      COPY: "Copy (Ctrl+C) detected",
      FACE_MISSING: "Face not visible",
      FACE_PRESENT: "Face returned",
      MULTIPLE_FACES: "Multiple faces in frame",
      GAZE_AWAY: "Looking away (gaze)",
      FACE_MISMATCH: "Face mismatch (possible impersonation)",
    };
    return map[t] || t;
  }

  return (
    <div className="page">
      <div className="card wide-card">
        <div className="title">Teacher Dashboard</div>
        <div className="subtle" style={{ marginBottom: 12 }}>
          Socket status: <span style={{ color: socketConnected ? "#22c55e" : "#ef4444" }}>{socketConnected ? "Connected" : "Disconnected"}</span>
        </div>
        <div className="subtle" style={{ marginBottom: 8 }}>Recent alerts (newest first)</div>
        {alerts.length === 0 ? (
          <div className="status">No alerts yet. Students will appear here in real-time.</div>
        ) : (
          <div style={{ maxHeight: "60vh", overflow: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Session</th>
                  <th>User</th>
                  <th>Alert</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a, i) => (
                  <tr key={i}>
                    <td style={{ whiteSpace: "nowrap" }}>{a.ts.toLocaleTimeString()}</td>
                    <td>{a.sessionId}</td>
                    <td>{a.userName ? `${a.userName} (${a.userId})` : a.userId}</td>
                    <td>{prettyType(a.type)}</td>
                    <td>{Object.keys(a.meta || {}).length === 0 ? "—" : JSON.stringify(a.meta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
