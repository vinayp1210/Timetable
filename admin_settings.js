document.addEventListener("DOMContentLoaded", () => {
    const alertEl = document.getElementById("settingsAlert");
    const tbody = document.getElementById("timeSlotsBody");
    const showAlert = (type, msg) => {
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const renderSlots = (slots) => {
        tbody.innerHTML = "";
        (slots || []).forEach((s) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td>P${s.period_number}</td><td>${s.label}</td><td>${s.start_time}</td><td>${s.end_time}</td><td>${s.is_break ? "Break" : "Teaching"}</td>`;
            tbody.appendChild(tr);
        });
    };

    const loadSettings = async () => {
        const resp = await fetch("/admin/api/settings");
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            showAlert("danger", data.error || "Unable to load settings.");
            return;
        }
        if (data.settings) {
            document.getElementById("setYear").value = data.settings.academic_year || "2026-2027";
            document.getElementById("setSemester").value = data.settings.semester_type || "odd";
            document.getElementById("setStart").value = (data.settings.start_time || "09:00").slice(0, 5);
            document.getElementById("setEnd").value = (data.settings.end_time || "16:00").slice(0, 5);
            document.getElementById("setPeriodMin").value = data.settings.period_duration_minutes || 60;
            document.getElementById("setBreakAfter").value = data.settings.break_after_period || 3;
            document.getElementById("setBreakMin").value = data.settings.break_duration_minutes || 30;
            document.getElementById("setMaxConsec").value = data.settings.max_consecutive_periods || 3;
        }
        renderSlots(data.time_slots);
    };

    document.getElementById("settingsForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const resp = await fetch("/admin/api/settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                academic_year: document.getElementById("setYear").value,
                semester_type: document.getElementById("setSemester").value,
                start_time: document.getElementById("setStart").value,
                end_time: document.getElementById("setEnd").value,
                period_duration_minutes: Number(document.getElementById("setPeriodMin").value),
                break_after_period: Number(document.getElementById("setBreakAfter").value),
                break_duration_minutes: Number(document.getElementById("setBreakMin").value),
                max_consecutive_periods: Number(document.getElementById("setMaxConsec").value),
            }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok) {
            showAlert("success", "Settings saved and timetable periods generated.");
            renderSlots(data.time_slots);
        } else {
            showAlert("danger", data.error || "Failed to save settings.");
        }
    });

    loadSettings();
});
