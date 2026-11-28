const templateList = document.getElementById("template-list");

const resumePaper = document.getElementById("resume-paper");

const selectedName = document.getElementById("selected-name");

const customControls = document.getElementById("custom-controls");

const showButton = document.getElementById("show-btn");

const printButton = document.getElementById("print-btn");

let selectedTemplate = "Classic";

// TEMPLATE DESIGNS

const templates = {
  Classic: {
    color: "#222222",
    font: "Times New Roman",
    size: 12,
    align: "center",
    spacing: 16,
    border: true,
  },

  Modern: {
    color: "#24538c",
    font: "Arial",
    size: 11,
    align: "left",
    spacing: 16,
    border: true,
    band: true,
  },

  Minimal: {
    color: "#333333",
    font: "Arial",
    size: 11,
    align: "left",
    spacing: 16,
    border: false,
  },

  Professional: {
    color: "#19334c",
    font: "Calibri",
    size: 12,
    align: "left",
    spacing: 16,
    border: true,
  },

  Executive: {
    color: "#151515",
    font: "Georgia",
    size: 12,
    align: "left",
    spacing: 20,
    border: true,
    band: true,
  },

  Technical: {
    color: "#285b54",
    font: "Arial",
    size: 11,
    align: "left",
    spacing: 12,
    border: true,
    order: ["summary", "skills", "projects", "experience", "education"],
  },

  Academic: {
    color: "#333333",
    font: "Times New Roman",
    size: 12,
    align: "center",
    spacing: 20,
    border: true,
    order: ["education", "summary", "experience", "projects", "skills"],
  },

  Fresher: {
    color: "#4b4278",
    font: "Calibri",
    size: 11,
    align: "left",
    spacing: 16,
    border: true,
    order: ["summary", "education", "projects", "skills", "experience"],
  },

  Compact: {
    color: "#333333",
    font: "Arial",
    size: 10,
    align: "left",
    spacing: 8,
    border: true,
  },

  Elegant: {
    color: "#80634a",
    font: "Georgia",
    size: 12,
    align: "center",
    spacing: 24,
    border: false,
  },
};

const templateLayouts = {
  Classic: {
    layout: "single",
    header: "line",
  },

  Modern: {
    layout: "left",
    header: "solid",
  },

  Minimal: {
    layout: "single",
    header: "plain",
  },

  Professional: {
    layout: "right",
    header: "line",
  },

  Executive: {
    layout: "single",
    header: "solid",
  },

  Technical: {
    layout: "left",
    header: "solid",
  },

  Academic: {
    layout: "single",
    header: "line",
  },

  Fresher: {
    layout: "single",
    header: "plain",
  },

  Compact: {
    layout: "single",
    header: "line",
  },

  Elegant: {
    layout: "single",
    header: "plain",
  },
};
function applyDesign(element, design) {
  element.style.setProperty("--resume-color", design.color);

  element.style.setProperty("--resume-font", design.font);

  element.style.setProperty("--resume-size", design.size + "pt");

  element.style.setProperty("--resume-align", design.align);

  element.style.setProperty("--resume-spacing", design.spacing + "px");

  element.style.setProperty(
    "--resume-border",
    design.border ? "1px solid " + design.color : "none",
  );

  element.dataset.band = design.band ? "yes" : "no";
}
function createTemplateCards() {
  const templateNames = [...Object.keys(templates), "Custom"];

  templateNames.forEach(function (name, index) {
    const card = document.createElement("div");

    card.className = "template-card";

    card.id = "template" + (index + 1);

    const preview = document.createElement("div");

    preview.className = "template-preview";

    const sampleResume = {
      name: "Alex Morgan",

      contact: "Email | Phone | Location",

      summary:
        "Motivated software developer with an interest in web technologies.",

      education: "B.Tech Computer Science\nUniversity Name",

      skills: "Python\nJavaScript\nSQL\nHTML & CSS",

      experience: "Software Developer Intern\nWeb application development",

      projects: "Resume Analyzer\nPersonal Finance Tracker",
    };

    const design =
      name === "Custom"
        ? getCustomDesign()
        : {
            ...templates[name],
            ...templateLayouts[name],
          };

    renderResume(preview, sampleResume, design, name);

    const heading = document.createElement("h3");

    heading.textContent = name;

    const button = document.createElement("button");

    button.textContent = name === "Custom" ? "Customize" : "Select";

    button.addEventListener("click", function () {
      selectTemplate(name);
    });

    card.appendChild(preview);
    card.appendChild(heading);
    card.appendChild(button);

    templateList.appendChild(card);
  });
}

function selectTemplate(name) {
  selectedTemplate = name;

  selectedName.textContent = name;

  customControls.hidden = name !== "Custom";

  showResume();
}

function getCustomDesign() {
  return {
    color: document.getElementById("custom-color").value,

    font: document.getElementById("custom-font").value,

    size: Number(document.getElementById("custom-size").value),

    align: document.getElementById("custom-align").value,

    spacing: Number(document.getElementById("custom-spacing").value),

    border: document.getElementById("custom-border").checked,
    layout: document.getElementById("custom-layout").value,

    header: document.getElementById("custom-header").value,
  };
}

function getValue(id) {
  return document.getElementById(id).value.trim();
}

function createResumeSection(title, content) {
  if (!content) {
    return null;
  }

  const section = document.createElement("section");

  section.className = "resume-section";

  const heading = document.createElement("h2");

  heading.textContent = title;

  const paragraph = document.createElement("p");

  paragraph.textContent = content;

  section.appendChild(heading);
  section.appendChild(paragraph);

  return section;
}
function renderResume(element, details, design, templateName) {
  applyDesign(element, design);

  element.classList.add("resume-sheet");

  element.dataset.template = templateName.toLowerCase();

  element.dataset.layout = design.layout || "single";

  element.dataset.header = design.header || "plain";

  element.replaceChildren();

  // HEADER

  const header = document.createElement("div");

  header.className = "resume-header";

  const name = document.createElement("h1");

  name.textContent = details.name;

  const contact = document.createElement("p");

  contact.textContent = details.contact;

  header.appendChild(name);
  header.appendChild(contact);

  element.appendChild(header);

  // RESUME BODY

  const body = document.createElement("div");

  body.className = "resume-columns";

  const main = document.createElement("div");

  main.className = "resume-main";

  const sidebar = document.createElement("div");

  sidebar.className = "resume-sidebar";

  // SECTION NAMES

  const sectionNames = {
    summary: "Professional Summary",

    education: "Education",

    skills: "Skills",

    experience: "Experience",

    projects: "Projects",
  };

  const order = design.order || [
    "summary",
    "education",
    "skills",
    "experience",
    "projects",
  ];

  // PLACE EACH SECTION

  order.forEach(function (key) {
    const section = createResumeSection(sectionNames[key], details[key]);

    if (!section) {
      return;
    }

    if (design.layout !== "single" && ["skills", "education"].includes(key)) {
      sidebar.appendChild(section);
    } else {
      main.appendChild(section);
    }
  });

  // DISPLAY LAYOUT

  if (design.layout === "left") {
    body.appendChild(sidebar);
    body.appendChild(main);
  } else if (design.layout === "right") {
    body.appendChild(main);
    body.appendChild(sidebar);
  } else {
    body.appendChild(main);
  }

  element.appendChild(body);
}

function showResume() {
  const design =
    selectedTemplate === "Custom"
      ? getCustomDesign()
      : {
          ...templates[selectedTemplate],
          ...templateLayouts[selectedTemplate],
        };

  const details = {
    name: getValue("fullname") || "Your Name",

    contact: [getValue("email"), getValue("phone"), getValue("address")]
      .filter(Boolean)
      .join(" | "),

    summary: getValue("summary"),

    education: getValue("education"),

    skills: getValue("skills"),

    experience: getValue("experience"),

    projects: getValue("projects"),
  };

  renderResume(resumePaper, details, design, selectedTemplate);
}
// SHOW RESUME BUTTON

showButton.addEventListener("click", showResume);

// LIVE CUSTOMIZATION

customControls.addEventListener("input", showResume);

// LIVE RESUME PREVIEW

document.getElementById("form-box").addEventListener("input", showResume);

// PRINT RESUME

printButton.addEventListener("click", function () {
  if (!getValue("fullname")) {
    alert("Please enter your name.");

    return;
  }

  showResume();

  window.print();
});

// INITIALIZE PAGE

createTemplateCards();

selectTemplate("Classic");
