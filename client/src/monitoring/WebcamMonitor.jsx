// client/src/monitoring/WebcamMonitor.jsx
import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import API from "../services/api";

/**
 * props:
 * - sessionId (required)
 * - userId (optional) - used for enrollment & verification
 * - enroll (boolean) - if true, will upload descriptor once then keep monitoring
 */
export default function WebcamMonitor({ sessionId, userId = null, enroll = false }) {
  const videoRef = useRef(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [status, setStatus] = useState("Initializing...");
  const lastFacePresent = useRef(true);
  const gazeAwayStart = useRef(null);
  const enrolledRef = useRef(false);
  const [label, setLabel] = useState("");
  const [displayName, setDisplayName] = useState(typeof window !== 'undefined' ? (localStorage.getItem('userName') || localStorage.getItem('userNameInput') || '') : '');

  useEffect(() => {
    async function fetchName() {
      if (!userId) return;
      try {
        const { data } = await API.get(`/auth/user/${userId}`);
        const nm = data?.user?.name || "";
        if (nm) {
          setDisplayName(nm);
          if (typeof window !== 'undefined') localStorage.setItem('userName', nm);
        }
      } catch (_) {
        // ignore
      }
    }
    fetchName();
  }, [userId]);

  useEffect(() => {
    let mounted = true;
    async function loadModels() {
      setStatus("Loading models...");
      const modelUrl = process.env.PUBLIC_URL + "/models";
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
        await faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl);
        await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl);
        if (!mounted) return;
        setModelsLoaded(true);
        setStatus("Models loaded");
      } catch (e) {
        console.error("Model load failed", e);
        setStatus("Model load failed");
      }
    }
    loadModels();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!modelsLoaded) return;
    let stream, intervalId;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStatus("Camera started");
        intervalId = setInterval(async () => {
          if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return;
          const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 });
          const detections = await faceapi.detectAllFaces(videoRef.current, options)
            .withFaceLandmarks()
            .withFaceDescriptors();

          // No face
          if (!detections || detections.length === 0) {
            if (lastFacePresent.current) {
              lastFacePresent.current = false;
              setStatus("Face missing");
              API.post("/monitor/event", { userId, sessionId, type: "FACE_MISSING", meta: {} }).catch(()=>{});
            }
            setLabel("");
            return;
          }

          // face present
          if (!lastFacePresent.current) {
            lastFacePresent.current = true;
            setStatus("Face present");
            API.post("/monitor/event", { userId, sessionId, type: "FACE_PRESENT", meta: {} }).catch(()=>{});
            setLabel(displayName || "");
          }

          // multiple faces
          if (detections.length > 1) {
            setStatus("Multiple faces");
            API.post("/monitor/event", { userId, sessionId, type: "MULTIPLE_FACES", meta: { count: detections.length } }).catch(()=>{});
            setLabel("");
          }

          // Enrollment: send descriptor once
          if (enroll && userId && !enrolledRef.current) {
            try {
              const descriptor = Array.from(detections[0].descriptor);
              await API.post("/auth/face", { userId, descriptor });
              enrolledRef.current = true;
              setStatus("Face enrolled");
            } catch (e) {
              console.error("Enroll failed", e);
            }
          }

          // Verification: fetch server descriptor then compare
          if (userId && !enroll) {
            try {
              const resp = await API.get(`/auth/descriptor/${userId}`).catch(()=>null);
              const serverDescriptor = resp?.data?.descriptor;
              if (serverDescriptor && serverDescriptor.length > 0) {
                const dist = faceapi.euclideanDistance(detections[0].descriptor, Float32Array.from(serverDescriptor));
                // tune threshold as needed; 0.6 is common
                if (dist > 0.6) {
                  API.post("/monitor/event", { userId, sessionId, type: "FACE_MISMATCH", meta: { dist } }).catch(()=>{});
                  setStatus(`Face mismatch (dist ${dist.toFixed(2)})`);
                  setLabel("Unknown");
                } else {
                  setStatus(`Face verified (dist ${dist.toFixed(2)})`);
                  setLabel(displayName || "");
                }
              } else {
                setStatus("No enrollment found");
                setLabel(displayName || "");
              }
            } catch (e) {
              // ignore
            }
          }

          // Gaze heuristic (approximate)
          try {
            const lm = detections[0].landmarks;
            const leftEye = lm.getLeftEye();
            const rightEye = lm.getRightEye();
            const eyeCenterX = (leftEye[0].x + rightEye[3].x) / 2;
            const box = detections[0].detection.box;
            const faceCenterX = box.x + box.width / 2;
            const offset = Math.abs(faceCenterX - eyeCenterX);
            if (offset > box.width * 0.18) {
              if (!gazeAwayStart.current) gazeAwayStart.current = Date.now();
              else if (Date.now() - gazeAwayStart.current > 10000) {
                API.post("/monitor/event", { userId, sessionId, type: "GAZE_AWAY", meta: {} }).catch(()=>{});
                setStatus("Gaze away detected");
              }
            } else {
              gazeAwayStart.current = null;
            }
          } catch (e) {
            // ignore
          }

        }, 800);
      } catch (err) {
        console.error("Camera error", err);
        setStatus("Camera permission denied or missing");
      }
    }

    startCamera();

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(t => t.stop());
      }
    };
  }, [modelsLoaded, sessionId, userId, enroll]);

  return (
    <div style={{ marginTop: 12 }}>
      <video ref={videoRef} width={320} height={240} style={{ border: "1px solid #444" }} />
      <div style={{ marginTop: 8 }}><strong>Webcam:</strong> {status}</div>
      {label ? (<div style={{ marginTop: 6 }}><strong>Name:</strong> {label}</div>) : null}
      {status === "No enrollment found" ? (
        <div className="actions" style={{ marginTop: 8 }}>
          <button className="button" onClick={async () => {
            try {
              const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 });
              const det = await faceapi.detectSingleFace(videoRef.current, options).withFaceLandmarks().withFaceDescriptor();
              if (!det) return;
              const descriptor = Array.from(det.descriptor);
              await API.post('/auth/face', { userId, descriptor });
              setStatus('Face enrolled');
            } catch (_) {}
          }}>Enroll from current frame</button>
        </div>
      ) : null}
    </div>
  );
}
