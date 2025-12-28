// client/src/pages/EnrollFace.jsx
import React, { useEffect, useState } from 'react';
import WebcamMonitor from '../monitoring/WebcamMonitor';
import { useNavigate } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import API from '../services/api';

export default function EnrollFace() {
  const userId = localStorage.getItem('userId');
  const navigate = useNavigate();
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');
  const [previewSrc, setPreviewSrc] = useState('');

  useEffect(() => {
    const load = async () => {
      setPhotoStatus('Loading models...');
      const modelUrl = process.env.PUBLIC_URL + '/models';
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
        await faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl);
        await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl);
        setModelsLoaded(true);
        setPhotoStatus('Models loaded');
      } catch (e) {
        setPhotoStatus('Model load failed');
      }
    };
    load();
  }, []);

  if (!userId) {
    return (
      <div className="page">
        <div className="card">
          <div className="title">No user logged in</div>
          <div className="subtle">Please login first.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card wide-card">
        <div className="title">Enroll Face</div>
        <div className="subtle">Allow camera and place your face centered, enrollment runs when a face is detected.</div>
        <div style={{ marginTop: 12, marginBottom: 12 }}>
          <WebcamMonitor sessionId={'enroll-session'} userId={userId} enroll={true} />
        </div>
        <div className="title" style={{ marginTop: 16 }}>Or Enroll From Photo</div>
        <div className="subtle" style={{ marginBottom: 8 }}>Upload a clear, front-facing photo. We will compute your face descriptor and save it.</div>
        <div className="actions" style={{ marginBottom: 8 }}>
          <input type="file" accept="image/*" onChange={async (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async () => {
              const src = reader.result;
              setPreviewSrc(String(src));
              if (!modelsLoaded) { setPhotoStatus('Models not loaded'); return; }
              try {
                const img = new Image();
                img.src = String(src);
                await new Promise((res, rej) => { img.onload = () => res(null); img.onerror = rej; });
                const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 });
                const det = await faceapi.detectSingleFace(img, options).withFaceLandmarks().withFaceDescriptor();
                if (!det) { setPhotoStatus('No face detected'); return; }
                const descriptor = Array.from(det.descriptor);
                await API.post('/auth/face', { userId, descriptor });
                setPhotoStatus('Face enrolled from photo');
              } catch (err) {
                setPhotoStatus('Enrollment failed');
              }
            };
            reader.readAsDataURL(file);
          }} />
        </div>
        {previewSrc ? (
          <div style={{ marginTop: 8 }}>
            <img src={previewSrc} alt="preview" style={{ maxWidth: 320, border: '1px solid #444' }} />
            <div style={{ marginTop: 6 }} className="subtle">{photoStatus}</div>
          </div>
        ) : (
          <div style={{ marginTop: 6 }} className="subtle">{photoStatus}</div>
        )}
        <div className="actions">
          <button className="button" onClick={() => navigate('/')}>Back to Home</button>
        </div>
      </div>
    </div>
  );
}
