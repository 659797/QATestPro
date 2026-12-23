
const STORAGE_KEY = "qatestpro_data";

const defaultData = {
    projects: [
        "D-Travels",
        "E-Commerce",
        "SmartStay Hotels"
    ],

    testers: [
        "Desindu",
        "Kasun",
        "Hashini",
        "Nimali"
    ],

    tests: [
        {id:"TC-001", title:"Verify user login", project:"D-Travels", assignee:"Desindu", status:"Passed"},
        {id:"TC-002", title:"Validate booking form", project:"D-Travels", assignee:"Kasun", status:"Failed"},
        {id:"TC-003", title:"Check vehicle search", project:"D-Travels", assignee:"Desindu", status:"Passed"},
        {id:"TC-004", title:"Validate checkout process", project:"E-Commerce", assignee:"Hashini", status:"Failed"},
        {id:"TC-005", title:"Check product search", project:"E-Commerce", assignee:"Nimali", status:"Passed"},
        {id:"TC-006", title:"Verify password reset", project:"SmartStay Hotels", assignee:"Kasun", status:"Not Run"},
        {id:"TC-007", title:"Check room availability", project:"SmartStay Hotels", assignee:"Hashini", status:"Passed"},
        {id:"TC-008", title:"Verify booking cancellation", project:"SmartStay Hotels", assignee:"Desindu", status:"Passed"}
    ],

    defects: [
        {id:"BUG-101", title:"Incorrect booking total", project:"D-Travels", severity:"Critical", assignee:"Kasun", status:"Open", date:"2026-12-20"},
        {id:"BUG-102", title:"Checkout button not responding", project:"E-Commerce", severity:"Major", assignee:"Desindu", status:"In Progress", date:"2026-12-19"},
        {id:"BUG-103", title:"Room image alignment issue", project:"SmartStay Hotels", severity:"Minor", assignee:"Nimali", status:"Closed", date:"2026-12-18"},
        {id:"BUG-104", title:"Password reset accepts expired token", project:"SmartStay Hotels", severity:"Critical", assignee:"Kasun", status:"Open", date:"2026-12-16"},
        {id:"BUG-105", title:"Product filter label overlap", project:"E-Commerce", severity:"Minor", assignee:"Hashini", status:"Closed", date:"2026-12-15"}
    ]
};

let data = loadData();

let trendChart;
let severityChart;
let projectChart;

let currentModal = "";


/* LOCAL STORAGE */

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : structuredClone(defaultData);
    } catch (error) {
        return structuredClone(defaultData);
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}


/* HELPERS */

function getElement(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#39;"
    })[char]);
}

function showToast(message) {
    const toast = getElement("toast");

    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

function getProject() {
    return getElement("projectFilter").value;
}

function getTests() {
    const project = getProject();

    return data.tests.filter(test =>
        project === "all" || test.project === project
    );
}

function getDefects() {
    const project = getProject();

    return data.defects.filter(defect =>
        project === "all" || defect.project === project
    );
}

function countStatus(items, status) {
    return items.filter(item => item.status === status).length;
}

function statusBadge(status) {
    const classes = {
        "Passed":"badge-passed",
        "Failed":"badge-failed",
        "Not Run":"badge-notrun",
        "Open":"badge-open",
        "In Progress":"badge-progress",
        "Closed":"badge-closed"
    };

    return `<span class="badge ${classes[status] || ""}">${escapeHTML(status)}</span>`;
}


/* PROJECT FILTER */

function renderProjectFilter() {
    const select = getElement("projectFilter");
    const previous = select.value;

    select.innerHTML = `
        <option value="all">All Projects</option>
        ${data.projects.map(project =>
            `<option value="${escapeHTML(project)}">${escapeHTML(project)}</option>`
        ).join("")}
    `;

    select.value = data.projects.includes(previous) ? previous : "all";
}


/* MAIN DASHBOARD */

function renderDashboard() {
    const tests = getTests();
    const defects = getDefects();

    const passed = countStatus(tests, "Passed");
    const failed = countStatus(tests, "Failed");

    const open = defects.filter(d => d.status !== "Closed").length;

    getElement("totalTests").textContent = tests.length;
    getElement("passedTests").textContent = passed;
    getElement("failedTests").textContent = failed;
    getElement("openDefects").textContent = open;

    const rate = tests.length
        ? Math.round((passed / tests.length) * 100)
        : 0;

    getElement("passRate").textContent = rate + "% pass rate";

    const critical = defects.filter(d => d.severity === "Critical").length;
    const major = defects.filter(d => d.severity === "Major").length;
    const minor = defects.filter(d => d.severity === "Minor").length;

    getElement("criticalCount").textContent = critical;
    getElement("majorCount").textContent = major;
    getElement("minorCount").textContent = minor;

    renderRecentDefects(defects);
    renderProductivity(tests);
    renderCharts(defects);
}


/* RECENT DEFECTS */

function renderRecentDefects(defects) {
    const sorted = [...defects].sort((a, b) =>
        b.date.localeCompare(a.date)
    ).slice(0, 5);

    getElement("recentDefects").innerHTML = sorted.map(d => `
        <tr>
            <td>${escapeHTML(d.id)}</td>
            <td>${escapeHTML(d.title)}</td>
            <td>${escapeHTML(d.project)}</td>
            <td class="severity-${d.severity.toLowerCase()}">${escapeHTML(d.severity)}</td>
            <td>${statusBadge(d.status)}</td>
        </tr>
    `).join("") || `<tr><td colspan="5">No defects recorded.</td></tr>`;
}


/* TESTER PRODUCTIVITY */

function renderProductivity(tests) {
    const productivity = data.testers.map(name => {
        const assigned = tests.filter(t => t.assignee === name);
        const passed = assigned.filter(t => t.status === "Passed").length;

        return {
            name,
            total: assigned.length,
            passed
        };
    }).filter(t => t.total > 0);

    const max = Math.max(1, ...productivity.map(t => t.total));

    getElement("productivity").innerHTML = productivity.map(t => `
        <div class="productivity-row">
            <div style="width:75%">
                <strong>${escapeHTML(t.name)}</strong>
                <div style="color:#8791a3;font-size:9px;margin-top:4px">
                    ${t.passed} passed / ${t.total} assigned
                </div>

                <div class="progress">
                    <div style="width:${t.total / max * 100}%"></div>
                </div>
            </div>

            <strong>${t.total}</strong>
        </div>
    `).join("") || "No tester activity.";
}


/* CHARTS */

function renderCharts(defects) {
    if (typeof Chart === "undefined") return;

    const range = Number(getElement("trendRange").value || 30);

    const labels = [];
    const reported = [];
    const resolved = [];

    for (let i = range - 1; i >= 0; i--) {
        const date = new Date();

        date.setDate(date.getDate() - i);

        const key = date.toISOString().slice(0, 10);

        labels.push(date.toLocaleDateString("en", {
            month:"short",
            day:"numeric"
        }));

        reported.push(defects.filter(d => d.date === key).length);

        resolved.push(defects.filter(d =>
            d.date === key && d.status === "Closed"
        ).length);
    }

    if (trendChart) trendChart.destroy();

    trendChart = new Chart(getElement("trendChart"), {
        type:"line",

        data:{
            labels,

            datasets:[
                {
                    label:"Reported",
                    data:reported,
                    borderColor:"#7158e2",
                    backgroundColor:"#7158e2",
                    tension:0.4
                },
                {
                    label:"Resolved",
                    data:resolved,
                    borderColor:"#20a779",
                    backgroundColor:"#20a779",
                    tension:0.4
                }
            ]
        },

        options:{
            responsive:true,
            maintainAspectRatio:false,
            plugins:{
                legend:{
                    position:"bottom"
                }
            },
            scales:{
                y:{
                    beginAtZero:true,
                    ticks:{precision:0}
                }
            }
        }
    });


    const severity = [
        defects.filter(d => d.severity === "Critical").length,
        defects.filter(d => d.severity === "Major").length,
        defects.filter(d => d.severity === "Minor").length
    ];

    if (severityChart) severityChart.destroy();

    severityChart = new Chart(getElement("severityChart"), {
        type:"doughnut",

        data:{
            labels:["Critical","Major","Minor"],

            datasets:[{
                data:severity,
                backgroundColor:["#e45b68","#e99a45","#7158e2"],
                borderWidth:0
            }]
        },

        options:{
            responsive:true,
            maintainAspectRatio:false,
            cutout:"70%",
            plugins:{
                legend:{
                    position:"bottom"
                }
            }
        }
    });
}


/* TEST CASE MANAGEMENT */

function renderTests() {
    const search = getElement("testSearch").value.toLowerCase();

    const status = getElement("testStatusFilter").value;

    const tests = getTests().filter(test =>
        (status === "all" || test.status === status) &&
        [test.id,test.title,test.project,test.assignee]
            .join(" ").toLowerCase().includes(search)
    );

    getElement("testTable").innerHTML = tests.map(test => `
        <tr>
            <td>${escapeHTML(test.id)}</td>
            <td>${escapeHTML(test.title)}</td>
            <td>${escapeHTML(test.project)}</td>
            <td>${escapeHTML(test.assignee)}</td>
            <td>${statusBadge(test.status)}</td>
            <td>
                <button class="action-btn"
                    onclick="cycleTest('${escapeHTML(test.id)}')">
                    Update
                </button>
            </td>
        </tr>
    `).join("") || `<tr><td colspan="6">No test cases found.</td></tr>`;
}


/* CHANGE TEST STATUS */

function cycleTest(id) {
    const test = data.tests.find(t => t.id === id);

    if (!test) return;

    const statuses = ["Not Run","Passed","Failed"];

    const current = statuses.indexOf(test.status);

    test.status = statuses[(current + 1) % statuses.length];

    saveData();
    refresh();

    showToast("Test status updated.");
}


/* DEFECT MANAGEMENT */

function renderDefects() {
    const search = getElement("defectSearch").value.toLowerCase();

    const severity = getElement("severityFilter").value;

    const status = getElement("defectStatusFilter").value;

    const defects = getDefects().filter(defect =>
        (severity === "all" || defect.severity === severity) &&
        (status === "all" || defect.status === status) &&
        [defect.id,defect.title,defect.project,defect.assignee]
            .join(" ").toLowerCase().includes(search)
    );

    getElement("defectTable").innerHTML = defects.map(d => `
        <tr>
            <td>${escapeHTML(d.id)}</td>
            <td>${escapeHTML(d.title)}</td>
            <td>${escapeHTML(d.project)}</td>
            <td class="severity-${d.severity.toLowerCase()}">${escapeHTML(d.severity)}</td>
            <td>${escapeHTML(d.assignee)}</td>
            <td>${statusBadge(d.status)}</td>
            <td>
                <button class="action-btn"
                    onclick="cycleDefect('${escapeHTML(d.id)}')">
                    Update
                </button>
            </td>
        </tr>
    `).join("") || `<tr><td colspan="7">No defects found.</td></tr>`;
}


/* CHANGE DEFECT STATUS */

function cycleDefect(id) {
    const defect = data.defects.find(d => d.id === id);

    if (!defect) return;

    const statuses = ["Open","In Progress","Closed"];

    const current = statuses.indexOf(defect.status);

    defect.status = statuses[(current + 1) % statuses.length];

    saveData();
    refresh();

    showToast("Defect status updated.");
}


/* MODAL */

function openModal(title, type) {
    currentModal = type;

    getElement("modalTitle").textContent = title;

    const projects = data.projects.map(p =>
        `<option value="${escapeHTML(p)}">${escapeHTML(p)}</option>`
    ).join("");

    const testers = data.testers.map(t =>
        `<option value="${escapeHTML(t)}">${escapeHTML(t)}</option>`
    ).join("");

    if (type === "test") {
        getElement("formFields").innerHTML = `
            <div class="form-field">
                <label>TEST CASE TITLE</label>
                <input name="title" required placeholder="Enter test case">
            </div>

            <div class="form-field">
                <label>PROJECT</label>
                <select name="project">${projects}</select>
            </div>

            <div class="form-field">
                <label>ASSIGNED TO</label>
                <select name="assignee">${testers}</select>
            </div>

            <div class="form-field">
                <label>STATUS</label>
                <select name="status">
                    <option>Not Run</option>
                    <option>Passed</option>
                    <option>Failed</option>
                </select>
            </div>
        `;
    }

    if (type === "defect") {
        getElement("formFields").innerHTML = `
            <div class="form-field">
                <label>DEFECT TITLE</label>
                <input name="title" required placeholder="Enter defect title">
            </div>

            <div class="form-field">
                <label>DESCRIPTION</label>
                <textarea name="description" placeholder="Describe the issue"></textarea>
            </div>

            <div class="form-field">
                <label>PROJECT</label>
                <select name="project">${projects}</select>
            </div>

            <div class="form-field">
                <label>ASSIGNED TO</label>
                <select name="assignee">${testers}</select>
            </div>

            <div class="form-field">
                <label>SEVERITY</label>
                <select name="severity">
                    <option>Critical</option>
                    <option selected>Major</option>
                    <option>Minor</option>
                </select>
            </div>

            <div class="form-field">
                <label>STATUS</label>
                <select name="status">
                    <option>Open</option>
                    <option>In Progress</option>
                    <option>Closed</option>
                </select>
            </div>
        `;
    }

    getElement("modal").classList.add("show");
}

function openTestModal() {
    openModal("Add Test Case", "test");
}

function openDefectModal() {
    openModal("Log New Defect", "defect");
}

function closeModal() {
    getElement("modal").classList.remove("show");
    getElement("itemForm").reset();
    currentModal = "";
}


/* SAVE NEW ITEMS */

getElement("itemForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const form = Object.fromEntries(
        new FormData(this).entries()
    );

    if (currentModal === "test") {
        const next = Math.max(
            0,
            ...data.tests.map(t => Number(t.id.split("-")[1]) || 0)
        ) + 1;

        data.tests.unshift({
            id:"TC-" + String(next).padStart(3,"0"),
            ...form
        });
    }

    if (currentModal === "defect") {
        const next = Math.max(
            100,
            ...data.defects.map(d => Number(d.id.split("-")[1]) || 0)
        ) + 1;

        data.defects.unshift({
            id:"BUG-" + next,
            ...form,
            date:new Date().toISOString().slice(0,10)
        });
    }

    saveData();
    closeModal();
    refresh();

    showToast("New record added successfully.");
});


/* PROJECT REPORTS */

function renderReports() {
    const projects = data.projects;

    const rows = projects.map(project => {
        const tests = data.tests.filter(t => t.project === project);

        const defects = data.defects.filter(d => d.project === project);

        const passed = countStatus(tests,"Passed");

        const failed = countStatus(tests,"Failed");

        const rate = tests.length
            ? Math.round(passed / tests.length * 100)
            : 0;

        const open = defects.filter(d => d.status !== "Closed").length;

        return {project,tests,passed,failed,rate,open};
    });

    getElement("reportTable").innerHTML = rows.map(r => `
        <tr>
            <td>${escapeHTML(r.project)}</td>
            <td>${r.tests.length}</td>
            <td>${r.passed}</td>
            <td>${r.failed}</td>
            <td>${r.rate}%</td>
            <td>${r.open}</td>
        </tr>
    `).join("");

    if (typeof Chart === "undefined") return;

    if (projectChart) projectChart.destroy();

    projectChart = new Chart(getElement("projectChart"), {
        type:"bar",

        data:{
            labels:rows.map(r => r.project),

            datasets:[
                {
                    label:"Passed",
                    data:rows.map(r => r.passed),
                    backgroundColor:"#20a779"
                },
                {
                    label:"Failed",
                    data:rows.map(r => r.failed),
                    backgroundColor:"#e45b68"
                }
            ]
        },

        options:{
            responsive:true,
            maintainAspectRatio:false,
            scales:{
                y:{
                    beginAtZero:true,
                    ticks:{precision:0}
                }
            }
        }
    });
}


/* CSV EXPORT */

function exportReport() {
    const rows = [
        ["Project","Total Tests","Passed","Failed","Pass Rate","Open Defects"]
    ];

    data.projects.forEach(project => {
        const tests = data.tests.filter(t => t.project === project);

        const defects = data.defects.filter(d => d.project === project);

        const passed = countStatus(tests,"Passed");

        rows.push([
            project,
            tests.length,
            passed,
            countStatus(tests,"Failed"),
            tests.length ? Math.round(passed / tests.length * 100) + "%" : "0%",
            defects.filter(d => d.status !== "Closed").length
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value).replace(/"/g,'""') + '"'
        ).join(",")
    ).join("\n");

    downloadFile("QATestPro_Report.csv",csv,"text/csv");

    showToast("QA report exported.");
}


/* DOWNLOAD FILE */

function downloadFile(filename, content, type) {
    const blob = new Blob([content], {type});

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    link.click();

    URL.revokeObjectURL(url);
}


/* BACKUP */

function exportBackup() {
    downloadFile(
        "QATestPro_Backup.json",
        JSON.stringify(data,null,2),
        "application/json"
    );

    showToast("Backup downloaded.");
}


/* NAVIGATION */

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    getElement(page).classList.add("active");

    document.querySelector(`[data-page="${page}"]`)
        .classList.add("active");

    const names = {
        overview:"Overview",
        tests:"Test Cases",
        defects:"Defect Tracking",
        reports:"QA Reports"
    };

    getElement("currentPage").textContent = names[page];

    if (page === "reports") {
        renderReports();
    }
}


/* REFRESH */

function refresh() {
    renderProjectFilter();
    renderDashboard();
    renderTests();
    renderDefects();
    renderReports();
}


/* EVENT LISTENERS */

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        showPage(link.dataset.page);
    });
});

getElement("projectFilter").addEventListener("change", refresh);

getElement("trendRange").addEventListener("change", renderDashboard);

getElement("testSearch").addEventListener("input", renderTests);

getElement("testStatusFilter").addEventListener("change", renderTests);

getElement("defectSearch").addEventListener("input", renderDefects);

getElement("severityFilter").addEventListener("change", renderDefects);

getElement("defectStatusFilter").addEventListener("change", renderDefects);

getElement("exportBtn").addEventListener("click", exportBackup);


/* INITIALIZE */

refresh();
