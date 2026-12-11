import "./index.css";
import "./About.css";
import "bootstrap-icons/font/bootstrap-icons.css";

export default function About() {
    return (
        <span className="about">
            <main>
                <h2><i class="bi bi-info-square-fill"></i> About</h2>
                <p>Welcome to JwarMaps, a tool for the <a href="https://gctstudios.com">Bushido miniatures game</a>.<br/>It is designed to aid in both designing new homebrew scenarios, and printing lists of scenarios for events or general reference.</p>
                <h3>Beta State</h3>
                <p>This tool is a work in progress, but is largely feature-complete. The data structure is final, though new scenarios/requested features may force changes. Once out of beta state, backwards-compatibility will be maintained.</p>
                <p>Bug reports, feedback, requests, and general thoughts are gratefully received.</p>
                <h3>Player Colours</h3>
                <p>The colours and terminology around player identity are different from those previously published. This has been made necessary particularly by the campaign scenarios, but also should be better for future use.</p>
                <p>The original approach was to show Friendly (<span className="highlight hl-blue">blue</span>) and Enemy (<span className="highlight hl-red">red</span>) markers along with neutral (<span className="highlight hl-yellow">yellow</span>). With more than 2 players, this no longer works. As such, this tool refers to players by a colour: <span className="highlight hl-white">White</span>, <span className="highlight hl-black">Black</span>, <span className="highlight hl-purple">Purple</span>, and <span className="highlight hl-green">Green</span>. Where blue and red are still used, this is to show that they are Friendly to all or Enemy to all, respectively.</p>
                <h2><i class="bi bi-printer-fill"></i> Printer</h2>
                <p>The goal, eventually, is for the printable pages to look as close to the existing format as is practical. Hopefully, this will help event organisers with their event packs and handouts.</p>
                <p>Currently, printing in Firefox is not supported. Most other browsers should work fine.</p>
                <h2><i class="bi bi-pencil-fill"></i> Editor</h2>
                <p>The scenarios which are included are not editable. Create a blank scenario and build it from scratch, or make a copy of an included scenario.</p>
                <p>Your custom scenarios will be saved in your browser's local storage. This is fairly reliable for short-term storage, but please download backups if they are important to you.</p>
                <p>Downloaded scenarios are in the human-readable YAML format. These can be shared with other players who can then upload them to their own libraries.</p>
                <p>The Library buttons allow you to:
                    <ul>
                        <li><i className="bi bi-plus-square" aria-hidden="true"></i> Create a blank scenario.</li>
                        <li><i className="bi bi-copy" aria-hidden="true"></i> Create a copy of the current scenario.</li>
                        <li><i class="bi bi-cloud-arrow-up" aria-hidden="true"></i> Upload a scenario.</li>
                        <li><i class="bi bi-cloud-arrow-down" aria-hidden="true"></i> Download the current scenario.</li>
                        <li><i className="bi bi-trash" aria-hidden="true"></i> Delete a custom scenario.</li>
                        <li><i className="bi bi-exclamation-octagon" aria-hidden="true"></i> Delete all custom scenarios.</li>
                    </ul>
                </p>
                <h2><i class="bi bi-list-check"></i> To Do</h2>
                <ul>
                    <li><i class="bi bi-square"></i> <strong>Fix:</strong> Fix printing in Firefox.</li>
                    <li><i class="bi bi-square"></i> <strong>Improve:</strong> Improve measurements display.</li>
                    <li><i class="bi bi-square"></i> <strong>Feature:</strong> Display a random scenario when opening the Editor.</li>
                    <li><i class="bi bi-square"></i> <strong>Feature:</strong> Add ability to copy the flattened battlefield preview to the clipboard.</li>
                    <li><i class="bi bi-square"></i> <strong>Feature:</strong> Export all selected scenarios as a single SVG file for designing sicko mats.</li>
                </ul><ul>
                    <li><i class="bi bi-check-square"></i> Fix light mode (for sickos).</li>
                    <li><i class="bi bi-check-square"></i> Fix proofing errors found by Paul.</li>
                    <li><i class="bi bi-check-square"></i> Add "create new from current" button and disable editing default scenarios.</li>
                    <li><i class="bi bi-check-square"></i> Fix VIM not pre-checked bug.</li>
                    <li><i class="bi bi-check-square"></i> Add 3 player deployment images.</li>
                    <li><i class="bi bi-check-square"></i> Add 4 player deployment images.</li>
                    <li><i class="bi bi-check-square"></i> Rebuild all non-neutral objective images.</li>
                    <li><i class="bi bi-check-square"></i> Rebuild all non-neutral zone images.</li>
                    <li><i class="bi bi-check-square"></i> Allow re-ordering of scenarios in the Printer.</li>
                    <li><i class="bi bi-check-square"></i> Instead of discrete print-friendly images, use CSS filter: grayscale().</li>
                    <li><i class="bi bi-check-square"></i> Properly restrict deployment types by player numbers.</li>
                    <li><i class="bi bi-check-square"></i> Allow selecting deployment and VIM types (where not already defined) in Printer.</li>
                </ul>
                <p><small>This app was built by MCMBen with assistance from GitHub CoPilot.</small></p>
            </main>
        </span>
    );
}
