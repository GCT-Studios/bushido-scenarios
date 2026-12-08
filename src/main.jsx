import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./Editor.css";
import Editor from "./Editor.jsx";
import Printer from "./Printer.jsx";
import About from "./About";

function Root() {
  const [page, setPage] = useState("printer");

  return (
    <>
      <nav className="page-nav" aria-label="Main navigation">
        <h1>Bushido Scenario Tool</h1><span className="version">alpha</span>
        <div className="nav-buttons">
          <button
          type="button"
          aria-current={page === "printer" ? "page" : undefined}
          onClick={() => setPage("printer")}
          >
          Printer
          </button>
          <button
            type="button"
            aria-current={page === "editor" ? "page" : undefined}
            onClick={() => setPage("editor")}
          >
            Editor
            </button>
            <button
            type="button"
            aria-current={page === "about" ? "page" : undefined}
            onClick={() => setPage("about")}
            >
            About
            </button>
        </div>
      </nav>
      {page === "printer" ? (
        <Printer />
      ) : page === "editor" ? (
        <Editor />
      ) : (
        <About />
      )}
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
