"use client";

import React, { useRef, useState } from "react";

interface PhotoUploadProps {
  photo: string;
  onPhotoChange: (base64Photo: string) => void;
  studentName?: string;
}

export function PhotoUpload({ photo, onPhotoChange, studentName = "" }: PhotoUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Compress & convert file to light Base64 data URL
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const MAX_SIZE = 240;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.85);
        onPhotoChange(compressedDataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Live Camera capture
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } }
      });
      setCameraStream(stream);
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 100);
    } catch (err) {
      alert("Camera access was not granted or is not available on this device.");
      console.warn("Camera error:", err);
    }
  };

  const takeSnapshot = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Draw center-cropped square
      const v = videoRef.current;
      const minDim = Math.min(v.videoWidth || 240, v.videoHeight || 240);
      const sx = ((v.videoWidth || 240) - minDim) / 2;
      const sy = ((v.videoHeight || 240) - minDim) / 2;
      ctx.drawImage(v, sx, sy, minDim, minDim, 0, 0, 240, 240);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      onPhotoChange(dataUrl);
    }
    stopCamera();
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
    }
    setCameraStream(null);
    setCameraActive(false);
  };

  const clearPhoto = () => {
    onPhotoChange("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const initials = studentName
    ? studentName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(n => n[0].toUpperCase())
        .join("")
    : "ID";

  return (
    <div
      style={{
        background: "var(--neu-surface)",
        borderRadius: "16px",
        boxShadow: "var(--neu-shadow-small)",
        padding: "14px 16px",
        marginBottom: "16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        flexWrap: "wrap",
        border: "1px solid var(--border-subtle)"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
        {/* Photo Preview / Avatar */}
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: photo ? "transparent" : "linear-gradient(135deg, #3b82f6, #1d4ed8)",
            boxShadow: "0 4px 12px rgba(59,130,246,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            border: "2px solid #ffffff",
            flexShrink: 0,
            position: "relative"
          }}
        >
          {photo ? (
            <img
              src={photo}
              alt="Student ID Photo"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ color: "white", fontWeight: "800", fontSize: "1.2rem", letterSpacing: "1px" }}>
              {initials}
            </span>
          )}
        </div>

        <div>
          <div style={{ fontSize: "0.86rem", fontWeight: "800", color: "var(--text-title)", display: "flex", alignItems: "center", gap: "6px" }}>
            <span>Digital ID Portrait</span>
            <span style={{ fontSize: "0.66rem", fontWeight: "700", color: photo ? "#10b981" : "#3b82f6", background: photo ? "rgba(16,185,129,0.12)" : "rgba(59,130,246,0.12)", padding: "1px 7px", borderRadius: "10px" }}>
              {photo ? "Photo Attached" : "Optional Badge Photo"}
            </span>
          </div>
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
            Shown on your official admission badge & verified gate pass
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          style={{
            background: "var(--neu-surface)",
            border: "none",
            borderRadius: "12px",
            boxShadow: "var(--neu-shadow-small)",
            padding: "8px 14px",
            fontSize: "0.76rem",
            fontWeight: "700",
            color: "var(--text-title)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "5px"
          }}
        >
          📁 {photo ? "Change Photo" : "Upload File"}
        </button>

        <button
          type="button"
          onClick={startCamera}
          style={{
            background: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
            border: "none",
            borderRadius: "12px",
            boxShadow: "0 3px 8px rgba(59,130,246,0.3)",
            padding: "8px 14px",
            fontSize: "0.76rem",
            fontWeight: "700",
            color: "white",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "5px"
          }}
        >
          📷 Take Selfie
        </button>

        {photo && (
          <button
            type="button"
            onClick={clearPhoto}
            style={{
              background: "rgba(239, 68, 68, 0.1)",
              border: "none",
              borderRadius: "12px",
              padding: "8px 12px",
              fontSize: "0.76rem",
              fontWeight: "700",
              color: "#ef4444",
              cursor: "pointer"
            }}
          >
            Remove
          </button>
        )}
      </div>

      {/* Camera Live Modal */}
      {cameraActive && (
        <div
          onClick={stopCamera}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "rgba(15,23,42,0.75)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px"
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: "var(--neu-surface)",
              borderRadius: "22px",
              padding: "20px",
              maxWidth: "380px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 20px 40px rgba(0,0,0,0.35)",
              border: "1px solid var(--border-subtle)"
            }}
          >
            <div style={{ fontWeight: "800", fontSize: "1rem", color: "var(--text-title)", marginBottom: "12px" }}>
              Capture Student ID Photo
            </div>

            <div
              style={{
                width: "240px",
                height: "240px",
                borderRadius: "50%",
                overflow: "hidden",
                margin: "0 auto 16px",
                border: "3px solid #3b82f6",
                boxShadow: "0 0 16px rgba(59,130,246,0.35)",
                background: "#0f172a"
              }}
            >
              <video
                ref={videoRef}
                playsInline
                muted
                style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={stopCamera}
                style={{
                  background: "var(--neu-surface)",
                  border: "none",
                  borderRadius: "14px",
                  boxShadow: "var(--neu-shadow-small)",
                  padding: "9px 18px",
                  fontSize: "0.82rem",
                  fontWeight: "700",
                  color: "var(--text-muted)",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={takeSnapshot}
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  border: "none",
                  borderRadius: "14px",
                  boxShadow: "0 4px 12px rgba(16,185,129,0.35)",
                  padding: "9px 20px",
                  fontSize: "0.82rem",
                  fontWeight: "800",
                  color: "white",
                  cursor: "pointer"
                }}
              >
                📸 Snap Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

