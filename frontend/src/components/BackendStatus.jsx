import { useNovaGuide } from "./Nova";
import React, { useEffect, useState } from "react";

function BackendStatus() {
  const [status, setStatus] = useState("Checking");
  const [service, setService] = useState("");
  useNovaGuide(status === "Offline" ? 12 : 2);

  const checkBackend = async () => {
    setStatus("Checking");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/health"
      );

      if (!response.ok) {
        throw new Error("Backend unavailable");
      }

      const data = await response.json();

      if (data.status !== "ok") {
        throw new Error("Unhealthy backend");
      }

      setStatus("Online");
      setService(data.service);
    } catch {
      setStatus("Offline");
      setService("");
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  return (
    <div style={styles.card}>
      <h2>Backend Connection</h2>

      <p style={{
        color: status === "Online" ? "#16a34a" :
               status === "Offline" ? "#dc2626" : "#d97706"
      }}>
        ● {status}
      </p>

      <p style={{ color: "#64748b" }}>{service}</p>

      <button style={styles.button} onClick={checkBackend}>
        Refresh Status
      </button>
    </div>
  );
}

const styles = {
  card: {
    maxWidth: "400px",
    margin: "80px auto",
    padding: "30px",
    background: "white",
    borderRadius: "16px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.10)",
    fontFamily: "Arial",
    color: "#172033"
  },
  button: {
    padding: "12px 24px",
    background: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  }
};

export default BackendStatus;
