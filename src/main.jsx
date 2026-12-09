import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./Editor.css";
import Editor from "./Editor.jsx";
import Printer from "./Printer.jsx";
import About from "./About";
import "bootstrap-icons/font/bootstrap-icons.css";

function Root() {
  const [page, setPage] = useState("printer");

  return (
    <>
      <nav className="page-nav" aria-label="Main navigation">
        <h1>JwarMaps</h1><span className="version">alpha</span>
        <div className="nav-buttons">
          <button
            type="button"
            aria-current={page === "printer" ? "page" : undefined}
            title="Printer"
            onClick={() => setPage("printer")}
          >
          <i class="bi bi-printer-fill"></i>
          </button>
          <button
            type="button"
            aria-current={page === "editor" ? "page" : undefined}
            title="Editor"
            onClick={() => setPage("editor")}
          >
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button
            type="button"
            aria-current={page === "about" ? "page" : undefined}
            title="About"
            onClick={() => setPage("about")}
            >
            <i class="bi bi-info-square-fill"></i>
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
