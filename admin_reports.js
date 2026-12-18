document.addEventListener("DOMContentLoaded", async () => {
    const alertEl = document.getElementById("reportsAlert");
    const resp = await fetch("/admin/api/reports");
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
        alertEl.className = "alert alert-danger";
        alertEl.textContent = data.error || "Unable to load reports.";
        return;
    }

    const drawBar = (canvasId, dataset, label) => {
        if (!dataset || !dataset.has_data || typeof Chart === "undefined") return;
        new Chart(document.getElementById(canvasId).getContext("2d"), {
            type: "bar",
            data: { labels: dataset.labels, datasets: [{ label, data: dataset.values, backgroundColor: "#1769D2" }] },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } },
        });
    };

    drawBar("repAttChart", data.attendance, "Records");
    drawBar("repRoomChart", data.room_utilization, "Sessions");
    drawBar("repFacChart", data.faculty_workload, "Sessions");

    const box = document.getElementById("repSummaryBox");
    box.innerHTML = `
        <div class="mb-2"><strong>Published Entries:</strong> ${data.conflicts.published_entries}</div>
        <div class="mb-2"><strong>Unassigned Curriculum Subjects:</strong> ${data.conflicts.unassigned_curriculum_subjects}</div>
        <div class="mb-2"><strong>Leave Summary:</strong> ${JSON.stringify(data.leave_summary)}</div>
        <div><strong>Proxy Summary:</strong> ${JSON.stringify(data.proxy_summary)}</div>
    `;
});
