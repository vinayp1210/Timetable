/**
 * TimeTable Genie — Admin Student Management Controller
 */
document.addEventListener("DOMContentLoaded", () => {
    const tbody = document.getElementById("studentsTableBody");
    if (!tbody) return;

    const state = {
        page: 1,
        perPage: 10,
        totalPages: 1,
        batches: [],
        divisions: [],
        pendingDeleteId: null,
    };

    const searchInput = document.getElementById("searchInput");
    const filterBatch = document.getElementById("filterBatch");
    const filterDivision = document.getElementById("filterDivision");
    const filterStatus = document.getElementById("filterStatus");
    const sortSelect = document.getElementById("sortSelect");

    const loadingEl = document.getElementById("studentsLoading");
    const emptyEl = document.getElementById("studentsEmpty");
    const tableWrapper = document.getElementById("studentsTableWrapper");
    const paginationSummary = document.getElementById("paginationSummary");
    const pageIndicator = document.getElementById("pageIndicator");
    const prevPageBtn = document.getElementById("prevPageBtn");
    const nextPageBtn = document.getElementById("nextPageBtn");

    const alertEl = document.getElementById("studentAlert");
    const alertMsgEl = document.getElementById("studentAlertMessage");
    const closeAlertBtn = document.getElementById("closeStudentAlert");

    const studentModalEl = document.getElementById("studentModal");
    const studentModal = new bootstrap.Modal(studentModalEl);
    const deleteModalEl = document.getElementById("deleteConfirmModal");
    const deleteModal = new bootstrap.Modal(deleteModalEl);

    const showAlert = (type, message) => {
        alertEl.className = `alert alert-${type} alert-dismissible fade show`;
        alertMsgEl.textContent = message;
    };

    if (closeAlertBtn) {
        closeAlertBtn.addEventListener("click", () => alertEl.classList.add("d-none"));
    }

    const populateDivisionDropdown = (selectEl, batchId, placeholder) => {
        selectEl.innerHTML = `<option value="">${placeholder}</option>`;
        state.divisions
            .filter((d) => !batchId || d.batch_id === batchId)
            .forEach((d) => {
                const opt = document.createElement("option");
                opt.value = d.id;
                opt.textContent = `${d.code} — ${d.name}`;
                selectEl.appendChild(opt);
            });
    };

    const loadBatchesAndDivisions = async () => {
        try {
            const [bResp, dResp] = await Promise.all([
                fetch("/admin/api/batches"),
                fetch("/admin/api/divisions"),
            ]);
            if (bResp.ok) {
                const bData = await bResp.json();
                state.batches = bData.batches || [];
            }
            if (dResp.ok) {
                const dData = await dResp.json();
                state.divisions = dData.divisions || [];
            }

            filterBatch.innerHTML = '<option value="">All Batches</option>';
            const modalBatch = document.getElementById("batchSelectInput");
            modalBatch.innerHTML = '<option value="">Select Batch...</option>';
            state.batches.forEach((b) => {
                const label = `${b.code} — ${b.name}`;
                filterBatch.add(new Option(label, b.id));
                modalBatch.add(new Option(label, b.id));
            });

            populateDivisionDropdown(filterDivision, "", "All Divisions");
            populateDivisionDropdown(document.getElementById("divisionSelectInput"), "", "None / Unassigned");
        } catch {
            // Handled during student fetch
        }
    };

    const buildQueryParams = () => {
        const [sortBy, sortDir] = sortSelect.value.split(":");
        const params = new URLSearchParams({
            page: String(state.page),
            per_page: String(state.perPage),
            sort_by: sortBy,
            sort_dir: sortDir,
        });
        if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
        if (filterBatch.value) params.set("batch_id", filterBatch.value);
        if (filterDivision.value) params.set("division_id", filterDivision.value);
        if (filterStatus.value !== "") params.set("is_active", filterStatus.value);
        return params;
    };

    const renderStudents = (items) => {
        tbody.innerHTML = "";
        emptyEl.classList.toggle("d-none", items.length > 0);
        tableWrapper.classList.toggle("d-none", items.length === 0);

        items.forEach((s) => {
            const tr = document.createElement("tr");
            const batchLabel = s.batches ? `${s.batches.code}` : "—";
            const divLabel = s.divisions ? `Div ${s.divisions.code}` : "Unassigned";
            const yearLabel = s.enrollment_year ? `${s.enrollment_year}` : "—";
            const statusBadge = s.is_active
                ? '<span class="badge bg-success-subtle text-success-emphasis">Active</span>'
                : '<span class="badge bg-secondary-subtle text-secondary-emphasis">Inactive</span>';

            tr.innerHTML = `
                <td class="fw-semibold text-nowrap"></td>
                <td>
                    <div class="fw-medium"></div>
                    <div class="small text-muted"></div>
                </td>
                <td class="small text-muted"></td>
                <td class="small"></td>
                <td class="small"></td>
                <td>${statusBadge}</td>
                <td class="text-end text-nowrap">
                    <button type="button" class="btn btn-sm btn-outline-primary me-1 edit-btn">Edit</button>
                    <button type="button" class="btn btn-sm btn-outline-danger delete-btn">Delete</button>
                </td>
            `;

            tr.children[0].textContent = s.student_code || "";
            tr.children[1].children[0].textContent = s.full_name || "";
            tr.children[1].children[1].textContent = s.email || "";
            tr.children[2].textContent = s.phone || "—";
            tr.children[3].textContent = `${batchLabel} · ${divLabel}`;
            tr.children[4].textContent = `${yearLabel} (${s.enrollment_status || "enrolled"})`;

            tr.querySelector(".edit-btn").addEventListener("click", () => openEditModal(s));
            tr.querySelector(".delete-btn").addEventListener("click", () => openDeleteModal(s));
            tbody.appendChild(tr);
        });
    };

    const loadStudents = async () => {
        loadingEl.classList.remove("d-none");
        try {
            const params = buildQueryParams();
            const resp = await fetch(`/admin/api/students?${params.toString()}`);
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                showAlert("danger", data.error || "Failed to load students.");
                renderStudents([]);
                return;
            }
            state.totalPages = data.total_pages || 1;
            renderStudents(data.items || []);
            paginationSummary.textContent = `Showing ${(data.items || []).length} of ${data.total || 0} records`;
            pageIndicator.textContent = `Page ${data.page || 1} of ${state.totalPages}`;
            prevPageBtn.disabled = state.page <= 1;
            nextPageBtn.disabled = state.page >= state.totalPages;
        } catch (err) {
            showAlert("danger", err.message || "Network error loading students.");
        } finally {
            loadingEl.classList.add("d-none");
        }
    };

    const openAddModal = () => {
        document.getElementById("studentModalLabel").textContent = "Add Student";
        document.getElementById("studentForm").reset();
        document.getElementById("studentIdInput").value = "";
        document.getElementById("isActiveInput").checked = true;
        document.getElementById("modalFormError").classList.add("d-none");
        populateDivisionDropdown(document.getElementById("divisionSelectInput"), "", "None / Unassigned");
        studentModal.show();
    };

    const openEditModal = (s) => {
        document.getElementById("studentModalLabel").textContent = "Edit Student";
        document.getElementById("modalFormError").classList.add("d-none");
        document.getElementById("studentIdInput").value = s.id;
        document.getElementById("studentCodeInput").value = s.student_code || "";
        document.getElementById("fullNameInput").value = s.full_name || "";
        document.getElementById("emailInput").value = s.email || "";
        document.getElementById("phoneInput").value = s.phone || "";
        document.getElementById("batchSelectInput").value = s.batch_id || "";
        populateDivisionDropdown(
            document.getElementById("divisionSelectInput"),
            s.batch_id || "",
            "None / Unassigned"
        );
        document.getElementById("divisionSelectInput").value = s.division_id || "";
        document.getElementById("enrollmentYearInput").value = s.enrollment_year || "";
        document.getElementById("enrollmentDateInput").value = s.enrollment_date || "";
        document.getElementById("enrollmentStatusInput").value = s.enrollment_status || "enrolled";
        document.getElementById("isActiveInput").checked = Boolean(s.is_active);
        studentModal.show();
    };

    const openDeleteModal = (s) => {
        state.pendingDeleteId = s.id;
        document.getElementById("deleteStudentName").textContent = `${s.full_name} (${s.student_code})`;
        deleteModal.show();
    };

    document.getElementById("addStudentBtn").addEventListener("click", openAddModal);

    document.getElementById("batchSelectInput").addEventListener("change", (e) => {
        populateDivisionDropdown(
            document.getElementById("divisionSelectInput"),
            e.target.value,
            "None / Unassigned"
        );
    });

    document.getElementById("studentForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const modalErr = document.getElementById("modalFormError");
        modalErr.classList.add("d-none");

        const studentId = document.getElementById("studentIdInput").value;
        const payload = {
            student_code: document.getElementById("studentCodeInput").value.trim(),
            full_name: document.getElementById("fullNameInput").value.trim(),
            email: document.getElementById("emailInput").value.trim(),
            phone: document.getElementById("phoneInput").value.trim(),
            batch_id: document.getElementById("batchSelectInput").value,
            division_id: document.getElementById("divisionSelectInput").value,
            enrollment_year: document.getElementById("enrollmentYearInput").value,
            enrollment_date: document.getElementById("enrollmentDateInput").value,
            enrollment_status: document.getElementById("enrollmentStatusInput").value,
            is_active: document.getElementById("isActiveInput").checked,
        };

        const url = studentId ? `/admin/api/students/${encodeURIComponent(studentId)}` : "/admin/api/students";
        const method = studentId ? "PUT" : "POST";

        try {
            const resp = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                modalErr.textContent = data.error || "Validation failed.";
                modalErr.classList.remove("d-none");
                return;
            }
            studentModal.hide();
            showAlert("success", studentId ? "Student updated successfully." : "Student added successfully.");
            loadStudents();
        } catch (err) {
            modalErr.textContent = err.message || "Network error.";
            modalErr.classList.remove("d-none");
        }
    });

    document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        if (!state.pendingDeleteId) return;
        try {
            const resp = await fetch(`/admin/api/students/${encodeURIComponent(state.pendingDeleteId)}`, {
                method: "DELETE",
            });
            const data = await resp.json().catch(() => ({}));
            deleteModal.hide();
            if (!resp.ok) {
                showAlert("danger", data.error || "Failed to delete student.");
                return;
            }
            showAlert("success", "Student deleted.");
            loadStudents();
        } catch (err) {
            deleteModal.hide();
            showAlert("danger", err.message || "Network error.");
        }
    });

    document.getElementById("exportCsvBtn").addEventListener("click", () => {
        const params = buildQueryParams();
        window.location.href = `/admin/api/students/export?${params.toString()}`;
    });

    document.getElementById("importCsvForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById("csvFileInput");
        const resultBox = document.getElementById("importResultBox");
        if (!fileInput.files.length) return;

        const formData = new FormData();
        formData.append("file", fileInput.files[0]);

        try {
            const resp = await fetch("/admin/api/students/import", {
                method: "POST",
                body: formData,
            });
            const data = await resp.json().catch(() => ({}));
            resultBox.classList.remove("d-none");
            if (!resp.ok) {
                resultBox.className = "alert alert-danger small mb-0";
                resultBox.textContent = data.error || "Import failed.";
                return;
            }
            resultBox.className = "alert alert-success small mb-0";
            resultBox.textContent = `Imported ${data.created} student(s). Skipped ${data.skipped}.`;
            loadStudents();
        } catch (err) {
            resultBox.className = "alert alert-danger small mb-0";
            resultBox.textContent = err.message || "Network error.";
        }
    });

    let searchTimer = null;
    searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            state.page = 1;
            loadStudents();
        }, 250);
    });

    filterBatch.addEventListener("change", () => {
        populateDivisionDropdown(filterDivision, filterBatch.value, "All Divisions");
        state.page = 1;
        loadStudents();
    });

    [filterDivision, filterStatus, sortSelect].forEach((el) => {
        el.addEventListener("change", () => {
            state.page = 1;
            loadStudents();
        });
    });

    prevPageBtn.addEventListener("click", () => {
        if (state.page > 1) {
            state.page -= 1;
            loadStudents();
        }
    });

    nextPageBtn.addEventListener("click", () => {
        if (state.page < state.totalPages) {
            state.page += 1;
            loadStudents();
        }
    });

    loadBatchesAndDivisions().then(loadStudents);
});
