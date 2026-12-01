import { ImageResponse } from "next/og";
import { APP_NAME, APP_NAME_LATIN } from "@/lib/brand";

export const alt = `${APP_NAME} - certification practice, mock exams, review and analytics`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background:
          "linear-gradient(135deg, #eff6ff 0%, #ffffff 50%, #dbeafe 100%)",
        color: "#0f172a",
        display: "flex",
        height: "100%",
        justifyContent: "center",
        padding: "72px",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          maxWidth: "1040px",
          width: "100%",
        }}
      >
        <div
          style={{
            color: "#1d4ed8",
            display: "flex",
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 4,
          }}
        >
          {`${APP_NAME_LATIN.toUpperCase()} · IT CERTIFICATION LEARNING`}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 64,
            fontWeight: 800,
            marginTop: 30,
          }}
        >
          IT certification learning,
        </div>
        <div
          style={{
            color: "#1d4ed8",
            display: "flex",
            fontSize: 72,
            fontWeight: 900,
            marginTop: 8,
          }}
        >
          made more effective.
        </div>
        <div
          style={{
            color: "#475569",
            display: "flex",
            fontSize: 30,
            marginTop: 36,
          }}
        >
          Practice · Mock exams · Review · Learning analytics
        </div>
        <div
          style={{
            color: "#64748b",
            display: "flex",
            fontSize: 20,
            marginTop: 34,
          }}
        >
          Independent learning service · Not affiliated with any certification
          vendor
        </div>
      </div>
    </div>,
    size,
  );
}
