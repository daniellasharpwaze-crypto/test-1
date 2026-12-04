import Link from "next/link";

interface VerifyPageProps {
  searchParams: Promise<{
    passId?: string;
    lrn?: string;
    name?: string;
    grade?: string;
    strand?: string;
    section?: string;
    issuedAt?: string;
  }>;
}

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const params = await searchParams;
  const passId = params.passId || "";
  const lrn = params.lrn || "";
  const name = params.name || "";
  const grade = params.grade || "";
  const strand = params.strand || "";
  const section = params.section || "";
  const issuedAt = params.issuedAt || "AY 2026-2027";

  const isValid = Boolean(passId && lrn && name);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        background: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
        fontFamily: "'Outfit', system-ui, sans-serif"
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "460px",
          background: "#ffffff",
          borderRadius: "24px",
          padding: "28px 24px",
          boxShadow: "0 20px 50px rgba(15, 23, 42, 0.12)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          textAlign: "center"
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 14px",
            borderRadius: "999px",
            fontSize: "0.74rem",
            fontWeight: 800,
            letterSpacing: "0.5px",
            marginBottom: "16px",
            background: isValid ? "rgba(16, 185, 129, 0.12)" : "rgba(239, 68, 68, 0.12)",
            color: isValid ? "#059669" : "#dc2626"
          }}
        >
          {isValid ? "● CREDENTIAL VERIFIED" : "● INVALID OR MISSING PASS"}
        </div>

        <h1 style={{ fontSize: "1.4rem", fontWeight: 900, color: "#0f172a", marginBottom: "6px" }}>
          EduSphere Academy
        </h1>
        <p style={{ fontSize: "0.84rem", color: "#64748b", marginBottom: "20px" }}>
          Official Student Credential Verification
        </p>

        {isValid ? (
          <div
            style={{
              background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
              color: "#ffffff",
              borderRadius: "18px",
              padding: "20px",
              textAlign: "left",
              marginBottom: "20px"
            }}
          >
            <div style={{ fontSize: "1.15rem", fontWeight: 800, marginBottom: "4px" }}>{name}</div>
            <div style={{ fontSize: "0.8rem", color: "#60a5fa", fontWeight: 700, marginBottom: "14px" }}>
              LRN: {lrn}
            </div>
            <div style={{ display: "grid", gap: "6px", fontSize: "0.8rem", color: "#cbd5e1" }}>
              <div><strong>Pass No:</strong> {passId}</div>
              {grade && <div><strong>Level:</strong> {grade}</div>}
              {strand && <div><strong>Strand:</strong> {strand}</div>}
              {section && <div><strong>Section:</strong> {section}</div>}
              <div><strong>Issued:</strong> {issuedAt}</div>
            </div>
          </div>
        ) : (
          <div
            style={{
              background: "#f8fafc",
              borderRadius: "16px",
              padding: "18px",
              color: "#475569",
              fontSize: "0.84rem",
              marginBottom: "20px"
            }}
          >
            No valid student credential parameters were found in this QR code link.
          </div>
        )}

        <Link
          href="/"
          style={{
            display: "inline-block",
            padding: "10px 20px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: "0.84rem",
            textDecoration: "none"
          }}
        >
          Back to EduSphere
        </Link>
      </div>
    </main>
  );
}
