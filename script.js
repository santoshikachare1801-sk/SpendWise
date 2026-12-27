
// ==========================================
// SPENDWISE - COMPLETE SMART EXPENSE TRACKER
// FRONTEND + JAVA SPRING BOOT + MYSQL
// ==========================================

const API_URL = "http://localhost:8080/api/expenses";

// HTML ELEMENTS
const form = document.getElementById("expenseForm");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const typeInput = document.getElementById("type");

const transactionList = document.getElementById("transactionList");
const searchInput = document.getElementById("searchTransaction");
const monthFilterInput = document.getElementById("monthFilter");

// EDIT POPUP ELEMENTS
const editModal = document.getElementById("editModal");
const editTitle = document.getElementById("editTitle");
const editAmount = document.getElementById("editAmount");
const editCategory = document.getElementById("editCategory");
const editType = document.getElementById("editType");
const cancelEdit = document.getElementById("cancelEdit");
const saveEdit = document.getElementById("saveEdit");

let transactions = [];
let expenseChart = null;
let incomeExpenseChart = null;
let editingTransactionId = null;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function formatMoney(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function getTransactionMonth(date) {
    if (!date) return "";

    if (date.includes("-")) {
        return date.substring(0, 7);
    }

    const parts = date.split("/");

    if (parts.length === 3) {
        return parts[2] + "-" + parts[1].padStart(2, "0");
    }

    return "";
}

function getCurrentMonth() {
    const now = new Date();

    return now.getFullYear() + "-" +
        String(now.getMonth() + 1).padStart(2, "0");
}

function getCurrentDate() {
    return new Date().toLocaleDateString("en-IN");
}

// ==========================================
// LOAD TRANSACTIONS FROM MYSQL
// ==========================================

async function loadTransactionsFromBackend() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Backend connection failed");
        }

        transactions = await response.json();
        updateDashboard();

    } catch (error) {
        console.error("Load Error:", error);

        transactionList.innerHTML =
            '<p class="empty">Backend connection failed. Please start Spring Boot.</p>';
    }
}

// ==========================================
// ADD TRANSACTION
// ==========================================

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const type = typeInput.value;

    if (!title || !Number.isFinite(amount) || amount <= 0 || !category) {
        alert("Please enter valid transaction details!");
        return;
    }

    const newTransaction = {
        title: title,
        amount: amount,
        category: category,
        type: type,
        date: getCurrentDate()
    };

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newTransaction)
        });

        if (!response.ok) {
            throw new Error("Transaction could not be saved");
        }

        const savedTransaction = await response.json();

        transactions.push(savedTransaction);
        form.reset();

        updateDashboard();

        alert("Transaction Added Successfully! 💜");

    } catch (error) {
        console.error("Add Error:", error);
        alert("Transaction add failed! Please check backend.");
    }
});

// ==========================================
// DISPLAY TRANSACTIONS WITH EDIT + DELETE
// ==========================================

function displayTransactions() {

    transactionList.innerHTML = "";

    const selectedMonth = monthFilterInput.value;
    const searchText = searchInput.value.toLowerCase().trim();

    const filteredTransactions = transactions.filter(item => {

        const matchesMonth =
            !selectedMonth ||
            getTransactionMonth(item.date) === selectedMonth;

        const matchesSearch =
            String(item.title || "").toLowerCase().includes(searchText) ||
            String(item.category || "").toLowerCase().includes(searchText) ||
            String(item.type || "").toLowerCase().includes(searchText);

        return matchesMonth && matchesSearch;
    });

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML =
            '<p class="empty">No transactions found!</p>';
        return;
    }

    filteredTransactions.slice().reverse().forEach(item => {

        const div = document.createElement("div");
        div.className = "transaction-item";

        const info = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = item.title;

        const details = document.createElement("p");
        details.textContent = item.category + " • " + item.date;

        info.appendChild(heading);
        info.appendChild(details);

        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("span");

        amount.className =
            "transaction-amount " +
            (item.type === "income" ? "income-text" : "expense-text");

        amount.textContent =
            (item.type === "income" ? "+" : "-") +
            formatMoney(item.amount);

        const editButton = document.createElement("button");
        editButton.textContent = "✏️ Edit";
        editButton.className = "edit-btn";

        editButton.addEventListener("click", () => {
            editTransaction(item.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        right.appendChild(amount);
        right.appendChild(editButton);
        right.appendChild(deleteButton);

        div.appendChild(info);
        div.appendChild(right);

        transactionList.appendChild(div);
    });
}

// ==========================================
// OPEN EDIT POPUP
// ==========================================

function editTransaction(id) {

    const item = transactions.find(
        transaction => String(transaction.id) === String(id)
    );

    if (!item) {
        alert("Transaction not found!");
        return;
    }

    editingTransactionId = id;

    editTitle.value = item.title;
    editAmount.value = item.amount;
    editCategory.value = item.category;
    editType.value = item.type;

    editModal.style.display = "flex";
}

// ==========================================
// CLOSE EDIT POPUP
// ==========================================

function closeEditPopup() {

    editModal.style.display = "none";
    editingTransactionId = null;
}

cancelEdit.addEventListener("click", closeEditPopup);

// Close popup when clicking outside
editModal.addEventListener("click", function (event) {

    if (event.target === editModal) {
        closeEditPopup();
    }
});

// ==========================================
// SAVE EDITED TRANSACTION TO MYSQL
// ==========================================

saveEdit.addEventListener("click", async function () {

    if (editingTransactionId === null) return;

    const item = transactions.find(
        transaction =>
            String(transaction.id) === String(editingTransactionId)
    );

    if (!item) {
        alert("Transaction not found!");
        closeEditPopup();
        return;
    }

    const newTitle = editTitle.value.trim();
    const amount = Number(editAmount.value);
    const category = editCategory.value;
    const type = editType.value;

    if (
        !newTitle ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !["Food", "Shopping", "Travel", "Bills", "Education", "Other"].includes(category) ||
        !["income", "expense"].includes(type)
    ) {
        alert("Please enter valid transaction details!");
        return;
    }

    const updatedTransaction = {
        title: newTitle,
        amount: amount,
        category: category,
        type: type,
        date: item.date
    };

    saveEdit.disabled = true;
    saveEdit.textContent = "Saving...";

    try {

        const response = await fetch(
            `${API_URL}/${editingTransactionId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(updatedTransaction)
            }
        );

        if (!response.ok) {
            throw new Error("Update failed");
        }

        const savedTransaction = await response.json();

        transactions = transactions.map(transaction =>
            String(transaction.id) === String(editingTransactionId)
                ? savedTransaction
                : transaction
        );

        closeEditPopup();
        updateDashboard();

        alert("Transaction Updated Successfully! 💜");

    } catch (error) {

        console.error("Edit Error:", error);
        alert("Update failed! Please check backend.");

    } finally {

        saveEdit.disabled = false;
        saveEdit.textContent = "Save Changes";
    }
});

// ==========================================
// DELETE TRANSACTION - MYSQL
// ==========================================

async function deleteTransaction(id) {

    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Delete failed");
        }

        transactions = transactions.filter(
            item => String(item.id) !== String(id)
        );

        updateDashboard();

        alert("Transaction Deleted Successfully!");

    } catch (error) {

        console.error("Delete Error:", error);
        alert("Delete failed! Please check backend.");
    }
}

// ==========================================
// UPDATE DASHBOARD
// ==========================================

function updateDashboard() {

    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(item => {

        if (item.type === "income") {
            totalIncome += Number(item.amount);
        } else {
            totalExpenses += Number(item.amount);
        }
    });

    document.getElementById("balance").textContent =
        formatMoney(totalIncome - totalExpenses);

    document.getElementById("income").textContent =
        formatMoney(totalIncome);

    document.getElementById("expenses").textContent =
        formatMoney(totalExpenses);

    const currentMonth = getCurrentMonth();

    const monthlyTransactions = transactions.filter(
        item => getTransactionMonth(item.date) === currentMonth
    );

    const monthlyExpenses = monthlyTransactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    document.getElementById("monthlyExpenses").textContent =
        formatMoney(monthlyExpenses);

    displayTransactions();
    updateCharts();
    updateBudget();
    updateInsights();
    updateMonthlyReport();
    updateBudgetAlert();
}

// ==========================================
// SEARCH AND MONTH FILTER
// ==========================================

searchInput.addEventListener("input", displayTransactions);
monthFilterInput.addEventListener("change", displayTransactions);

// ==========================================
// CHARTS
// ==========================================

function updateCharts() {

    const expenseCategories = {};

    transactions.forEach(item => {

        if (item.type === "expense") {

            expenseCategories[item.category] =
                (expenseCategories[item.category] || 0) +
                Number(item.amount);
        }
    });

    const categoryLabels = Object.keys(expenseCategories);
    const categoryValues = Object.values(expenseCategories);

    const expenseCanvas = document.getElementById("expenseChart");

    if (expenseCanvas && typeof Chart !== "undefined") {

        if (expenseChart) expenseChart.destroy();

        expenseChart = new Chart(expenseCanvas, {
            type: "doughnut",
            data: {
                labels: categoryLabels,
                datasets: [{
                    data: categoryValues,
                    backgroundColor: [
                        "#8b5cf6", "#ec4899", "#06b6d4",
                        "#f59e0b", "#10b981", "#6366f1"
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true
            }
        });
    }

    const totalIncome = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const totalExpenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const incomeCanvas = document.getElementById("incomeExpenseChart");

    if (incomeCanvas && typeof Chart !== "undefined") {

        if (incomeExpenseChart) incomeExpenseChart.destroy();

        incomeExpenseChart = new Chart(incomeCanvas, {
            type: "bar",
            data: {
                labels: ["Income", "Expenses"],
                datasets: [{
                    label: "Amount",
                    data: [totalIncome, totalExpenses],
                    backgroundColor: ["#10b981", "#ec4899"],
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true
            }
        });
    }
}

// ==========================================
// MONTHLY BUDGET TRACKER
// ==========================================

const budgetInput = document.getElementById("budgetAmount");
const saveBudgetBtn = document.getElementById("saveBudgetBtn");

let monthlyBudget =
    Number(localStorage.getItem("spendWiseBudget")) || 40000;

if (budgetInput) {
    budgetInput.value = monthlyBudget;
}

if (saveBudgetBtn) {

    saveBudgetBtn.addEventListener("click", () => {

        const value = Number(budgetInput.value);

        if (!Number.isFinite(value) || value <= 0) {
            alert("Enter a valid budget amount!");
            return;
        }

        monthlyBudget = value;

        localStorage.setItem("spendWiseBudget", monthlyBudget);

        updateBudget();
        updateBudgetAlert();

        alert("Monthly Budget Saved! 💜");
    });
}

function updateBudget() {

    const month = getCurrentMonth();

    const spent = transactions
        .filter(item =>
            item.type === "expense" &&
            getTransactionMonth(item.date) === month
        )
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const remaining = monthlyBudget - spent;

    const percentage = monthlyBudget > 0
        ? (spent / monthlyBudget) * 100
        : 0;

    document.getElementById("budgetUsed").textContent =
        formatMoney(spent);

    document.getElementById("budgetRemaining").textContent =
        formatMoney(remaining);

    document.getElementById("budgetPercentage").textContent =
        percentage.toFixed(1) + "%";

    const progress = document.getElementById("budgetProgress");

    progress.style.width = Math.min(percentage, 100) + "%";

    document.getElementById("budgetMessage").textContent =
        percentage >= 100
            ? "⚠️ You have exceeded your monthly budget!"
            : percentage >= 80
                ? "⚠️ Careful! You have used most of your budget."
                : "🌟 You are doing great! Keep managing your money.";
}

// ==========================================
// FINANCIAL INSIGHTS
// ==========================================

function updateInsights() {

    const month = getCurrentMonth();

    const monthly = transactions.filter(
        item => getTransactionMonth(item.date) === month
    );

    const income = monthly
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = monthly
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const savings = income - expenses;

    const percentage = income > 0
        ? (savings / income) * 100
        : 0;

    document.getElementById("monthlySavings").textContent =
        formatMoney(savings);

    document.getElementById("savingsPercentage").textContent =
        percentage.toFixed(1) + "%";

    const categories = {};

    monthly.filter(item => item.type === "expense").forEach(item => {

        categories[item.category] =
            (categories[item.category] || 0) + Number(item.amount);
    });

    const highest = Object.entries(categories)
        .sort((a, b) => b[1] - a[1])[0];

    document.getElementById("highestCategory").textContent =
        highest ? highest[0] : "None";

    document.getElementById("moneyTip").textContent =
        savings > 0
            ? "💡 Great! You are saving money this month. Keep it up!"
            : "💡 Track your spending and try to save a part of your income.";
}

// ==========================================
// MONTHLY EXPENSE REPORT
// ==========================================

const reportMonthInput = document.getElementById("reportMonth");

if (reportMonthInput) {

    reportMonthInput.value = getCurrentMonth();

    reportMonthInput.addEventListener("change", updateMonthlyReport);
}

function updateMonthlyReport() {

    const selectedMonth =
        reportMonthInput.value || getCurrentMonth();

    const monthly = transactions.filter(
        item => getTransactionMonth(item.date) === selectedMonth
    );

    const income = monthly
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = monthly
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const savings = income - expenses;

    const categories = {};

    monthly.filter(item => item.type === "expense").forEach(item => {

        categories[item.category] =
            (categories[item.category] || 0) + Number(item.amount);
    });

    const highest = Object.entries(categories)
        .sort((a, b) => b[1] - a[1])[0];

    document.getElementById("reportIncome").textContent =
        formatMoney(income);

    document.getElementById("reportExpenses").textContent =
        formatMoney(expenses);

    document.getElementById("reportSavings").textContent =
        formatMoney(savings);

    document.getElementById("reportCategory").textContent =
        highest ? highest[0] : "None";

    document.getElementById("reportMessage").textContent =
        savings >= 0
            ? "🌟 Your savings are positive for this month!"
            : "⚠️ Your expenses are higher than your income.";
}

// ==========================================
// DOWNLOAD MONTHLY REPORT PDF
// ==========================================

document.getElementById("downloadPDF").addEventListener("click", () => {

    if (!window.jspdf) {
        alert("PDF library could not load. Check your internet connection.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    const month = reportMonthInput.value || getCurrentMonth();

    pdf.setFontSize(20);
    pdf.text("SpendWise - Monthly Expense Report", 15, 20);

    pdf.setFontSize(12);

    pdf.text("Month: " + month, 15, 35);

    pdf.text(
        "Total Income: " +
        document.getElementById("reportIncome").textContent,
        15, 50
    );

    pdf.text(
        "Total Expenses: " +
        document.getElementById("reportExpenses").textContent,
        15, 65
    );

    pdf.text(
        "Total Savings: " +
        document.getElementById("reportSavings").textContent,
        15, 80
    );

    pdf.text(
        "Top Category: " +
        document.getElementById("reportCategory").textContent,
        15, 95
    );

    pdf.text("Generated by SpendWise Smart Expense Tracker", 15, 115);

    pdf.save("SpendWise-Monthly-Report.pdf");
});

// ==========================================
// SMART BUDGET ALERTS
// ==========================================

function updateBudgetAlert() {

    const alertBox = document.getElementById("budgetAlert");

    const month = getCurrentMonth();

    const spent = transactions
        .filter(item =>
            item.type === "expense" &&
            getTransactionMonth(item.date) === month
        )
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const percentage = monthlyBudget > 0
        ? (spent / monthlyBudget) * 100
        : 0;

    alertBox.className = "budget-alert";

    if (percentage >= 100) {

        alertBox.textContent =
            "🚨 Budget exceeded! You have crossed your monthly limit.";

        alertBox.classList.add("danger");

    } else if (percentage >= 80) {

        alertBox.textContent =
            "⚠️ Warning! You have used 80% or more of your budget.";

        alertBox.classList.add("warning");

    } else {

        alertBox.textContent =
            "🔔 You are within your monthly budget. Keep it up!";
    }
}

// ==========================================
// LIGHT / DARK MODE
// ==========================================

const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {

    const savedTheme = localStorage.getItem("spendWiseTheme");

    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
    }

    function updateThemeButton() {

        themeToggle.textContent =
            document.body.classList.contains("light-mode")
                ? "🌙 Dark Mode"
                : "☀️ Light Mode";
    }

    updateThemeButton();

    themeToggle.addEventListener("click", () => {

        document.body.classList.toggle("light-mode");

        const isLight =
            document.body.classList.contains("light-mode");

        localStorage.setItem(
            "spendWiseTheme",
            isLight ? "light" : "dark"
        );

        updateThemeButton();
    });
}

// ==========================================
// START APPLICATION
// ==========================================

loadTransactionsFromBackend();

// ==========================================
// NEW FEATURES - SAVINGS GOAL
// ==========================================

const goalNameInput = document.getElementById("goalName");
const goalAmountInput = document.getElementById("goalAmount");
const saveGoalBtn = document.getElementById("saveGoalBtn");

let savingsGoal = JSON.parse(
    localStorage.getItem("spendWiseSavingsGoal") || "null"
);

if (savingsGoal) {
    goalNameInput.value = savingsGoal.name || "";
    goalAmountInput.value = savingsGoal.target || "";
}

if (saveGoalBtn) {
    saveGoalBtn.addEventListener("click", function () {

        const name = goalNameInput.value.trim();
        const target = Number(goalAmountInput.value);

        if (!name || !Number.isFinite(target) || target <= 0) {
            alert("Please enter a valid goal name and target amount!");
            return;
        }

        savingsGoal = {
            name: name,
            target: target
        };

        localStorage.setItem(
            "spendWiseSavingsGoal",
            JSON.stringify(savingsGoal)
        );

        updateSavingsGoal();

        alert("Savings Goal Saved Successfully! 💜");
    });
}

function updateSavingsGoal() {

    const totalIncome = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const totalExpenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    // Overall positive savings
    const saved = Math.max(0, totalIncome - totalExpenses);

    const target = savingsGoal
        ? Number(savingsGoal.target)
        : 0;

    const remaining = Math.max(0, target - saved);

    const percentage = target > 0
        ? Math.min((saved / target) * 100, 100)
        : 0;

    document.getElementById("goalSaved").textContent =
        formatMoney(saved);

    document.getElementById("goalRemaining").textContent =
        formatMoney(remaining);

    document.getElementById("goalPercentage").textContent =
        percentage.toFixed(1) + "%";

    document.getElementById("goalProgress").style.width =
        percentage + "%";

    document.getElementById("goalMessage").textContent =
        !savingsGoal
            ? "🌟 Set a goal and start saving for your dream!"
            : percentage >= 100
                ? "🎉 Congratulations! You reached your savings goal!"
                : "💜 Goal: " + savingsGoal.name +
                  " — Keep saving! You can do it.";
}

// ==========================================
// NEW FEATURES - SPENDING CALENDAR
// ==========================================

function parseTransactionDate(dateString) {

    if (!dateString) return null;

    // Supports DD/MM/YYYY
    if (dateString.includes("/")) {

        const parts = dateString.split("/");

        if (parts.length === 3) {
            return new Date(
                Number(parts[2]),
                Number(parts[1]) - 1,
                Number(parts[0])
            );
        }
    }

    // Supports YYYY-MM-DD
    if (dateString.includes("-")) {

        const parts = dateString.substring(0, 10).split("-");

        if (parts.length === 3) {
            return new Date(
                Number(parts[0]),
                Number(parts[1]) - 1,
                Number(parts[2])
            );
        }
    }

    return null;
}

function renderSpendingCalendar() {

    const calendar = document.getElementById("calendarContainer");
    const monthLabel = document.getElementById("calendarMonthLabel");

    if (!calendar || !monthLabel) return;

    const now = new Date();

    const year = now.getFullYear();
    const month = now.getMonth();

    const monthName = now.toLocaleString("en-IN", {
        month: "long",
        year: "numeric"
    });

    monthLabel.textContent = "📅 " + monthName;

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const dailyExpenses = {};

    transactions.forEach(item => {

        if (item.type !== "expense") return;

        const date = parseTransactionDate(item.date);

        if (
            date &&
            date.getFullYear() === year &&
            date.getMonth() === month
        ) {

            const day = date.getDate();

            dailyExpenses[day] =
                (dailyExpenses[day] || 0) +
                Number(item.amount);
        }
    });

    calendar.innerHTML = "";

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdays.forEach(day => {

        const heading = document.createElement("div");
        heading.className = "calendar-day-heading";
        heading.textContent = day;

        calendar.appendChild(heading);
    });

    for (let i = 0; i < firstDay; i++) {

        const empty = document.createElement("div");
        empty.className = "calendar-empty";

        calendar.appendChild(empty);
    }

    for (let day = 1; day <= totalDays; day++) {

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        const number = document.createElement("strong");
        number.textContent = day;

        cell.appendChild(number);

        if (dailyExpenses[day]) {

            const amount = document.createElement("small");

            amount.textContent =
                formatMoney(dailyExpenses[day]);

            cell.appendChild(amount);
            cell.classList.add("has-expense");

            cell.title = "Total expense: " +
                formatMoney(dailyExpenses[day]);
        }

        calendar.appendChild(cell);
    }
}

// ==========================================
// NEW FEATURES - AI MONEY ASSISTANT
// ==========================================

const getAdviceBtn = document.getElementById("getAdviceBtn");

function updateAIMoneyAssistant() {

    const month = getCurrentMonth();

    const monthly = transactions.filter(
        item => getTransactionMonth(item.date) === month
    );

    const income = monthly
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = monthly
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const summary = document.getElementById("aiSummary");

    if (!summary) return;

    summary.textContent =
        "This month: Income " + formatMoney(income) +
        " | Expenses " + formatMoney(expenses) +
        " | Savings " + formatMoney(income - expenses);
}

if (getAdviceBtn) {

    getAdviceBtn.addEventListener("click", function () {

        const month = getCurrentMonth();

        const monthly = transactions.filter(
            item => getTransactionMonth(item.date) === month
        );

        const income = monthly
            .filter(item => item.type === "income")
            .reduce((sum, item) => sum + Number(item.amount), 0);

        const expenses = monthly
            .filter(item => item.type === "expense")
            .reduce((sum, item) => sum + Number(item.amount), 0);

        const adviceBox = document.getElementById("aiAdvice");

        if (monthly.length === 0) {

            adviceBox.textContent =
                "💡 Add some transactions first. Then I can analyze your spending!";

            updateAIMoneyAssistant();
            return;
        }

        const categories = {};

        monthly
            .filter(item => item.type === "expense")
            .forEach(item => {

                categories[item.category] =
                    (categories[item.category] || 0) +
                    Number(item.amount);
            });

        const highest = Object.entries(categories)
            .sort((a, b) => b[1] - a[1])[0];

        let advice = "";

        if (income === 0 && expenses > 0) {

            advice =
                "⚠️ You have expenses but no income recorded this month. " +
                "Track your income to understand your finances better.";

        } else if (expenses > income) {

            advice =
                "🚨 Your expenses are higher than your income. " +
                "Try reducing unnecessary purchases and set a weekly spending limit.";

        } else if (income > 0 && expenses / income >= 0.8) {

            advice =
                "⚠️ You are spending 80% or more of your income. " +
                "Try saving at least 20% of your income.";

        } else {

            advice =
                "🎉 Great work! Your spending is under control. " +
                "Keep saving regularly and maintain your good habits.";
        }

        if (highest) {

            advice +=
                " Your highest spending category is " +
                highest[0] + " (" + formatMoney(highest[1]) + "). " +
                "Review this category to find possible savings.";
        }

        adviceBox.textContent = "🤖 Money Assistant: " + advice;

        updateAIMoneyAssistant();
    });
}

// ==========================================
// CONNECT NEW FEATURES TO DASHBOARD
// ==========================================

const originalUpdateDashboard = updateDashboard;

updateDashboard = function () {

    originalUpdateDashboard();

    updateSavingsGoal();
    renderSpendingCalendar();
    updateAIMoneyAssistant();
};

// INITIAL DISPLAY
updateSavingsGoal();
renderSpendingCalendar();
updateAIMoneyAssistant();
