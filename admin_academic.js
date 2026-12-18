document.addEventListener("DOMContentLoaded", () => {
    const alertEl = document.getElementById("academicAlert");
    const showAlert = (type, msg) => {
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const loadAll = async () => {
        const [sRes, rRes, fRes, bRes, cRes] = await Promise.all([
            fetch("/admin/api/subjects"),
            fetch("/admin/api/rooms"),
            fetch("/admin/api/faculty"),
            fetch("/admin/api/batches"),
            fetch("/admin/api/batch-subjects"),
        ]);

        const subjects = sRes.ok ? (await sRes.json()).subjects || [] : [];
        const rooms = rRes.ok ? (await rRes.json()).rooms || [] : [];
        const faculty = fRes.ok ? (await fRes.json()).faculty || [] : [];
        const batches = bRes.ok ? (await bRes.json()).batches || [] : [];
        const mappings = cRes.ok ? (await cRes.json()).mappings || [] : [];

        const subjBody = document.getElementById("subjectsTableBody");
        subjBody.innerHTML = "";
        subjects.forEach((s) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td class="fw-semibold"></td><td></td><td class="small"></td><td></td><td></td><td class="text-end"><button class="btn btn-sm btn-outline-danger">Delete</button></td>`;
            tr.children[0].textContent = s.code;
            tr.children[1].textContent = s.name;
            tr.children[2].textContent = s.department;
            tr.children[3].textContent = s.weekly_hours;
            tr.children[4].textContent = s.requires_lab ? "Yes" : "No";
            tr.querySelector("button").addEventListener("click", async () => {
                await fetch(`/admin/api/subjects/${s.id}`, { method: "DELETE" });
                loadAll();
            });
            subjBody.appendChild(tr);
        });

        const roomBody = document.getElementById("roomsTableBody");
        roomBody.innerHTML = "";
        rooms.forEach((r) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td class="fw-semibold"></td><td></td><td class="text-capitalize"></td><td></td><td class="text-end"><button class="btn btn-sm btn-outline-danger">Delete</button></td>`;
            tr.children[0].textContent = r.code;
            tr.children[1].textContent = r.name;
            tr.children[2].textContent = r.room_type;
            tr.children[3].textContent = r.capacity;
            tr.querySelector("button").addEventListener("click", async () => {
                await fetch(`/admin/api/rooms/${r.id}`, { method: "DELETE" });
                loadAll();
            });
            roomBody.appendChild(tr);
        });

        const facBody = document.getElementById("facultyTableBody");
        facBody.innerHTML = "";
        faculty.forEach((f) => {
            const tr = document.createElement("tr");
            const name = (f.users && f.users.full_name) || f.employee_code;
            const quals = (f.qualifications || []).join(", ") || "—";
            tr.innerHTML = `<td class="fw-semibold"></td><td></td><td></td><td></td><td class="small text-muted"></td><td class="text-end"><button class="btn btn-sm btn-outline-primary">Edit Max Hrs</button></td>`;
            tr.children[0].textContent = f.employee_code;
            tr.children[1].textContent = name;
            tr.children[2].textContent = f.department;
            tr.children[3].textContent = f.max_hours_per_week;
            tr.children[4].textContent = quals;
            tr.querySelector("button").addEventListener("click", async () => {
                const newMax = prompt(`Max weekly hours for ${name}:`, f.max_hours_per_week);
                if (!newMax) return;
                const resp = await fetch(`/admin/api/faculty/${f.id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ max_hours_per_week: Number(newMax) }),
                });
                if (resp.ok) {
                    showAlert("success", "Faculty workload updated.");
                    loadAll();
                } else {
                    const err = await resp.json().catch(() => ({}));
                    showAlert("danger", err.error || "Update failed.");
                }
            });
            facBody.appendChild(tr);
        });

        const currBatch = document.getElementById("currBatch");
        const currSubject = document.getElementById("currSubject");
        const currFaculty = document.getElementById("currFaculty");
        currBatch.innerHTML = "";
        batches.forEach((b) => currBatch.add(new Option(`${b.code} — ${b.name}`, b.id)));
        currSubject.innerHTML = "";
        subjects.forEach((s) => currSubject.add(new Option(`${s.code} — ${s.name}`, s.id)));
        currFaculty.innerHTML = '<option value="">Auto-assign by solver</option>';
        faculty.forEach((f) => currFaculty.add(new Option((f.users && f.users.full_name) || f.employee_code, f.id)));

        const currBody = document.getElementById("curriculumTableBody");
        currBody.innerHTML = "";
        mappings.forEach((m) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td></td><td></td><td class="small"></td><td></td><td class="text-end"><button class="btn btn-sm btn-outline-danger">Remove</button></td>`;
            tr.children[0].textContent = m.batches ? m.batches.code : "—";
            tr.children[1].textContent = m.subjects ? `${m.subjects.code} (${m.subjects.name})` : "—";
            tr.children[2].textContent = m.faculty && m.faculty.users ? m.faculty.users.full_name : "Auto";
            tr.children[3].textContent = m.weekly_hours || (m.subjects ? m.subjects.weekly_hours : "—");
            tr.querySelector("button").addEventListener("click", async () => {
                await fetch(`/admin/api/batch-subjects/${m.id}`, { method: "DELETE" });
                loadAll();
            });
            currBody.appendChild(tr);
        });
    };

    document.getElementById("subjectForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const resp = await fetch("/admin/api/subjects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                code: document.getElementById("subjCode").value,
                name: document.getElementById("subjName").value,
                department: document.getElementById("subjDept").value,
                weekly_hours: Number(document.getElementById("subjHours").value),
                requires_lab: document.getElementById("subjLab").checked,
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok) {
            e.target.reset();
            showAlert("success", "Subject created.");
            loadAll();
        } else {
            showAlert("danger", data.error || "Failed to create subject.");
        }
    });

    document.getElementById("roomForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const resp = await fetch("/admin/api/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                code: document.getElementById("roomCode").value,
                name: document.getElementById("roomName").value,
                room_type: document.getElementById("roomType").value,
                capacity: Number(document.getElementById("roomCap").value),
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok) {
            e.target.reset();
            showAlert("success", "Room created.");
            loadAll();
        } else {
            showAlert("danger", data.error || "Failed to create room.");
        }
    });

    document.getElementById("curriculumForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const resp = await fetch("/admin/api/batch-subjects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                batch_id: document.getElementById("currBatch").value,
                subject_id: document.getElementById("currSubject").value,
                faculty_id: document.getElementById("currFaculty").value,
                weekly_hours: document.getElementById("currHours").value,
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok) {
            showAlert("success", "Curriculum mapping saved.");
            loadAll();
        } else {
            showAlert("danger", data.error || "Failed to save mapping.");
        }
    });

    loadAll();
});
