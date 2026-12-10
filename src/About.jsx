import "./index.css";
import "./About.css";
import "bootstrap-icons/font/bootstrap-icons.css";

export default function About() {
    return (
        <span className="about">
        <main>
        <h2><i class="bi bi-info-square-fill"></i> About</h2>
        <h3>Alpha State</h3>
        <p>This tool is still very much a work in progress. Many deployment graphics are missing, plus a couple of niche objectives and zones. The data structure is still in flux and I'm not concerned with breaking old structures.</p>
        <p>I'm constantly adding and updating things which I know/suspect are busted, but I'm at the point where I won't find all the little screw-ups, so I would really appreciate bug reports, feedback, and general thoughts.</p>
        <h3>Player Colours</h3>
        <p>The colours and terminology around player identity are different from those previously published. This has been made necessary particularly by the campaign scenarios, but also should be better for future use.</p>
        <p>The original approach was to show Friendly (blue) and Enemy (red) markers along with neutral (yellow). With more than 2 players, this no longer works. As such, this tool refers to players by a colour: White, Black, Purple, and Green. Where blue and red are still used, this is to show that they are Friendly to all or Enemy to all, respectively.</p>
        <h2><i class="bi bi-printer-fill"></i> Printer</h2>
        <p>The goal, eventually, is for the printable pages to look as close to the existing format as is practical. Hopefully, this will help event organisers with their event packs and handouts.</p>
        <h2><i class="bi bi-pencil-fill"></i> Editor</h2>
        <p>The scenarios which are included are not editable. Either create a blank scenario or a copy and make edits to those.</p>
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
        <li><i class="bi bi-check-square"></i> Fix light mode (for sickos).</li>
        <li><i class="bi bi-check-square"></i> Fix proofing errors found by Paul.</li>
        <li><i class="bi bi-check-square"></i> Add "create new from current" button and disable editing default scenarios.</li>
        <li><i class="bi bi-check-square"></i> Fix VIM not pre-checked bug.</li>
        <li><i class="bi bi-square"></i> Fix print layout in Firefox.</li>
        <li><i class="bi bi-check-square"></i> Add 3 player deployment images.</li>
        <li><i class="bi bi-check-square"></i> Add 4 player deployment images.</li>
        <li><i class="bi bi-check-square"></i> Rebuild all non-neutral objective images.</li>
        <li><i class="bi bi-check-square"></i> Rebuild all non-neutral zone images.</li>
        <li><i class="bi bi-square"></i> Set a default scenario in the Editor.</li>
        <li><i class="bi bi-check-square"></i> Allow re-ordering of scenarios in the Printer.</li>
        <li><i class="bi bi-square"></i> Improve measurements display.</li>
        <li><i class="bi bi-square"></i> Add ability to copy the flattened battlefield preview to the clipboard.</li>
        <li><i class="bi bi-check-square"></i> Instead of discrete print-friendly images, use CSS filter: grayscale().</li>
        <li><i class="bi bi-check-square"></i> Properly restrict deployment types by player numbers.</li>
        <li><i class="bi bi-check-square"></i> Allow selecting deployment and VIM types (where not already defined) in Printer.</li>
        </ul>
        </main>
        </span>
    );
}
