/**
 * TimeTable Genie — Admin Dashboard Controller
 * Fetches live statistics, charts, notifications, and activity from /admin/api/dashboard.
 */
document.addEventListener("DOMContentLoaded", () => {
    const loadingEl = document.getElementById("dashboardLoading");
    const errorEl = document.getElementById("dashboardError");
    const errorMsgEl = document.getElementById("dashboardErrorMessage");
    const successEl = document.getElementById("dashboardSuccessBanner");
    const contentEl = document.getElementById("dashboardContent");
    const refreshBtn = document.getElementById("refreshDashboardBtn");
    const retryBtn = document.getElementById("retryDashboardBtn");

    if (!loadingEl || !contentEl) {
        return;
    }

    const chartInstances = {};

    const setState = (state, message = "") => {
        loadingEl.classList.toggle("d-none", state !== "loading");
        errorEl.classList.toggle("d-none", state !== "error");
        errorEl.classList.toggle("d-flex", state === "error");
        contentEl.classList.toggle("d-none", state !== "ready");

        if (state === "error" && errorMsgEl) {
            errorMsgEl.textContent = message || "Failed to load dashboard data.";
        }
        if (state !== "ready" && successEl) {
            successEl.classList.add("d-none");
        }
    };

    const formatStat = (value) => (typeof value === "number" ? value.toLocaleString() : "0");

    const renderStats = (stats) => {
        document.getElementById("statStudents").textContent = formatStat(stats.total_students);
        document.getElementById("statFaculty").textContent = formatStat(stats.total_faculty);
        document.getElementById("statSubjects").textContent = formatStat(stats.total_subjects);
        document.getElementById("statBatches").textContent = formatStat(stats.total_batches);
        document.getElementById("statRooms").textContent = formatStat(stats.total_rooms);
        document.getElementById("statRoomsBreakdown").textContent =
            `${formatStat(stats.classrooms_count)} classrooms · ${formatStat(stats.labs_count)} labs`;
        document.getElementById("statPendingLeaves").textContent = formatStat(stats.pending_leave_requests);
        document.getElementById("statPendingProxies").textContent = formatStat(stats.pending_proxy_assignments);

        const ttStatusEl = document.getElementById("statTimetableStatus");
        const ttMetaEl = document.getElementById("statTimetableMeta");
        const pub = stats.published_timetable || {};
        if (pub.has_published) {
            ttStatusEl.textContent = `v${pub.version_number} Published`;
            ttMetaEl.textContent = `${pub.title} (${pub.academic_year})`;
        } else {
            ttStatusEl.textContent = "Not Published";
            ttMetaEl.textContent = "No active published version";
        }
    };

    const renderChart = (key, canvasId, emptyId, config) => {
        const canvas = document.getElementById(canvasId);
        const emptyEl = document.getElementById(emptyId);
        if (!canvas || !emptyEl) return;

        if (chartInstances[key]) {
            chartInstances[key].destroy();
            delete chartInstances[key];
        }

        const hasData = config.hasData && typeof Chart !== "undefined";
        canvas.parentElement.classList.toggle("d-none", !hasData);
        emptyEl.classList.toggle("d-none", hasData);

        if (!hasData) return;

        chartInstances[key] = new Chart(canvas.getContext("2d"), config.chartConfig);
    };

    const renderCharts = (charts) => {
        const att = charts.attendance || {};
        renderChart("attendance", "attendanceChart", "attendanceChartEmpty", {
            hasData: Boolean(att.has_data),
            chartConfig: {
                type: "doughnut",
                data: {
                    labels: att.labels || [],
                    datasets: [{
                        data: att.values || [],
                        backgroundColor: ["#1769D2", "#DC3545", "#F59E0B", "#6C757D"],
                        borderWidth: 1,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "bottom" } },
                },
            },
        });

        const fac = charts.faculty_workload || {};
        renderChart("workload", "workloadChart", "workloadChartEmpty", {
            hasData: Boolean(fac.has_data),
            chartConfig: {
                type: "bar",
                data: {
                    labels: fac.labels || [],
                    datasets: [{
                        label: "Sessions",
                        data: fac.values || [],
                        backgroundColor: "#1769D2",
                        borderRadius: 6,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                },
            },
        });

        const dist = charts.timetable_distribution || {};
        renderChart("distribution", "distributionChart", "distributionChartEmpty", {
            hasData: Boolean(dist.has_data),
            chartConfig: {
                type: "bar",
                data: {
                    labels: dist.labels || [],
                    datasets: [{
                        label: "Classes",
                        data: dist.values || [],
                        backgroundColor: "#3B82F6",
                        borderRadius: 6,
                    }],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                },
            },
        });
    };

    const renderNotifications = (notifications) => {
        const listEl = document.getElementById("notificationsList");
        const emptyEl = document.getElementById("notificationsEmpty");
        const unreadEl = document.getElementById("unreadNotifCount");
        listEl.innerHTML = "";

        const items = Array.isArray(notifications) ? notifications : [];
        const unreadCount = items.filter((n) => !n.is_read).length;
        unreadEl.textContent = `${unreadCount} unread`;

        emptyEl.classList.toggle("d-none", items.length > 0);
        if (items.length === 0) return;

        items.forEach((n) => {
            const row = document.createElement("div");
            row.className = "list-group-item px-0 d-flex justify-content-between align-items-start gap-2";

            const body = document.createElement("div");
            const title = document.createElement("div");
            title.className = `small fw-semibold ${n.is_read ? "text-muted" : ""}`;
            title.textContent = n.title;

            const msg = document.createElement("div");
            msg.className = "small text-muted";
            msg.textContent = n.message;

            body.appendChild(title);
            body.appendChild(msg);
            row.appendChild(body);

            if (!n.is_read) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "btn btn-sm btn-outline-primary flex-shrink-0";
                btn.textContent = "Mark read";
                btn.addEventListener("click", () => markNotificationRead(n.id));
                row.appendChild(btn);
            }

            listEl.appendChild(row);
        });
    };

    const renderActivity = (activities) => {
        const listEl = document.getElementById("recentActivityList");
        const emptyEl = document.getElementById("recentActivityEmpty");
        listEl.innerHTML = "";

        const items = Array.isArray(activities) ? activities : [];
        emptyEl.classList.toggle("d-none", items.length > 0);
        if (items.length === 0) return;

        items.forEach((act) => {
            const row = document.createElement("div");
            row.className = "list-group-item px-0";

            const badge = document.createElement("span");
            badge.className = "badge tg-soft-badge me-2";
            badge.textContent = act.category;

            const text = document.createElement("span");
            text.className = "small";
            text.textContent = act.summary;

            row.appendChild(badge);
            row.appendChild(text);
            listEl.appendChild(row);
        });
    };

    const markNotificationRead = async (notificationId) => {
        try {
            const resp = await fetch(`/admin/api/notifications/${encodeURIComponent(notificationId)}/read`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
            });
            if (resp.ok) {
                loadDashboard(false);
            }
        } catch (err) {
            setState("error", err.message || "Failed to update notification.");
        }
    };

    const loadDashboard = async (showSuccessBanner = false) => {
        setState("loading");
        try {
            const resp = await fetch("/admin/api/dashboard", {
                headers: { Accept: "application/json" },
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                setState("error", data.error || `Request failed (${resp.status}).`);
                return;
            }

            renderStats(data.stats || {});
            renderCharts(data.charts || {});
            renderNotifications(data.notifications || []);
            renderActivity(data.recent_activity || []);
            setState("ready");

            if (showSuccessBanner && successEl) {
                successEl.classList.remove("d-none");
            }
        } catch (err) {
            setState("error", err.message || "Network error while loading dashboard.");
        }
    };

    if (refreshBtn) {
        refreshBtn.addEventListener("click", () => loadDashboard(true));
    }
    if (retryBtn) {
        retryBtn.addEventListener("click", () => loadDashboard(true));
    }

    loadDashboard(false);
});
