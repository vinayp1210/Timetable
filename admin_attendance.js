document.addEventListener("DOMContentLoaded", async () => {
    const alertEl = document.getElementById("attAdminAlert");
    const selectEl = document.getElementById("enrollStudentId");
    const showAlert = (type, msg) => {
        alertEl.className = `alert alert-${type}`;
        alertEl.textContent = msg;
    };

    const resp = await fetch("/admin/api/students?per_page=100");
    if (resp.ok) {
        const data = await resp.json();
        (data.items || []).forEach((s) => selectEl.add(new Option(`${s.student_code} — ${s.full_name}`, s.id)));
    }

    document.getElementById("enrollFaceForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append("student_id", selectEl.value);
        fd.append("consent_given", document.getElementById("enrollConsent").checked ? "true" : "false");
        fd.append("file", document.getElementById("enrollFaceFile").files[0]);

        const res = await fetch("/admin/api/attendance/enroll-face", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
            showAlert("success", "Student face profile enrolled securely.");
            e.target.reset();
        } else {
            showAlert("danger", data.error || "Enrollment failed.");
        }
    });
});
