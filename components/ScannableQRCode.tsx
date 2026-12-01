"use client";

import React, { useMemo } from "react";
import { generateQrMatrix } from "@/lib/qrcode";

interface ScannableQRCodeProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  title?: string;
}

export function ScannableQRCode({
  value,
  size = 140,
  fgColor = "#0f172a",
  bgColor = "#ffffff",
  title = "Official EduSphere Verification QR"
}: ScannableQRCodeProps) {
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(value || "EDUSPHERE-CREDENTIAL-VERIFIED");
    } catch (e) {
      console.warn("QR generator fallback:", e);
      return generateQrMatrix("EDUSPHERE");
    }
  }, [value]);

  const moduleCount = matrix.length;
  // Quiet zone: 2 modules padding
  const quietZone = 2;
  const viewBoxSize = moduleCount + quietZone * 2;

  return (
    <div
      style={{
        display: "inline-block",
        background: bgColor,
        padding: "8px",
        borderRadius: "14px",
        boxShadow: "0 4px 14px rgba(0,0,0,0.12), inset 0 0 0 1px rgba(0,0,0,0.06)",
        textAlign: "center"
      }}
      title={title}
    >
      <svg
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        width={size}
        height={size}
        style={{ display: "block", shapeRendering: "crispEdges" }}
      >
        <rect width={viewBoxSize} height={viewBoxSize} fill={bgColor} />
        {matrix.map((row, r) =>
          row.map((cell, c) =>
            cell ? (
              <rect
                key={`${r}-${c}`}
                x={c + quietZone}
                y={r + quietZone}
                width={1}
                height={1}
                fill={fgColor}
              />
            ) : null
          )
        )}
      </svg>
      <div style={{ fontSize: "0.62rem", fontWeight: "700", color: "#64748b", marginTop: "4px", letterSpacing: "0.5px" }}>
        SCAN TO VERIFY
      </div>
    </div>
  );
}

