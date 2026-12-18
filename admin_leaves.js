document.addEventListener("DOMContentLoaded", () => {
    const alertEl = document.getElementById("leavesAlert");
    const showAlert = (type, msg) => {
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const loadLeaves = async () => {
        const resp = await fetch("/admin/api/leaves");
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Failed to load leaves.");
            return;
        }
        const leavesBody = document.getElementById("leavesTableBody");
        leavesBody.innerHTML = "";
        (data.leaves || []).forEach((lr) => {
            const tr = document.createElement("tr");
            const facName = (lr.faculty && lr.faculty.users && lr.faculty.users.full_name) || "Faculty";
            tr.innerHTML = `<td class="fw-medium"></td><td class="small text-nowrap"></td><td class="small"></td><td></td><td class="text-end text-nowrap"></td>`;
            tr.children[0].textContent = facName;
            tr.children[1].textContent = `${lr.leave_date} to ${lr.end_date}`;
            tr.children[2].textContent = lr.reason;
            tr.children[3].textContent = lr.status;

            const actions = tr.children[4];
            if (lr.status === "pending") {
                const appBtn = document.createElement("button");
                appBtn.className = "btn btn-sm btn-success me-1";
                appBtn.textContent = "Approve";
                appBtn.onclick = () => reviewLeave(lr.id, "approved");
                const rejBtn = document.createElement("button");
                rejBtn.className = "btn btn-sm btn-outline-danger";
                rejBtn.textContent = "Reject";
                rejBtn.onclick = () => reviewLeave(lr.id, "rejected");
                actions.append(appBtn, rejBtn);
            } else if (lr.status === "approved") {
                const affBtn = document.createElement("button");
                affBtn.className = "btn btn-sm btn-outline-primary";
                affBtn.textContent = "Assign Proxies";
                affBtn.onclick = () => loadAffected(lr.id);
                actions.appendChild(affBtn);
            }
            leavesBody.appendChild(tr);
        });

        const proxiesBody = document.getElementById("proxiesTableBody");
        proxiesBody.innerHTML = "";
        (data.proxies || []).forEach((p) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td></td><td></td><td></td><td></td><td></td>`;
            tr.children[0].textContent = p.assigned_date;
            tr.children[1].textContent = p.timetable_entries && p.timetable_entries.subjects ? p.timetable_entries.subjects.name : "—";
            tr.children[2].textContent = p.original_faculty && p.original_faculty.users ? p.original_faculty.users.full_name : "—";
            tr.children[3].textContent = p.proxy_faculty && p.proxy_faculty.users ? p.proxy_faculty.users.full_name : "—";
            tr.children[4].textContent = p.status;
            proxiesBody.appendChild(tr);
        });
    };

    const reviewLeave = async (leaveId, status) => {
        const resp = await fetch(`/admin/api/leaves/${leaveId}/review`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
        });
        if (resp.ok) {
            showAlert("success", `Leave ${status}.`);
            loadLeaves();
        }
    };

    const loadAffected = async (leaveId) => {
        const box = document.getElementById("affectedClassesBox");
        box.textContent = "Checking published timetable for affected classes...";
        const resp = await fetch(`/admin/api/leaves/${leaveId}/affected`);
        const data = await resp.json().catch(() => ({}));
        const classes = data.affected_classes || [];
        if (!classes.length) {
            box.textContent = "No published classes affected during this leave window.";
            return;
        }
        box.innerHTML = "";
        for (const cls of classes) {
            const recResp = await fetch(`/admin/api/proxies/recommend?timetable_entry_id=${cls.id}&assigned_date=${cls.affected_date}`);
            const recs = recResp.ok ? (await recResp.json()).recommendations || [] : [];

            const card = document.createElement("div");
            card.className = "border rounded p-2 mb-2";
            const title = document.createElement("div");
            title.className = "fw-semibold small mb-1";
            title.textContent = `${cls.affected_date} · ${cls.subjects ? cls.subjects.code : ""} (${cls.start_time})`;
            card.appendChild(title);

            if (!recs.length) {
                const none = document.createElement("div");
                none.className = "text-danger small";
                none.textContent = "No conflict-free proxy teachers available.";
                card.appendChild(none);
            } else {
                const sel = document.createElement("select");
                sel.className = "form-select form-select-sm mb-2";
                recs.forEach((r) => {
                    sel.add(new Option(`${r.full_name} (${r.is_qualified ? "Qualified" : "General"} · Load ${r.current_load}/${r.max_hours_per_week})`, r.faculty_id));
                });
                const btn = document.createElement("button");
                btn.className = "btn btn-sm btn-primary tg-btn-primary";
                btn.textContent = "Approve & Assign Proxy";
                btn.onclick = async () => {
                    const aResp = await fetch("/admin/api/proxies", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            leave_request_id: leaveId,
                            timetable_entry_id: cls.id,
                            proxy_faculty_id: sel.value,
                            assigned_date: cls.affected_date,
                        }),
                    });
                    const aData = await aResp.json().catch(() => ({}));
                    if (aResp.ok) {
                        showAlert("success", "Proxy assigned and teachers notified.");
                        loadLeaves();
                    } else {
                        showAlert("danger", aData.error || "Failed to assign proxy.");
                    }
                };
                card.append(sel, btn);
            }
            box.appendChild(card);
        }
    };

    loadLeaves();
});
