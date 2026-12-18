document.addEventListener("DOMContentLoaded", () => {
    const DAY_NAMES = { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun" };
    const alertEl = document.getElementById("ttAlert");
    const versionSelect = document.getElementById("versionSelect");
    const viewBySelect = document.getElementById("viewBySelect");
    const tbody = document.getElementById("ttEntriesBody");
    const undoBtn = document.getElementById("undoBtn");
    const approveBtn = document.getElementById("approveBtn");
    const publishBtn = document.getElementById("publishBtn");
    const moveModal = new bootstrap.Modal(document.getElementById("moveModal"));

    const showAlert = (type, msg) => {
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const loadVersions = async (selectId = null) => {
        const resp = await fetch("/admin/api/timetable/versions");
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Unable to load versions.");
            return;
        }
        const versions = data.versions || [];
        versionSelect.innerHTML = "";
        versions.forEach((v) => {
            versionSelect.add(new Option(`v${v.version_number} — ${v.title} [${v.status}]`, v.id));
        });
        if (selectId) versionSelect.value = selectId;
        if (versionSelect.value) loadTimetable(versionSelect.value);
    };

    const loadTimetable = async (versionId) => {
        const viewBy = viewBySelect.value;
        const resp = await fetch(`/admin/api/timetable/${encodeURIComponent(versionId)}?view_by=${encodeURIComponent(viewBy)}`);
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Failed to load timetable.");
            return;
        }
        undoBtn.disabled = !data.can_undo;
        approveBtn.disabled = false;
        publishBtn.disabled = false;

        tbody.innerHTML = "";
        (data.entries || []).forEach((e) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="fw-medium"></td>
                <td class="small text-nowrap"></td>
                <td></td>
                <td></td>
                <td class="small"></td>
                <td></td>
                <td><button class="btn btn-sm lock-btn"></button></td>
                <td class="text-end"><button class="btn btn-sm btn-outline-primary move-btn">Move</button></td>
            `;
            tr.children[0].textContent = DAY_NAMES[e.day_of_week] || e.day_of_week;
            tr.children[1].textContent = `P${e.period_number || "?"} (${e.start_time}–${e.end_time})`;
            tr.children[2].textContent = e.batches ? e.batches.code : "—";
            tr.children[3].textContent = e.subjects ? `${e.subjects.code} — ${e.subjects.name}` : "—";
            tr.children[4].textContent = e.faculty && e.faculty.users ? e.faculty.users.full_name : "—";
            tr.children[5].textContent = e.rooms ? e.rooms.code : "—";

            const lockBtn = tr.querySelector(".lock-btn");
            lockBtn.className = `btn btn-sm ${e.is_locked ? "btn-warning" : "btn-outline-secondary"} lock-btn`;
            lockBtn.textContent = e.is_locked ? "Locked" : "Unlocked";
            lockBtn.addEventListener("click", async () => {
                await fetch(`/admin/api/timetable/entries/${e.id}/lock`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ is_locked: !e.is_locked }),
                });
                loadTimetable(versionSelect.value);
            });

            tr.querySelector(".move-btn").addEventListener("click", () => {
                document.getElementById("moveEntryId").value = e.id;
                document.getElementById("moveDay").value = e.day_of_week;
                document.getElementById("movePeriod").value = e.period_number || 1;
                moveModal.show();
            });
            tbody.appendChild(tr);
        });
    };

    document.getElementById("generateForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        showAlert("info", "Running Google OR-Tools CP-SAT solver...");
        const resp = await fetch("/admin/api/timetable/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: document.getElementById("ttTitle").value,
                academic_year: document.getElementById("ttYear").value,
                semester_type: document.getElementById("ttSemester").value,
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Timetable generation failed.");
            return;
        }
        const msg = `Generated (${data.solver_status}): ${data.scheduled_count} periods scheduled. Unscheduled: ${(data.unscheduled || []).length}.`;
        showAlert(data.unscheduled && data.unscheduled.length ? "warning" : "success", msg);
        loadVersions(data.version && data.version.id);
    });

    document.getElementById("moveForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const entryId = document.getElementById("moveEntryId").value;
        const resp = await fetch(`/admin/api/timetable/entries/${entryId}/move`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                day_of_week: Number(document.getElementById("moveDay").value),
                period_number: Number(document.getElementById("movePeriod").value),
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Constraint violation.");
            moveModal.hide();
            return;
        }
        moveModal.hide();
        showAlert("success", "Period moved successfully.");
        loadTimetable(versionSelect.value);
    });

    undoBtn.addEventListener("click", async () => {
        const resp = await fetch(`/admin/api/timetable/${versionSelect.value}/undo`, { method: "POST" });
        if (resp.ok) {
            showAlert("success", "Reverted last change.");
            loadTimetable(versionSelect.value);
        }
    });

    approveBtn.addEventListener("click", async () => {
        const resp = await fetch(`/admin/api/timetable/${versionSelect.value}/publish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "approve" }),
        });
        if (resp.ok) showAlert("success", "Timetable version approved.");
    });

    publishBtn.addEventListener("click", async () => {
        const resp = await fetch(`/admin/api/timetable/${versionSelect.value}/publish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "publish" }),
        });
        if (resp.ok) {
            showAlert("success", "Timetable published!");
            loadVersions(versionSelect.value);
        }
    });

    versionSelect.addEventListener("change", () => loadTimetable(versionSelect.value));
    viewBySelect.addEventListener("change", () => versionSelect.value && loadTimetable(versionSelect.value));
    loadVersions();
});
