/**
 * TimeTable Genie — Teacher Portal Controller
 */
document.addEventListener("DOMContentLoaded", async () => {
    const DAY_NAMES = { 1: "Mon", 2: "Tue", 3: "Wed", 4: "Thu", 5: "Fri", 6: "Sat", 7: "Sun" };
    const alertEl = document.getElementById("teacherAlert");
    const showAlert = (type, msg) => {
        if (!alertEl) return;
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const resp = await fetch("/teacher/api/dashboard");
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
        showAlert("danger", data.error || "Unable to load teacher data.");
        return;
    }

    const entries = data.timetable_entries || [];
    const freePeriods = data.free_periods || [];
    const proxies = data.proxy_assignments || [];
    const leaves = data.leave_requests || [];
    const notifications = data.notifications || [];
    const attHistory = data.attendance_history || [];

    // Dashboard stats
    if (document.getElementById("tStatClasses")) {
        document.getElementById("tStatClasses").textContent = entries.length;
        document.getElementById("tStatFree").textContent = freePeriods.length;
        document.getElementById("tStatSubjects").textContent = (data.assigned_subjects || []).length;
        document.getElementById("tStatProxies").textContent = proxies.length;
    }

    // Schedule table
    const schedBody = document.getElementById("tScheduleBody");
    if (schedBody) {
        schedBody.innerHTML = "";
        entries.forEach((e) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td></td><td class="small text-nowrap"></td><td></td><td></td><td></td>`;
            tr.children[0].textContent = DAY_NAMES[e.day_of_week] || e.day_of_week;
            tr.children[1].textContent = `${e.start_time}–${e.end_time}`;
            tr.children[2].textContent = e.subjects ? `${e.subjects.code} — ${e.subjects.name}` : "—";
            tr.children[3].textContent = e.batches ? e.batches.code : "—";
            tr.children[4].textContent = e.rooms ? e.rooms.code : "—";
            schedBody.appendChild(tr);
        });
    }

    // Free periods
    const freeList = document.getElementById("tFreePeriodsList");
    if (freeList) {
        freeList.innerHTML = "";
        freePeriods.forEach((fp) => {
            const div = document.createElement("div");
            div.className = "list-group-item px-0";
            div.textContent = `${fp.day_name} · P${fp.period_number} (${fp.start_time}–${fp.end_time})`;
            freeList.appendChild(div);
        });
    }

    // Notifications
    const notifList = document.getElementById("tNotificationsList");
    if (notifList) {
        notifList.innerHTML = "";
        if (!notifications.length) {
            notifList.innerHTML = '<div class="text-muted small">No notifications.</div>';
        }
        notifications.forEach((n) => {
            const row = document.createElement("div");
            row.className = "list-group-item px-0 d-flex justify-content-between align-items-start gap-2";
            const info = document.createElement("div");
            info.innerHTML = `<div class="small fw-semibold"></div><div class="small text-muted"></div>`;
            info.children[0].textContent = n.title;
            info.children[1].textContent = n.message;
            row.appendChild(info);
            if (!n.is_read) {
                const btn = document.createElement("button");
                btn.className = "btn btn-sm btn-outline-primary";
                btn.textContent = "Read";
                btn.onclick = async () => {
                    await fetch(`/teacher/api/notifications/${n.id}/read`, { method: "POST" });
                    location.reload();
                };
                row.appendChild(btn);
            }
            notifList.appendChild(row);
        });
    }

    // Leaves & Proxies page
    const leavesBody = document.getElementById("tLeavesBody");
    if (leavesBody) {
        leavesBody.innerHTML = "";
        leaves.forEach((l) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td class="small text-nowrap"></td><td class="small"></td><td></td>`;
            tr.children[0].textContent = `${l.leave_date} to ${l.end_date}`;
            tr.children[1].textContent = l.reason;
            tr.children[2].textContent = l.status;
            leavesBody.appendChild(tr);
        });
    }

    const proxiesBody = document.getElementById("tProxiesBody");
    if (proxiesBody) {
        proxiesBody.innerHTML = "";
        proxies.forEach((p) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td></td><td></td><td></td><td class="text-end text-nowrap"></td>`;
            tr.children[0].textContent = p.assigned_date;
            tr.children[1].textContent = p.timetable_entries && p.timetable_entries.subjects ? p.timetable_entries.subjects.name : "—";
            tr.children[2].textContent = p.status;
            if (p.status === "pending") {
                const acc = document.createElement("button");
                acc.className = "btn btn-sm btn-success me-1";
                acc.textContent = "Accept";
                acc.onclick = async () => {
                    await fetch(`/teacher/api/proxies/${p.id}/respond`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: "accepted" }),
                    });
                    location.reload();
                };
                const dec = document.createElement("button");
                dec.className = "btn btn-sm btn-outline-danger";
                dec.textContent = "Decline";
                dec.onclick = async () => {
                    await fetch(`/teacher/api/proxies/${p.id}/respond`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: "declined" }),
                    });
                    location.reload();
                };
                tr.children[3].append(acc, dec);
            }
            proxiesBody.appendChild(tr);
        });
    }

    const leaveForm = document.getElementById("teacherLeaveForm");
    if (leaveForm) {
        leaveForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const res = await fetch("/teacher/api/leaves", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    leave_date: document.getElementById("leaveStart").value,
                    end_date: document.getElementById("leaveEnd").value,
                    reason: document.getElementById("leaveReason").value,
                }),
            });
            const rData = await res.json().catch(() => ({}));
            if (res.ok) {
                showAlert("success", "Leave request submitted.");
                setTimeout(() => location.reload(), 600);
            } else {
                showAlert("danger", rData.error || "Failed to submit leave.");
            }
        });
    }

    // Availability page
    const availForm = document.getElementById("availabilityForm");
    if (availForm) {
        const unavail = (data.faculty && data.faculty.availability && data.faculty.availability.unavailable) || { "1": [], "2": [], "3": [], "4": [], "5": [] };
        document.getElementById("unavailJson").value = JSON.stringify(unavail, null, 2);
        availForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            try {
                const parsed = JSON.parse(document.getElementById("unavailJson").value);
                const res = await fetch("/teacher/api/availability", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ unavailable: parsed }),
                });
                if (res.ok) showAlert("success", "Availability updated.");
                else showAlert("danger", "Failed to save availability.");
            } catch {
                showAlert("danger", "Invalid JSON format.");
            }
        });
    }

    // Attendance page
    const attEntrySelect = document.getElementById("attEntrySelect");
    const attDateInput = document.getElementById("attDateInput");
    const attRosterBody = document.getElementById("attRosterBody");
    let attSource = "manual";

    if (attEntrySelect && attDateInput) {
        attDateInput.value = new Date().toISOString().slice(0, 10);
        entries.forEach((e) => {
            const label = `${DAY_NAMES[e.day_of_week]} ${e.start_time} · ${e.subjects ? e.subjects.code : ""} (${e.batches ? e.batches.code : ""})`;
            const opt = new Option(label, e.id);
            opt.dataset.batchId = e.batch_id || (e.batches ? e.batches.id : "");
            attEntrySelect.add(opt);
        });

        const loadRoster = async () => {
            const selOpt = attEntrySelect.options[attEntrySelect.selectedIndex];
            if (!selOpt) return;
            const batchId = selOpt.dataset.batchId || "";
            const res = await fetch(`/teacher/api/attendance/session?timetable_entry_id=${attEntrySelect.value}&session_date=${attDateInput.value}&batch_id=${batchId}`);
            const rData = await res.json().catch(() => ({}));
            const existingMap = {};
            (rData.attendance || []).forEach((a) => { existingMap[a.student_id] = a; });

            attRosterBody.innerHTML = "";
            (rData.students || []).forEach((s) => {
                const prev = existingMap[s.id];
                const tr = document.createElement("tr");
                tr.dataset.studentId = s.id;
                tr.innerHTML = `
                    <td class="fw-semibold"></td>
                    <td></td>
                    <td>
                        <select class="form-select form-select-sm status-select">
                            <option value="present">Present</option>
                            <option value="absent">Absent</option>
                            <option value="late">Late</option>
                            <option value="leave">Leave</option>
                        </select>
                    </td>
                    <td><input type="text" class="form-control form-control-sm remarks-input" placeholder="Optional remarks"></td>
                `;
                tr.children[0].textContent = s.student_code;
                tr.children[1].textContent = s.full_name;
                if (prev) {
                    tr.querySelector(".status-select").value = prev.status;
                    tr.querySelector(".remarks-input").value = prev.remarks || "";
                }
                attRosterBody.appendChild(tr);
            });
        };

        document.getElementById("loadRosterBtn").addEventListener("click", loadRoster);

        document.getElementById("faceRecognizeForm").addEventListener("submit", async (e) => {
            e.preventDefault();
            const fd = new FormData();
            fd.append("file", document.getElementById("facePhotoInput").files[0]);
            const res = await fetch("/teacher/api/attendance/recognize-face", { method: "POST", body: fd });
            const rData = await res.json().catch(() => ({}));
            const summaryEl = document.getElementById("faceMatchSummary");
            if (!res.ok) {
                summaryEl.textContent = rData.error || "Face scan failed.";
                return;
            }
            const matchedIds = new Set((rData.matched || []).map((m) => m.student_id));
            attRosterBody.querySelectorAll("tr").forEach((tr) => {
                if (matchedIds.has(tr.dataset.studentId)) {
                    tr.querySelector(".status-select").value = "present";
                }
            });
            attSource = "face_recognition";
            summaryEl.textContent = `Detected ${rData.faces_detected} face(s): ${(rData.matched || []).length} matched, ${rData.unknown_faces} unknown. Please review before saving.`;
        });

        document.getElementById("saveAttendanceBtn").addEventListener("click", async () => {
            const records = [];
            attRosterBody.querySelectorAll("tr").forEach((tr) => {
                records.push({
                    student_id: tr.dataset.studentId,
                    status: tr.querySelector(".status-select").value,
                    remarks: tr.querySelector(".remarks-input").value,
                });
            });
            const res = await fetch("/teacher/api/attendance/mark", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    timetable_entry_id: attEntrySelect.value,
                    session_date: attDateInput.value,
                    records,
                    source: attSource,
                }),
            });
            const rData = await res.json().catch(() => ({}));
            if (res.ok) {
                showAlert("success", `Attendance saved (${rData.saved} new, ${rData.updated} updated).`);
            } else {
                showAlert("danger", rData.error || "Failed to save attendance.");
            }
        });

        if (entries.length) loadRoster();
    }

    // Teacher Reports history table
    const histBody = document.getElementById("tAttHistoryBody");
    if (histBody) {
        histBody.innerHTML = "";
        attHistory.forEach((h) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td></td><td></td><td class="text-capitalize"></td><td class="small"></td>`;
            tr.children[0].textContent = h.session_date;
            tr.children[1].textContent = h.students ? `${h.students.student_code} — ${h.students.full_name}` : "—";
            tr.children[2].textContent = h.status;
            tr.children[3].textContent = h.source;
            histBody.appendChild(tr);
        });
    }
});
