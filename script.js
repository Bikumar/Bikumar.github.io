// Tailwind CSS theme configuration
tailwind.config = {
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
            colors: {
                brand: {
                    50: '#eef2ff',
                    100: '#e0e7ff',
                    500: '#6366f1',
                    600: '#4f46e5',
                    700: '#4338ca',
                    900: '#312e81',
                }
            }
        }
    }
}

// =========================================================================
// 1. STATE MANAGEMENT & LOCALSTORAGE KEYS
// =========================================================================
const STORAGE_KEYS = {
    STUDENTS: 'attendease_students_v1',
    ATTENDANCE: 'attendease_records_v1' // Format: { "YYYY-MM-DD": { "studentId": "Present" | "Absent" | "Late" } }
};

let students = [];
let attendanceRecords = {};

// Helper: Get YYYY-MM-DD string for today or offset days
function getDateString(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

const TODAY_STR = getDateString(0);

// =========================================================================
// 2. SAMPLE DATA GENERATOR
// =========================================================================
function generateSampleData() {
    const sampleStudents = [
        { id: 'stu-1', name: 'Aarav Sharma', roll: 'CS-2026-001', dept: 'Computer Science', email: 'aarav.sharma@edu.org' },
        { id: 'stu-2', name: 'Priya Patel', roll: 'CS-2026-002', dept: 'Computer Science', email: 'priya.patel@edu.org' },
        { id: 'stu-3', name: 'Rohan Verma', roll: 'EC-2026-014', dept: 'Electronics & Comm.', email: 'rohan.verma@edu.org' },
        { id: 'stu-4', name: 'Ananya Nair', roll: 'DS-2026-008', dept: 'Data Science', email: 'ananya.nair@edu.org' },
        { id: 'stu-5', name: 'Kabir Singh', roll: 'ME-2026-021', dept: 'Mechanical Eng.', email: 'kabir.singh@edu.org' },
        { id: 'stu-6', name: 'Meera Krishnan', roll: 'DS-2026-012', dept: 'Data Science', email: 'meera.k@edu.org' },
        { id: 'stu-7', name: 'Vikramaditya Rao', roll: 'BA-2026-005', dept: 'Business Admin.', email: 'vikram.rao@edu.org' },
        { id: 'stu-8', name: 'Sneha Gupta', roll: 'EC-2026-019', dept: 'Electronics & Comm.', email: 'sneha.gupta@edu.org' },
        { id: 'stu-9', name: 'Arjun Das', roll: 'CS-2026-015', dept: 'Computer Science', email: 'arjun.das@edu.org' },
        { id: 'stu-10', name: 'Divya Menon', roll: 'BA-2026-011', dept: 'Business Admin.', email: 'divya.menon@edu.org' }
    ];

    // Generate 8 historical days + today so percentages vary realistically (Good, Warning, Low)
    const sampleAttendance = {};
    const patterns = {
        'stu-1': ['Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present'], // 100%
        'stu-2': ['Present', 'Present', 'Late', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present'],    // ~89%
        'stu-3': ['Present', 'Absent', 'Present', 'Absent', 'Present', 'Present', 'Absent', 'Present', 'Absent'],    // ~56% (Low)
        'stu-4': ['Present', 'Present', 'Present', 'Late', 'Present', 'Present', 'Present', 'Absent', 'Present'],    // ~89%
        'stu-5': ['Absent', 'Present', 'Absent', 'Present', 'Late', 'Absent', 'Present', 'Present', 'Absent'],       // ~56% (Low)
        'stu-6': ['Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Late', 'Present', 'Present'],   // 100%
        'stu-7': ['Present', 'Absent', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Absent', 'Present'],   // ~67% (Warning)
        'stu-8': ['Present', 'Present', 'Absent', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Late'],     // ~78% (Good)
        'stu-9': ['Absent', 'Absent', 'Present', 'Absent', 'Present', 'Absent', 'Present', 'Absent', 'Present'],     // ~44% (Low)
        'stu-10': ['Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Absent', 'Present', 'Present']  // ~78% (Good)
    };

    for (let dayOffset = -8; dayOffset <= 0; dayOffset++) {
        const dateKey = getDateString(dayOffset);
        sampleAttendance[dateKey] = {};
        const idx = dayOffset + 8;
        sampleStudents.forEach(s => {
            sampleAttendance[dateKey][s.id] = patterns[s.id][idx];
        });
    }

    students = sampleStudents;
    attendanceRecords = sampleAttendance;
    saveData();
}

function loadData() {
    try {
        const rawStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
        const rawAttendance = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
        if (rawStudents && rawAttendance) {
            students = JSON.parse(rawStudents);
            attendanceRecords = JSON.parse(rawAttendance);
        } else {
            generateSampleData();
        }
    } catch (err) {
        console.error('Failed to read LocalStorage:', err);
        generateSampleData();
    }
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
        localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords));
    } catch (err) {
        showToast('Storage quota exceeded. Unable to save changes.', 'error');
    }
}

// =========================================================================
// 3. ATTENDANCE CALCULATION ENGINE
// =========================================================================
// Note: Both "Present" and "Late" count as attended sessions.
function getStudentStats(studentId) {
    let totalClasses = 0;
    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;

    Object.keys(attendanceRecords).forEach(dateKey => {
        const dayRecord = attendanceRecords[dateKey];
        if (dayRecord && dayRecord[studentId]) {
            totalClasses++;
            const status = dayRecord[studentId];
            if (status === 'Present') presentCount++;
            else if (status === 'Late') lateCount++;
            else if (status === 'Absent') absentCount++;
        }
    });

    const attended = presentCount + lateCount;
    const percentage = totalClasses === 0 ? 0 : Math.round((attended / totalClasses) * 100);

    let standing = 'GOOD';
    if (totalClasses === 0) standing = 'NO_DATA';
    else if (percentage < 60) standing = 'LOW';
    else if (percentage < 75) standing = 'WARNING';

    return {
        totalClasses,
        presentCount,
        lateCount,
        absentCount,
        attended,
        percentage,
        standing
    };
}

function getStandingBadgeHTML(percentage, totalClasses) {
    if (totalClasses === 0) {
        return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">No Records</span>`;
    }
    if (percentage >= 75) {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">Good (&ge;75%)</span>`;
    }
    if (percentage >= 60) {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">Warning</span>`;
    }
    return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/60">Low (&lt;60%)</span>`;
}

// =========================================================================
// 4. UI RENDERING FUNCTIONS
// =========================================================================
function refreshAllUI() {
    populateDepartmentDropdowns();
    renderDashboard();
    renderMarkAttendanceTable();
    renderAnalyticsTable();
    renderDirectoryTable();
    lucide.createIcons();
}

function populateDepartmentDropdowns() {
    const depts = [...new Set(students.map(s => s.dept))].sort();
    const selects = [
        document.getElementById('mark-dept-filter'),
        document.getElementById('analytics-dept-filter')
    ];

    selects.forEach(sel => {
        if (!sel) return;
        const currentVal = sel.value;
        sel.innerHTML = `<option value="ALL">All Departments</option>`;
        depts.forEach(d => {
            const opt = document.createElement('option');
            opt.value = d;
            opt.textContent = d;
            sel.appendChild(opt);
        });
        if (depts.includes(currentVal)) sel.value = currentVal;
    });
}

// --- DASHBOARD RENDER ---
function renderDashboard() {
    const totalStudents = students.length;
    const todayRecord = attendanceRecords[TODAY_STR] || {};

    let presentToday = 0;
    let lateToday = 0;
    let absentToday = 0;
    let unmarkedToday = 0;

    students.forEach(s => {
        const st = todayRecord[s.id];
        if (st === 'Present') presentToday++;
        else if (st === 'Late') lateToday++;
        else if (st === 'Absent') absentToday++;
        else unmarkedToday++;
    });

    // Overall average across all students with records
    let sumPercentages = 0;
    let studentsWithRecords = 0;
    let goodCount = 0;
    let warnCount = 0;
    let lowCount = 0;
    const lowAttendanceList = [];

    students.forEach(s => {
        const stats = getStudentStats(s.id);
        if (stats.totalClasses > 0) {
            sumPercentages += stats.percentage;
            studentsWithRecords++;
        }
        if (stats.standing === 'GOOD' || stats.standing === 'NO_DATA') goodCount++;
        else if (stats.standing === 'WARNING') warnCount++;
        else if (stats.standing === 'LOW') lowCount++;

        if (stats.totalClasses > 0 && stats.percentage < 75) {
            lowAttendanceList.push({ student: s, stats });
        }
    });

    const overallAvg = studentsWithRecords === 0 ? 0 : Math.round(sumPercentages / studentsWithRecords);

    // Update Stat Cards
    document.getElementById('stat-total-students').textContent = totalStudents;
    document.getElementById('stat-present-today').textContent = presentToday + lateToday;
    document.getElementById('stat-late-today').textContent = `${lateToday} Late`;
    document.getElementById('stat-absent-today').textContent = absentToday;
    document.getElementById('stat-unmarked-today').textContent = `${unmarkedToday} unmarked`;
    document.getElementById('stat-avg-attendance').textContent = `${overallAvg}%`;
    document.getElementById('stat-avg-bar').style.width = `${overallAvg}%`;

    const avgBadge = document.getElementById('stat-avg-badge');
    if (overallAvg >= 75) {
        avgBadge.textContent = 'Healthy';
        avgBadge.className = 'text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700';
    } else if (overallAvg >= 60) {
        avgBadge.textContent = 'Moderate';
        avgBadge.className = 'text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700';
    } else {
        avgBadge.textContent = 'Needs Attention';
        avgBadge.className = 'text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700';
    }

    // Standing Counts
    document.getElementById('standing-good-count').textContent = goodCount;
    document.getElementById('standing-warn-count').textContent = warnCount;
    document.getElementById('standing-low-count').textContent = lowCount;

    // Department Breakdown Bars
    const deptContainer = document.getElementById('dept-chart-container');
    const deptMap = {};
    students.forEach(s => {
        if (!deptMap[s.dept]) deptMap[s.dept] = { count: 0, pctSum: 0, activeCount: 0 };
        deptMap[s.dept].count++;
        const st = getStudentStats(s.id);
        if (st.totalClasses > 0) {
            deptMap[s.dept].pctSum += st.percentage;
            deptMap[s.dept].activeCount++;
        }
    });

    const deptKeys = Object.keys(deptMap).sort();
    if (deptKeys.length === 0) {
        deptContainer.innerHTML = `<p class="text-sm text-slate-400 py-6 text-center">No department data available.</p>`;
    } else {
        deptContainer.innerHTML = deptKeys.map(dept => {
            const info = deptMap[dept];
            const avg = info.activeCount === 0 ? 0 : Math.round(info.pctSum / info.activeCount);
            const barColor = avg >= 75 ? 'bg-emerald-500' : avg >= 60 ? 'bg-amber-500' : 'bg-rose-500';
            return `
                <div>
                    <div class="flex items-center justify-between text-xs mb-1.5">
                        <span class="font-semibold text-slate-700">${dept} <span class="font-normal text-slate-400">(${info.count} students)</span></span>
                        <span class="font-bold text-slate-900">${avg}%</span>
                    </div>
                    <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div class="${barColor} h-full rounded-full transition-all duration-500" style="width: ${avg}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Low Attendance Alerts Table
    const alertsTbody = document.getElementById('dashboard-alerts-tbody');
    lowAttendanceList.sort((a, b) => a.stats.percentage - b.stats.percentage);

    if (lowAttendanceList.length === 0) {
        alertsTbody.innerHTML = `
            <tr>
                <td colspan="6" class="py-8 text-center text-sm text-slate-500">
                    All students currently meet or exceed the 75% attendance requirement!
                </td>
            </tr>
        `;
    } else {
        alertsTbody.innerHTML = lowAttendanceList.map(({ student, stats }) => `
            <tr class="hover:bg-slate-50/80 transition-colors">
                <td class="py-3 px-4 font-medium text-slate-900">${student.name}</td>
                <td class="py-3 px-4 text-xs font-mono text-slate-500">${student.roll}</td>
                <td class="py-3 px-4 text-xs text-slate-600">${student.dept}</td>
                <td class="py-3 px-4 text-xs text-slate-600">${stats.attended} / ${stats.totalClasses}</td>
                <td class="py-3 px-4 font-bold text-slate-900">${stats.percentage}%</td>
                <td class="py-3 px-4">${getStandingBadgeHTML(stats.percentage, stats.totalClasses)}</td>
            </tr>
        `).join('');
    }
}

// --- MARK ATTENDANCE RENDER ---
function renderMarkAttendanceTable() {
    const dateInput = document.getElementById('attendance-date');
    const selectedDate = dateInput.value || TODAY_STR;
    const deptFilter = document.getElementById('mark-dept-filter').value;
    const searchQuery = document.getElementById('mark-search-input').value.trim().toLowerCase();

    const dayRecords = attendanceRecords[selectedDate] || {};

    const filtered = students.filter(s => {
        const matchesDept = deptFilter === 'ALL' || s.dept === deptFilter;
        const matchesSearch = s.name.toLowerCase().includes(searchQuery) || s.roll.toLowerCase().includes(searchQuery);
        return matchesDept && matchesSearch;
    });

    // Counters for visible list
    let pCount = 0, lCount = 0, aCount = 0;
    filtered.forEach(s => {
        const status = dayRecords[s.id];
        if (status === 'Present') pCount++;
        else if (status === 'Late') lCount++;
        else if (status === 'Absent') aCount++;
    });

    document.getElementById('mark-showing-count').textContent = filtered.length;
    document.getElementById('mark-present-count').textContent = pCount;
    document.getElementById('mark-late-count').textContent = lCount;
    document.getElementById('mark-absent-count').textContent = aCount;

    const tbody = document.getElementById('mark-attendance-tbody');
    const emptyState = document.getElementById('mark-empty-state');

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    tbody.innerHTML = filtered.map(s => {
        const currentStatus = dayRecords[s.id] || '';
        const stats = getStudentStats(s.id);

        const btnBase = 'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border cursor-pointer';
        const presentActive = currentStatus === 'Present'
            ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200';
        const lateActive = currentStatus === 'Late'
            ? 'bg-amber-500 text-white border-amber-500 shadow-2xs'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200';
        const absentActive = currentStatus === 'Absent'
            ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200';

        return `
            <tr class="hover:bg-slate-50/70 transition-colors">
                <td class="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600">${s.roll}</td>
                <td class="py-3.5 px-5">
                    <div class="font-semibold text-slate-900">${s.name}</div>
                    <div class="text-xs text-slate-400">${s.email}</div>
                </td>
                <td class="py-3.5 px-5">
                    <span class="inline-flex px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700">${s.dept}</span>
                </td>
                <td class="py-3.5 px-5">
                    <div class="flex items-center gap-2">
                        <span class="font-bold text-xs ${stats.percentage >= 75 ? 'text-emerald-600' : stats.percentage >= 60 ? 'text-amber-600' : 'text-rose-600'}">${stats.percentage}%</span>
                        <span class="text-[11px] text-slate-400">(${stats.attended}/${stats.totalClasses})</span>
                    </div>
                </td>
                <td class="py-3.5 px-5 text-right">
                    <div class="inline-flex items-center gap-1.5" role="group">
                        <button onclick="setStudentAttendance('${s.id}', 'Present')" class="${btnBase} ${presentActive}">Present</button>
                        <button onclick="setStudentAttendance('${s.id}', 'Late')" class="${btnBase} ${lateActive}">Late</button>
                        <button onclick="setStudentAttendance('${s.id}', 'Absent')" class="${btnBase} ${absentActive}">Absent</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// --- ANALYTICS RENDER ---
function renderAnalyticsTable() {
    const search = document.getElementById('analytics-search').value.trim().toLowerCase();
    const deptFilter = document.getElementById('analytics-dept-filter').value;
    const statusFilter = document.getElementById('analytics-status-filter').value;

    const rows = students.map(s => ({ student: s, stats: getStudentStats(s.id) }))
        .filter(({ student, stats }) => {
            const matchesSearch = student.name.toLowerCase().includes(search) || student.roll.toLowerCase().includes(search);
            const matchesDept = deptFilter === 'ALL' || student.dept === deptFilter;
            const matchesStatus = statusFilter === 'ALL' || stats.standing === statusFilter;
            return matchesSearch && matchesDept && matchesStatus;
        });

    const tbody = document.getElementById('analytics-tbody');
    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-10 text-center text-sm text-slate-500">No analytics records match your filters.</td></tr>`;
        return;
    }

    tbody.innerHTML = rows.map(({ student, stats }) => {
        const barColor = stats.percentage >= 75 ? 'bg-emerald-500' : stats.percentage >= 60 ? 'bg-amber-500' : 'bg-rose-500';
        return `
            <tr class="hover:bg-slate-50/80 transition-colors">
                <td class="py-3.5 px-5 font-semibold text-slate-900">${student.name}</td>
                <td class="py-3.5 px-5 font-mono text-xs text-slate-500">${student.roll}</td>
                <td class="py-3.5 px-5 text-xs text-slate-600">${student.dept}</td>
                <td class="py-3.5 px-5 text-center font-medium text-slate-700">${stats.totalClasses}</td>
                <td class="py-3.5 px-5 text-center font-semibold text-emerald-600">${stats.presentCount}</td>
                <td class="py-3.5 px-5 text-center font-semibold text-amber-600">${stats.lateCount}</td>
                <td class="py-3.5 px-5 text-center font-semibold text-rose-600">${stats.absentCount}</td>
                <td class="py-3.5 px-5">
                    <div class="flex items-center gap-2.5">
                        <span class="font-bold text-slate-900 w-9">${stats.percentage}%</span>
                        <div class="w-20 h-2 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                            <div class="${barColor} h-full rounded-full" style="width: ${stats.percentage}%"></div>
                        </div>
                    </div>
                </td>
                <td class="py-3.5 px-5">${getStandingBadgeHTML(stats.percentage, stats.totalClasses)}</td>
            </tr>
        `;
    }).join('');
}

// --- STUDENT DIRECTORY RENDER ---
function renderDirectoryTable() {
    const search = document.getElementById('directory-search').value.trim().toLowerCase();
    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(search) ||
        s.roll.toLowerCase().includes(search) ||
        s.dept.toLowerCase().includes(search)
    );

    document.getElementById('directory-total-count').textContent = students.length;
    const tbody = document.getElementById('directory-tbody');

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-10 text-center text-sm text-slate-500">No students found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(s => `
        <tr class="hover:bg-slate-50/80 transition-colors">
            <td class="py-3.5 px-5">
                <div class="font-semibold text-slate-900">${s.name}</div>
                <div class="text-xs text-slate-400">${s.email}</div>
            </td>
            <td class="py-3.5 px-5 font-mono text-xs font-semibold text-slate-600">${s.roll}</td>
            <td class="py-3.5 px-5">
                <span class="inline-flex px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700">${s.dept}</span>
            </td>
            <td class="py-3.5 px-5 text-right">
                <button onclick="confirmDeleteStudent('${s.id}')" title="Remove student" class="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// =========================================================================
// 5. INTERACTIVE ACTIONS
// =========================================================================
function setStudentAttendance(studentId, status) {
    const selectedDate = document.getElementById('attendance-date').value || TODAY_STR;
    if (!attendanceRecords[selectedDate]) {
        attendanceRecords[selectedDate] = {};
    }
    attendanceRecords[selectedDate][studentId] = status;
    saveData();
    refreshAllUI();
}

function bulkMarkAttendance(status) {
    const selectedDate = document.getElementById('attendance-date').value || TODAY_STR;
    const deptFilter = document.getElementById('mark-dept-filter').value;
    const searchQuery = document.getElementById('mark-search-input').value.trim().toLowerCase();

    const targetStudents = students.filter(s => {
        const matchesDept = deptFilter === 'ALL' || s.dept === deptFilter;
        const matchesSearch = s.name.toLowerCase().includes(searchQuery) || s.roll.toLowerCase().includes(searchQuery);
        return matchesDept && matchesSearch;
    });

    if (targetStudents.length === 0) {
        showToast('No students listed to update.', 'error');
        return;
    }

    if (!attendanceRecords[selectedDate]) {
        attendanceRecords[selectedDate] = {};
    }

    targetStudents.forEach(s => {
        attendanceRecords[selectedDate][s.id] = status;
    });

    saveData();
    refreshAllUI();
    showToast(`Marked ${targetStudents.length} student(s) as ${status} for ${selectedDate}.`, 'success');
}

// Register New Student
document.getElementById('register-student-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const roll = document.getElementById('reg-roll').value.trim().toUpperCase();
    const dept = document.getElementById('reg-dept').value;
    const email = document.getElementById('reg-email').value.trim();
    const errBox = document.getElementById('reg-error-msg');

    if (!name || !roll || !dept || !email) {
        errBox.textContent = 'Please complete all required fields.';
        errBox.classList.remove('hidden');
        return;
    }

    const duplicateRoll = students.some(s => s.roll.toUpperCase() === roll);
    if (duplicateRoll) {
        errBox.textContent = `Roll ID "${roll}" is already assigned to another student.`;
        errBox.classList.remove('hidden');
        return;
    }

    errBox.classList.add('hidden');
    const newStudent = {
        id: 'stu-' + Date.now(),
        name,
        roll,
        dept,
        email
    };

    students.unshift(newStudent);
    saveData();
    this.reset();
    refreshAllUI();
    showToast(`${name} (${roll}) has been enrolled.`, 'success');
});

// Delete Student Confirmation
function confirmDeleteStudent(studentId) {
    const target = students.find(s => s.id === studentId);
    if (!target) return;

    openModal({
        title: 'Remove Student',
        message: `Are you sure you want to remove ${target.name} (${target.roll})? All associated attendance records for this student will also be deleted.`,
        confirmText: 'Remove Student',
        onConfirm: () => {
            students = students.filter(s => s.id !== studentId);
            Object.keys(attendanceRecords).forEach(dateKey => {
                if (attendanceRecords[dateKey]) {
                    delete attendanceRecords[dateKey][studentId];
                }
            });
            saveData();
            refreshAllUI();
            showToast(`${target.name} was removed from the directory.`, 'success');
        }
    });
}

// Reset Sample Data Confirmation
function confirmResetData() {
    openModal({
        title: 'Reset Sample Data',
        message: 'This will erase all current students and attendance records and restore the default sample dataset. Continue?',
        confirmText: 'Reset Data',
        onConfirm: () => {
            generateSampleData();
            refreshAllUI();
            showToast('Sample data restored successfully.', 'success');
        }
    });
}

// CSV Export
function exportCSV() {
    const headers = ['Roll ID', 'Student Name', 'Department', 'Email', 'Total Classes', 'Present', 'Late', 'Absent', 'Attendance %', 'Standing'];
    const csvRows = [headers.join(',')];

    students.forEach(s => {
        const st = getStudentStats(s.id);
        const standingLabel = st.totalClasses === 0 ? 'No Records' : st.percentage >= 75 ? 'Good' : st.percentage >= 60 ? 'Warning' : 'Low';
        const row = [
            `"${s.roll}"`,
            `"${s.name.replace(/"/g, '""')}"`,
            `"${s.dept}"`,
            `"${s.email}"`,
            st.totalClasses,
            st.presentCount,
            st.lateCount,
            st.absentCount,
            `${st.percentage}%`,
            `"${standingLabel}"`
        ];
        csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance_report_${TODAY_STR}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Attendance CSV report downloaded.', 'success');
}

// =========================================================================
// 6. NAVIGATION, MODAL & TOAST HELPERS
// =========================================================================
const TAB_META = {
    dashboard: { title: 'Dashboard Overview', subtitle: 'Real-time summary of student attendance and course metrics.' },
    mark: { title: 'Mark Attendance', subtitle: 'Record daily presence, late arrivals, or absences by date and department.' },
    analytics: { title: 'Analytics & Reports', subtitle: 'Detailed attendance percentages, standing thresholds, and CSV export.' },
    students: { title: 'Student Directory', subtitle: 'Enroll new students and manage existing academic profiles.' }
};

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(sec => sec.classList.add('hidden'));
    const activeSec = document.getElementById(`tab-${tabId}`);
    if (activeSec) activeSec.classList.remove('hidden');

    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.dataset.tab === tabId) {
            btn.className = 'nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all bg-brand-50 text-brand-700';
        } else {
            btn.className = 'nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all';
        }
    });

    if (TAB_META[tabId]) {
        document.getElementById('page-title').textContent = TAB_META[tabId].title;
        document.getElementById('page-subtitle').textContent = TAB_META[tabId].subtitle;
    }

    closeMobileSidebar();
    refreshAllUI();
}

// Mobile Sidebar Controls
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-overlay');

function openMobileSidebar() {
    sidebar.classList.remove('-translate-x-full');
    overlay.classList.remove('hidden');
}

function closeMobileSidebar() {
    sidebar.classList.add('-translate-x-full');
    overlay.classList.add('hidden');
}

document.getElementById('mobile-menu-btn').addEventListener('click', openMobileSidebar);
document.getElementById('close-sidebar-btn').addEventListener('click', closeMobileSidebar);
overlay.addEventListener('click', closeMobileSidebar);

// Custom Modal
let currentModalConfirm = null;
const modalEl = document.getElementById('custom-modal');

function openModal({ title, message, confirmText, onConfirm }) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;
    document.getElementById('modal-confirm-btn').textContent = confirmText || 'Confirm';
    currentModalConfirm = onConfirm;
    modalEl.classList.remove('hidden');
    modalEl.classList.add('flex');
}

function closeModal() {
    modalEl.classList.add('hidden');
    modalEl.classList.remove('flex');
    currentModalConfirm = null;
}

document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);
document.getElementById('modal-confirm-btn').addEventListener('click', () => {
    if (typeof currentModalConfirm === 'function') currentModalConfirm();
    closeModal();
});

// Toast Notifications
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const colors = type === 'error'
        ? 'bg-rose-600 text-white'
        : 'bg-slate-900 text-white';

    toast.className = `${colors} px-4 py-3 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2.5 transform transition-all duration-300 translate-y-2 opacity-0`;
    toast.innerHTML = `
        <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 shrink-0"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);
    lucide.createIcons();

    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// =========================================================================
// 7. INITIALIZATION & EVENT LISTENERS
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
    // Format readable today date
    const formattedDate = new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    document.getElementById('current-date-badge').textContent = formattedDate;

    // Default date input to today
    const attDateInput = document.getElementById('attendance-date');
    attDateInput.value = TODAY_STR;

    // Filter listeners
    attDateInput.addEventListener('change', renderMarkAttendanceTable);
    document.getElementById('mark-dept-filter').addEventListener('change', renderMarkAttendanceTable);
    document.getElementById('mark-search-input').addEventListener('input', renderMarkAttendanceTable);

    document.getElementById('analytics-search').addEventListener('input', renderAnalyticsTable);
    document.getElementById('analytics-dept-filter').addEventListener('change', renderAnalyticsTable);
    document.getElementById('analytics-status-filter').addEventListener('change', renderAnalyticsTable);

    document.getElementById('directory-search').addEventListener('input', renderDirectoryTable);

    // Load initial data and render
    loadData();
    refreshAllUI();
});
