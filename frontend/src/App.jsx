import { useEffect, useState } from "react";
import API from "./services/api";

function App() {
  const [message, setMessage] = useState("Connecting to backend...");

  useEffect(() => {
    API.get("/")
      .then((response) => {
        setMessage(response.data);
      })
      .catch((error) => {
        console.error("Backend connection failed:", error);
        setMessage("Backend connection failed!");
      });
  }, []);

  return (
    <div style={{ textAlign: "center", marginTop: "100px" }}>
      <h1>StudyPilot AI</h1>
      <h2>{message}</h2>
    </div>
  );
}

export default App;