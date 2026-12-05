import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./App.css";
import App from "./App.jsx";
import PrintScenarios from "./PrintScenarios.jsx";

function Root() {
  const [page, setPage] = useState("editor");

  return (
    <>
      <nav className="page-nav" aria-label="Main navigation">
      <h1>Bushido Scenario Tool</h1>
        <button
          type="button"
          aria-current={page === "editor" ? "page" : undefined}
          onClick={() => setPage("editor")}
        >
          Editor
        </button>
        <button
          type="button"
          aria-current={page === "print" ? "page" : undefined}
          onClick={() => setPage("print")}
        >
          Printer
        </button>
      </nav>
      {page === "editor" ? <App /> : <PrintScenarios />}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
